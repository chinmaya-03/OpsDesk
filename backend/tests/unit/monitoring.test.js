import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// ---------- Mocks ----------
// vi.mock replaces a whole module with a fake version for this test file.
// monitorService talks to the database, the network and Socket.IO; we fake all three,
// so this test checks ONLY the decision logic: "when do we open an incident?"
vi.mock('../../src/models/incident.model.js', () => ({
  default: { findOne: vi.fn(), create: vi.fn() },
}));
vi.mock('../../src/services/healthCheck.service.js', () => ({
  checkServiceHealth: vi.fn(),
}));
vi.mock('../../src/realtime/notifications.js', () => ({
  notifyIncidentCreated: vi.fn(),
  notifyIncidentUpdated: vi.fn(),
  notifyServiceStatusChanged: vi.fn(),
}));

// These imports now give us the fakes defined above.
import Incident from '../../src/models/incident.model.js';
import { checkServiceHealth } from '../../src/services/healthCheck.service.js';
import {
  notifyIncidentCreated,
  notifyIncidentUpdated,
  notifyServiceStatusChanged,
} from '../../src/realtime/notifications.js';
import { monitorService } from '../../src/services/monitoring.service.js';

// ---------- Helpers ----------
const makeService = (currentStatus) => {
  return {
    _id: new mongoose.Types.ObjectId(),
    name: 'Payroll API',
    url: 'http://payroll.test/health',
    status: currentStatus,
  };
};

// Decide what the (fake) health check will find this time.
const nextCheckWillFind = (newStatus) => {
  checkServiceHealth.mockImplementation(async (service) => {
    service.status = newStatus;
    service.lastCheckedAt = new Date();
    if (newStatus === 'down') {
      service.lastError = 'Could not connect (ECONNREFUSED)';
      service.lastResponseTimeMs = null;
    } else {
      service.lastError = null;
      service.lastResponseTimeMs = 42;
    }
    return service;
  });
};

// An incident that is still being worked on, with a working comments list and save().
const makeActiveIncident = () => {
  const incident = { incidentNumber: 'INC-0007', comments: [] };
  incident.save = vi.fn(async () => incident);
  return incident;
};

describe('monitorService', () => {
  beforeEach(() => {
    vi.clearAllMocks(); // forget calls from the previous test
    vi.spyOn(console, 'log').mockImplementation(() => {}); // keep the output clean
  });

  it('opens a P1 incident when a service goes down', async () => {
    const service = makeService('up');
    nextCheckWillFind('down');
    Incident.findOne.mockResolvedValue(null); // no incident open yet
    Incident.create.mockResolvedValue({ incidentNumber: 'INC-0001' });

    await monitorService(service);

    expect(Incident.create).toHaveBeenCalledOnce();
    const newIncident = Incident.create.mock.calls[0][0];
    expect(newIncident.title).toBe('Service down: Payroll API');
    expect(newIncident.priority).toBe('P1');
    expect(newIncident.source).toBe('monitoring');
    expect(newIncident.service).toBe(service._id);
    expect(newIncident.description).toContain('ECONNREFUSED');
    expect(notifyIncidentCreated).toHaveBeenCalledOnce();
    expect(notifyServiceStatusChanged).toHaveBeenCalledWith(service, 'up');
  });

  it('does not open a second incident if one is already open for this service', async () => {
    const service = makeService('up');
    nextCheckWillFind('down');
    Incident.findOne.mockResolvedValue(makeActiveIncident());

    await monitorService(service);

    expect(Incident.create).not.toHaveBeenCalled();
  });

  it('does nothing while a service stays down', async () => {
    const service = makeService('down');
    nextCheckWillFind('down');

    await monitorService(service);

    expect(Incident.findOne).not.toHaveBeenCalled();
    expect(Incident.create).not.toHaveBeenCalled();
    expect(notifyServiceStatusChanged).not.toHaveBeenCalled();
  });

  it('adds an automatic comment when the service comes back up', async () => {
    const service = makeService('down');
    nextCheckWillFind('up');
    const incident = makeActiveIncident();
    Incident.findOne.mockResolvedValue(incident);

    await monitorService(service);

    expect(incident.comments).toHaveLength(1);
    expect(incident.comments[0].author).toBeNull(); // null author = written by OpsDesk
    expect(incident.comments[0].message).toContain('responding again (42 ms)');
    expect(incident.save).toHaveBeenCalledOnce();
    expect(notifyIncidentUpdated).toHaveBeenCalledWith(incident, 'commented');
  });

  it('only reports the status change when a new service is first seen up', async () => {
    const service = makeService('unknown');
    nextCheckWillFind('up');

    await monitorService(service);

    expect(Incident.create).not.toHaveBeenCalled();
    expect(notifyServiceStatusChanged).toHaveBeenCalledWith(service, 'unknown');
  });
});
