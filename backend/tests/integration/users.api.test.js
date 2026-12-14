import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { startTestDatabase, clearTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createUser, authHeader } from './helpers/testUsers.js';

beforeAll(startTestDatabase);
beforeEach(clearTestDatabase);
afterAll(stopTestDatabase);

describe('/api/users (admin only)', () => {
  let admin;
  let engineer;
  let user;

  beforeEach(async () => {
    admin = await createUser('admin', 'Olivia');
    engineer = await createUser('engineer', 'Asha');
    user = await createUser('user', 'Ravi');
  });

  it('lets an admin list everyone, or only one role', async () => {
    const everyone = await request(app).get('/api/users').set(authHeader(admin));
    const engineers = await request(app).get('/api/users?role=engineer').set(authHeader(admin));

    expect(everyone.status).toBe(200);
    expect(everyone.body.data.users).toHaveLength(3);
    expect(engineers.body.data.users.map((person) => person.name)).toEqual(['Asha']);
  });

  it('refuses engineers and users with 403', async () => {
    const asEngineer = await request(app).get('/api/users').set(authHeader(engineer));
    const asUser = await request(app).get('/api/users').set(authHeader(user));

    expect(asEngineer.status).toBe(403);
    expect(asUser.status).toBe(403);
  });

  it('lets an admin promote a user to engineer', async () => {
    const response = await request(app)
      .patch(`/api/users/${user._id}/role`)
      .set(authHeader(admin))
      .send({ role: 'engineer' });

    expect(response.status).toBe(200);
    expect(response.body.data.user.role).toBe('engineer');
  });

  it('rejects an unknown role with 400', async () => {
    const response = await request(app)
      .patch(`/api/users/${user._id}/role`)
      .set(authHeader(admin))
      .send({ role: 'superuser' });

    expect(response.status).toBe(400);
  });

  it('stops an admin from changing their own role or status', async () => {
    const ownRole = await request(app)
      .patch(`/api/users/${admin._id}/role`)
      .set(authHeader(admin))
      .send({ role: 'user' });
    const ownStatus = await request(app)
      .patch(`/api/users/${admin._id}/status`)
      .set(authHeader(admin))
      .send({ isActive: false });

    expect(ownRole.status).toBe(400);
    expect(ownStatus.status).toBe(400);
  });

  it('a deactivated user is locked out at once', async () => {
    const userHeaders = authHeader(user);

    const deactivate = await request(app)
      .patch(`/api/users/${user._id}/status`)
      .set(authHeader(admin))
      .send({ isActive: false });
    const afterwards = await request(app).get('/api/auth/me').set(userHeaders);

    expect(deactivate.status).toBe(200);
    expect(afterwards.status).toBe(401);
  });

  it('answers 404 for an unknown id and 400 for a malformed one', async () => {
    const unknownId = await request(app).get('/api/users/000000000000000000000000').set(authHeader(admin));
    const malformedId = await request(app).get('/api/users/not-an-id').set(authHeader(admin));

    expect(unknownId.status).toBe(404);
    expect(malformedId.status).toBe(400);
  });
});
