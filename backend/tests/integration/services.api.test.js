import http from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { startTestDatabase, clearTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createUser, authHeader } from './helpers/testUsers.js';

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

let admin;
let user;

beforeEach(async () => {
  await clearTestDatabase();
  admin = await createUser('admin', 'Olivia');
  user = await createUser('user', 'Ravi');
});

// A tiny real web server that plays "the service being monitored".
// The test can make it healthy (200) or broken (500) whenever it likes.
const startFakeService = async () => {
  const fakeService = { statusCode: 200 };

  const server = http.createServer((req, res) => {
    res.statusCode = fakeService.statusCode;
    res.end('ok');
  });

  // Port 0 means "any free port"; we read the chosen one back afterwards.
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  fakeService.url = `http://127.0.0.1:${server.address().port}/health`;
  fakeService.stop = () => new Promise((resolve) => server.close(resolve));

  return fakeService;
};

const addService = (fields, asUser = admin) => {
  return request(app).post('/api/services').set(authHeader(asUser)).send(fields);
};

const runCheck = (serviceId) => {
  return request(app).post(`/api/services/${serviceId}/check`).set(authHeader(admin));
};

describe('managing services', () => {
  it('admins add services; everyone signed in can see them', async () => {
    const created = await addService({ name: 'Payroll API', url: 'https://payroll.example.com/health' });
    const list = await request(app).get('/api/services').set(authHeader(user));

    expect(created.status).toBe(201);
    expect(created.body.data.service.status).toBe('unknown');
    expect(list.status).toBe(200);
    expect(list.body.data.services.map((service) => service.name)).toEqual(['Payroll API']);
  });

  it('non-admins cannot add services (403)', async () => {
    const response = await addService({ name: 'Sneaky API', url: 'https://example.com' }, user);

    expect(response.status).toBe(403);
  });

  it('rejects a duplicate name with 409 and a non-web URL with 400', async () => {
    await addService({ name: 'Payroll API', url: 'https://payroll.example.com/health' });

    const duplicate = await addService({ name: 'Payroll API', url: 'https://other.example.com' });
    const ftpUrl = await addService({ name: 'Old FTP', url: 'ftp://files.example.com' });

    expect(duplicate.status).toBe(409);
    expect(ftpUrl.status).toBe(400);
  });

  it('changing the URL resets the status to unknown; delete answers 204', async () => {
    const fakeService = await startFakeService();
    const created = await addService({ name: 'Payroll API', url: fakeService.url });
    const serviceId = created.body.data.service._id;
    await runCheck(serviceId);

    const edited = await request(app)
      .patch(`/api/services/${serviceId}`)
      .set(authHeader(admin))
      .send({ url: 'https://new-payroll.example.com/health' });
    const deleted = await request(app).delete(`/api/services/${serviceId}`).set(authHeader(admin));
    const afterDelete = await request(app).get(`/api/services/${serviceId}`).set(authHeader(admin));

    expect(edited.body.data.service.status).toBe('unknown');
    expect(deleted.status).toBe(204);
    expect(afterDelete.status).toBe(404);

    await fakeService.stop();
  });
});

describe('health checks open and follow up incidents', () => {
  it('up → down opens one P1 incident; back up adds a comment to it', async () => {
    const fakeService = await startFakeService();
    const created = await addService({ name: 'Payroll API', url: fakeService.url });
    const serviceId = created.body.data.service._id;

    const firstCheck = await runCheck(serviceId);
    expect(firstCheck.body.data.service.status).toBe('up');

    // The service breaks. Checking twice must still open only ONE incident.
    fakeService.statusCode = 500;
    const downCheck = await runCheck(serviceId);
    await runCheck(serviceId);

    const incidents = await request(app).get('/api/incidents?source=monitoring').set(authHeader(admin));
    expect(downCheck.body.data.service.status).toBe('down');
    expect(downCheck.body.data.service.lastError).toBe('Responded with HTTP 500');
    expect(incidents.body.data.incidents).toHaveLength(1);

    const incident = incidents.body.data.incidents[0];
    expect(incident.priority).toBe('P1');
    expect(incident.title).toBe('Service down: Payroll API');

    // The service recovers: OpsDesk leaves a note, but a person still has to resolve the incident.
    fakeService.statusCode = 200;
    await runCheck(serviceId);

    const detail = await request(app).get(`/api/incidents/${incident._id}`).set(authHeader(admin));
    expect(detail.body.data.incident.status).toBe('open');
    expect(detail.body.data.incident.comments).toHaveLength(1);
    expect(detail.body.data.incident.comments[0].author).toBeNull();
    expect(detail.body.data.incident.comments[0].message).toContain('is responding again');

    await fakeService.stop();
  });

  it('a server that is not running at all counts as down', async () => {
    const fakeService = await startFakeService();
    await fakeService.stop();
    const created = await addService({ name: 'Ghost API', url: fakeService.url });

    const response = await runCheck(created.body.data.service._id);

    expect(response.body.data.service.status).toBe('down');
    expect(response.body.data.service.lastError).toBe('Could not connect (ECONNREFUSED)');
  });
});
