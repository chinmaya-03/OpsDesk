import Incident from '../models/incident.model.js';
import { checkServiceHealth } from './healthCheck.service.js';
import {
  notifyIncidentCreated,
  notifyIncidentUpdated,
  notifyServiceStatusChanged,
} from '../realtime/notifications.js';

// Incidents that are still being worked on. Resolved or closed ones don't count.
const ACTIVE_INCIDENT_STATUSES = ['open', 'in_progress'];

const findActiveIncident = (service) => {
  return Incident.findOne({
    service: service._id,
    status: { $in: ACTIVE_INCIDENT_STATUSES },
  });
};

const openIncidentForOutage = async (service) => {
  // Never open a second incident for the same outage.
  const existingIncident = await findActiveIncident(service);
  if (existingIncident) {
    return;
  }

  const incident = await Incident.create({
    title: `Service down: ${service.name}`,
    description: [
      `The automatic health check for ${service.name} failed.`,
      `URL: ${service.url}`,
      `Error: ${service.lastError}`,
      `Detected at: ${service.lastCheckedAt.toISOString()}`,
    ].join('\n'),
    priority: 'P1',
    category: 'software',
    source: 'monitoring',
    service: service._id,
  });

  notifyIncidentCreated(incident);
  console.log(`[monitor] ${service.name} is DOWN, opened ${incident.incidentNumber}`);
};

const noteRecovery = async (service) => {
  const incident = await findActiveIncident(service);
  if (!incident) {
    return;
  }

  // author: null marks this as an automatic message. An engineer still confirms and resolves.
  incident.comments.push({
    author: null,
    message: `${service.name} is responding again (${service.lastResponseTimeMs} ms). Please verify and resolve this incident.`,
  });
  await incident.save();
  notifyIncidentUpdated(incident, 'commented');

  console.log(`[monitor] ${service.name} is back UP, commented on ${incident.incidentNumber}`);
};

// Checks one service, then reacts only when its status changes.
export const monitorService = async (service) => {
  const previousStatus = service.status;
  await checkServiceHealth(service);

  const wentDown = previousStatus !== 'down' && service.status === 'down';
  const cameBackUp = previousStatus === 'down' && service.status === 'up';
  const statusChanged = previousStatus !== service.status;

  if (statusChanged) {
    notifyServiceStatusChanged(service, previousStatus);
  }

  if (wentDown) {
    await openIncidentForOutage(service);
  }

  if (cameBackUp) {
    await noteRecovery(service);
  }

  return service;
};
