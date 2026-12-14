import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { startTestDatabase, clearTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createUser, authHeader, TEST_PASSWORD } from './helpers/testUsers.js';

beforeAll(startTestDatabase);
beforeEach(clearTestDatabase);
afterAll(stopTestDatabase);

describe('GET /api/health', () => {
  it('reports that the API and the database are up', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.database).toBe('connected');
  });
});

describe('POST /api/auth/register', () => {
  it('creates a "user" account and never returns the password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ravi Kumar', email: 'Ravi@OpsDesk.test', password: TEST_PASSWORD });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('ravi@opsdesk.test');
    expect(response.body.data.user.role).toBe('user');
    expect(response.body.data.user.password).toBeUndefined();
  });

  it('ignores a role sent by the browser (nobody can sign up as admin)', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sneaky', email: 'sneaky@opsdesk.test', password: TEST_PASSWORD, role: 'admin' });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('user');
  });

  it('rejects missing fields with 400 and lists them', async () => {
    const response = await request(app).post('/api/auth/register').send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    // One message per missing field: name, email and password.
    expect(response.body.details).toHaveLength(3);
  });

  it('rejects an email that is already used with 409', async () => {
    await createUser('user', 'Ravi Kumar');

    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ravi Again', email: 'ravi.kumar@opsdesk.test', password: TEST_PASSWORD });

    expect(response.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token that works on /api/auth/me', async () => {
    await createUser('engineer', 'Asha');

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@opsdesk.test', password: TEST_PASSWORD });

    expect(loginResponse.status).toBe(200);
    const token = loginResponse.body.data.token;

    const meResponse = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.user.name).toBe('Asha');
    expect(meResponse.body.data.user.role).toBe('engineer');
  });

  it('gives the same 401 message for a wrong password and an unknown email', async () => {
    await createUser('user', 'Ravi');

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ravi@opsdesk.test', password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@opsdesk.test', password: TEST_PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });

  it('blocks a deactivated user with 403', async () => {
    const user = await createUser('user', 'Ravi');
    user.isActive = false;
    await user.save();

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ravi@opsdesk.test', password: TEST_PASSWORD });

    expect(response.status).toBe(403);
  });
});

describe('GET /api/auth/me', () => {
  it('needs a token', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
  });

  it('rejects the token of a user who was deactivated after logging in', async () => {
    const user = await createUser('user', 'Ravi');
    const headers = authHeader(user);
    user.isActive = false;
    await user.save();

    const response = await request(app).get('/api/auth/me').set(headers);

    expect(response.status).toBe(401);
  });
});

describe('unknown routes', () => {
  it('answer 404 in the standard error format', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
