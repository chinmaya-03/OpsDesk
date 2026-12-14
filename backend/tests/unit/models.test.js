import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import Incident from '../../src/models/incident.model.js';
import Service from '../../src/models/service.model.js';
import User from '../../src/models/user.model.js';

// validate() runs the schema rules without saving, so no database is needed.
// It succeeds for a valid document, or fails with an error listing each bad field.
// Returns the names of the bad fields, sorted A-Z ([] means valid).
const getErrorFields = async (document) => {
  try {
    await document.validate();
    return [];
  } catch (error) {
    return Object.keys(error.errors).sort();
  }
};

const someUserId = new mongoose.Types.ObjectId();

describe('User model', () => {
  const validUser = { name: 'Ravi Kumar', email: 'ravi@opsdesk.dev', password: 'password123' };

  it('accepts a valid user and defaults the role to "user"', async () => {
    const user = new User(validUser);

    expect(await getErrorFields(user)).toEqual([]);
    expect(user.role).toBe('user');
    expect(user.isActive).toBe(true);
  });

  it('requires name, email and password', async () => {
    expect(await getErrorFields(new User({}))).toEqual(['email', 'name', 'password']);
  });

  it('rejects a bad email, a short password and an unknown role', async () => {
    const user = new User({ ...validUser, email: 'not-an-email', password: 'short', role: 'superuser' });

    expect(await getErrorFields(user)).toEqual(['email', 'password', 'role']);
  });

  it('stores emails in lowercase without spaces', async () => {
    const user = new User({ ...validUser, email: '  Ravi@OpsDesk.DEV ' });

    expect(user.email).toBe('ravi@opsdesk.dev');
  });

  it('never includes the password when turned into JSON (API responses)', async () => {
    const json = new User(validUser).toJSON();

    expect(json.password).toBeUndefined();
    expect(json.email).toBe('ravi@opsdesk.dev');
  });
});

describe('Incident model', () => {
  const validIncident = { title: 'VPN keeps dropping', description: 'Every 10 minutes', reportedBy: someUserId };

  it('accepts a valid incident with sensible defaults', async () => {
    const incident = new Incident(validIncident);

    expect(await getErrorFields(incident)).toEqual([]);
    expect(incident.status).toBe('open');
    expect(incident.priority).toBe('P3');
    expect(incident.source).toBe('user');
    expect(incident.assignedTo).toBeNull();
  });

  it('requires a reporter for incidents reported by a person', async () => {
    const incident = new Incident({ ...validIncident, reportedBy: undefined });

    expect(await getErrorFields(incident)).toEqual(['reportedBy']);
  });

  it('does not require a reporter for monitoring incidents', async () => {
    const incident = new Incident({ ...validIncident, reportedBy: undefined, source: 'monitoring' });

    expect(await getErrorFields(incident)).toEqual([]);
  });

  it('rejects a too-short title and unknown priority or status', async () => {
    const incident = new Incident({ ...validIncident, title: 'Hi', priority: 'P9', status: 'sleeping' });

    expect(await getErrorFields(incident)).toEqual(['priority', 'status', 'title']);
  });
});

describe('Service model', () => {
  it('accepts http and https URLs and starts as "unknown"', async () => {
    const service = new Service({ name: 'Payroll API', url: 'https://payroll.example.com/health', createdBy: someUserId });

    expect(await getErrorFields(service)).toEqual([]);
    expect(service.status).toBe('unknown');
    expect(service.isMonitored).toBe(true);
  });

  it('rejects other kinds of URL', async () => {
    const service = new Service({ name: 'Old FTP', url: 'ftp://files.example.com', createdBy: someUserId });

    expect(await getErrorFields(service)).toEqual(['url']);
  });
});
