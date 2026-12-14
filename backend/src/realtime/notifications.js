import { emitToRooms, emitToEveryone } from './socket.js';

// Who should hear about an incident? The same people who can see it (see buildVisibilityFilter):
// admins, the reporter, the assignee, and every engineer while it is unassigned.
const getIncidentRooms = (incident) => {
  const rooms = ['role:admin'];

  if (incident.reportedBy !== null) {
    rooms.push(`user:${incident.reportedBy}`);
  }

  if (incident.assignedTo === null) {
    rooms.push('role:engineer');
  } else {
    rooms.push(`user:${incident.assignedTo}`);
  }

  return rooms;
};

// We send a short summary, not the whole incident. The page can fetch the details if it needs them.
const summarizeIncident = (incident) => {
  return {
    id: incident._id.toString(),
    incidentNumber: incident.incidentNumber,
    title: incident.title,
    status: incident.status,
    priority: incident.priority,
    source: incident.source,
  };
};

// The id of whoever caused the event, or null when OpsDesk itself did (monitoring).
// The browser uses it to skip pop-up messages about the user's own actions.
const toActorId = (actor) => {
  if (!actor) {
    return null;
  }
  return actor._id.toString();
};

// Call with the incident before populate(), so reportedBy and assignedTo are still plain ids.
export const notifyIncidentCreated = (incident, actor = null) => {
  emitToRooms(getIncidentRooms(incident), 'incident:created', {
    actorId: toActorId(actor),
    incident: summarizeIncident(incident),
  });
};

// action is one of: 'edited', 'assigned', 'status_changed', 'commented'
export const notifyIncidentUpdated = (incident, action, actor = null) => {
  emitToRooms(getIncidentRooms(incident), 'incident:updated', {
    action,
    actorId: toActorId(actor),
    incident: summarizeIncident(incident),
  });
};

// Every signed-in user can see service health, so everyone gets this one.
export const notifyServiceStatusChanged = (service, previousStatus) => {
  emitToEveryone('service:status', {
    service: {
      id: service._id.toString(),
      name: service.name,
      status: service.status,
      lastError: service.lastError,
    },
    previousStatus,
  });
};
