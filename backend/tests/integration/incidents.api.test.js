import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { startTestDatabase, clearTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createUser, authHeader } from './helpers/testUsers.js';

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

// The cast of every test: one person per role, plus a second user and a second engineer.
let admin;
let engineer;
let otherEngineer;
let reporter;
let otherUser;

beforeEach(async () => {
  await clearTestDatabase();
  admin = await createUser('admin', 'Olivia');
  engineer = await createUser('engineer', 'Asha');
  otherEngineer = await createUser('engineer', 'Mike');
  reporter = await createUser('user', 'Ravi');
  otherUser = await createUser('user', 'Sneaky');
});

// ---------- Small helpers, so each test reads like a story ----------

const reportIncident = async (asUser, fields = {}) => {
  const response = await request(app)
    .post('/api/incidents')
    .set(authHeader(asUser))
    .send({ title: 'VPN keeps dropping', description: 'Every 10 minutes since this morning', ...fields });

  expect(response.status).toBe(201);
  return response.body.data.incident;
};

const assign = (incidentId, toEngineer, asUser = admin) => {
  return request(app)
    .patch(`/api/incidents/${incidentId}/assign`)
    .set(authHeader(asUser))
    .send({ engineerId: toEngineer._id.toString() });
};

const changeStatus = (incidentId, status, asUser) => {
  return request(app)
    .patch(`/api/incidents/${incidentId}/status`)
    .set(authHeader(asUser))
    .send({ status });
};

const listIncidents = (asUser, query = '') => {
  return request(app).get(`/api/incidents${query}`).set(authHeader(asUser));
};

// ---------- Tests ----------

describe('reporting an incident', () => {
  it('numbers incidents in order and records who reported them', async () => {
    const first = await reportIncident(reporter);
    const second = await reportIncident(reporter, { priority: 'P2', category: 'network' });

    expect(first.incidentNumber).toBe('INC-0001');
    expect(second.incidentNumber).toBe('INC-0002');
    expect(first.status).toBe('open');
    expect(first.reportedBy.name).toBe('Ravi');
    expect(second.priority).toBe('P2');
  });

  it('rejects a missing title with 400', async () => {
    const response = await request(app)
      .post('/api/incidents')
      .set(authHeader(reporter))
      .send({ description: 'No title here' });

    expect(response.status).toBe(400);
  });

  it('needs a signed-in user', async () => {
    const response = await request(app).post('/api/incidents').send({ title: 'Hello there', description: 'x' });

    expect(response.status).toBe(401);
  });
});

describe('who can see which incidents', () => {
  it('users see only their own; engineers see unassigned and their own; admins see all', async () => {
    const ravisIncident = await reportIncident(reporter);
    await reportIncident(otherUser);
    const assignedToMike = await reportIncident(otherUser);
    await assign(assignedToMike._id, otherEngineer);

    const asReporter = await listIncidents(reporter);
    const asEngineer = await listIncidents(engineer);
    const asAdmin = await listIncidents(admin);

    expect(asReporter.body.data.incidents.map((incident) => incident._id)).toEqual([ravisIncident._id]);
    // Asha sees the two unassigned ones, not the one assigned to Mike.
    expect(asEngineer.body.data.pagination.total).toBe(2);
    expect(asAdmin.body.data.pagination.total).toBe(3);
  });

  it('answers 404 (not 403) for an incident you cannot see, so its existence stays hidden', async () => {
    const incident = await reportIncident(reporter);

    const response = await request(app).get(`/api/incidents/${incident._id}`).set(authHeader(otherUser));

    expect(response.status).toBe(404);
  });

  it('filters by status and pages through results', async () => {
    for (let count = 0; count < 3; count++) {
      await reportIncident(reporter, { priority: 'P1' });
    }
    await reportIncident(reporter, { priority: 'P4' });

    const urgentOnly = await listIncidents(admin, '?priority=P1');
    const secondPage = await listIncidents(admin, '?limit=3&page=2');
    const badFilter = await listIncidents(admin, '?status=sleeping');

    expect(urgentOnly.body.data.pagination.total).toBe(3);
    expect(secondPage.body.data.incidents).toHaveLength(1);
    expect(secondPage.body.data.pagination.totalPages).toBe(2);
    expect(badFilter.status).toBe(400);
  });
});

describe('editing details', () => {
  it('lets the reporter edit while open, but not once work has started', async () => {
    const incident = await reportIncident(reporter);

    const whileOpen = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set(authHeader(reporter))
      .send({ priority: 'P1' });

    await assign(incident._id, engineer);
    await changeStatus(incident._id, 'in_progress', engineer);

    const afterStart = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set(authHeader(reporter))
      .send({ priority: 'P4' });

    expect(whileOpen.status).toBe(200);
    expect(whileOpen.body.data.incident.priority).toBe('P1');
    expect(afterStart.status).toBe(403);
  });
});

describe('the full lifecycle: open → in progress → resolved → closed', () => {
  it('works when each step is done by the right person', async () => {
    const incident = await reportIncident(reporter);

    const assigned = await assign(incident._id, engineer);
    const started = await changeStatus(incident._id, 'in_progress', engineer);
    const resolved = await changeStatus(incident._id, 'resolved', engineer);
    const closed = await changeStatus(incident._id, 'closed', reporter);

    expect(assigned.body.data.incident.assignedTo.name).toBe('Asha');
    expect(started.body.data.incident.status).toBe('in_progress');
    expect(resolved.body.data.incident.resolvedAt).not.toBeNull();
    expect(closed.body.data.incident.status).toBe('closed');
    expect(closed.body.data.incident.closedAt).not.toBeNull();
  });

  it('cannot start work before an engineer is assigned (409)', async () => {
    const incident = await reportIncident(reporter);

    const response = await changeStatus(incident._id, 'in_progress', admin);

    expect(response.status).toBe(409);
  });

  it('refuses to skip steps (open → closed is 409)', async () => {
    const incident = await reportIncident(reporter);

    const response = await changeStatus(incident._id, 'closed', reporter);

    expect(response.status).toBe(409);
  });

  it('only the assigned engineer (or an admin) can resolve', async () => {
    const incident = await reportIncident(reporter);
    await assign(incident._id, engineer);
    await changeStatus(incident._id, 'in_progress', engineer);

    const byReporter = await changeStatus(incident._id, 'resolved', reporter);

    expect(byReporter.status).toBe(403);
  });

  it('the reporter can reopen a resolved incident, which clears resolvedAt', async () => {
    const incident = await reportIncident(reporter);
    await assign(incident._id, engineer);
    await changeStatus(incident._id, 'in_progress', engineer);
    await changeStatus(incident._id, 'resolved', engineer);

    const reopened = await changeStatus(incident._id, 'in_progress', reporter);

    expect(reopened.status).toBe(200);
    expect(reopened.body.data.incident.resolvedAt).toBeNull();
  });
});

describe('assigning', () => {
  it('is for admins only', async () => {
    const incident = await reportIncident(reporter);

    const response = await assign(incident._id, engineer, engineer);

    expect(response.status).toBe(403);
  });

  it('only accepts engineers', async () => {
    const incident = await reportIncident(reporter);

    const response = await assign(incident._id, otherUser);

    expect(response.status).toBe(400);
  });
});

describe('comments', () => {
  it('can be added by anyone who can see the incident, but not once it is closed', async () => {
    const incident = await reportIncident(reporter);

    const comment = await request(app)
      .post(`/api/incidents/${incident._id}/comments`)
      .set(authHeader(engineer))
      .send({ message: 'Looking into it' });

    await assign(incident._id, engineer);
    await changeStatus(incident._id, 'in_progress', engineer);
    await changeStatus(incident._id, 'resolved', engineer);
    await changeStatus(incident._id, 'closed', reporter);

    const afterClose = await request(app)
      .post(`/api/incidents/${incident._id}/comments`)
      .set(authHeader(reporter))
      .send({ message: 'One more thing' });

    expect(comment.status).toBe(201);
    expect(comment.body.data.incident.comments[0].message).toBe('Looking into it');
    expect(comment.body.data.incident.comments[0].author.name).toBe('Asha');
    expect(afterClose.status).toBe(409);
  });
});

describe('GET /api/incidents/stats', () => {
  it('counts only the incidents the caller can see', async () => {
    await reportIncident(reporter, { priority: 'P1' });
    await reportIncident(otherUser, { priority: 'P2' });

    const asReporter = await request(app).get('/api/incidents/stats').set(authHeader(reporter));
    const asAdmin = await request(app).get('/api/incidents/stats').set(authHeader(admin));

    expect(asReporter.body.data.stats.byStatus.open).toBe(1);
    expect(asAdmin.body.data.stats.byStatus.open).toBe(2);
    expect(asAdmin.body.data.stats.activeByPriority.P1).toBe(1);
    expect(asAdmin.body.data.stats.activeByPriority.P2).toBe(1);
  });

  it('rejects an invalid time zone with 400', async () => {
    const response = await request(app).get('/api/incidents/stats?timezone=Mars/Olympus').set(authHeader(admin));

    expect(response.status).toBe(400);
  });
});
