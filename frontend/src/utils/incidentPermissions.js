// These rules copy the backend's rules (backend/src/services/incident.service.js).
// They only decide which buttons to SHOW. The server still checks every request,
// so a hidden button is about a clean screen, not about security.

// reportedBy / assignedTo are populated user objects, or null.
const isSameUser = (person, user) => {
  if (person === null) {
    return false;
  }
  return person._id === user._id;
};

// Every status change the workflow allows, with the button text for it.
const STATUS_ACTIONS = [
  { from: 'open', to: 'in_progress', label: 'Start work' },
  { from: 'in_progress', to: 'resolved', label: 'Mark resolved' },
  { from: 'resolved', to: 'closed', label: 'Close incident' },
  { from: 'resolved', to: 'in_progress', label: 'Reopen' },
];

const canMakeStatusChange = (incident, user, action) => {
  // Nobody can start work until an engineer is assigned.
  const isStartingWork = action.from === 'open' && action.to === 'in_progress';
  if (isStartingWork && incident.assignedTo === null) {
    return false;
  }

  if (user.role === 'admin') {
    return true;
  }

  const isReporter = isSameUser(incident.reportedBy, user);
  const isAssignee = isSameUser(incident.assignedTo, user);

  // Only the reporter confirms the fix by closing.
  if (action.to === 'closed') {
    return isReporter;
  }

  // Reopening: the reporter says "still broken", or the engineer takes it back.
  const isReopening = action.from === 'resolved' && action.to === 'in_progress';
  if (isReopening) {
    return isReporter || isAssignee;
  }

  // Starting and resolving belong to the assigned engineer.
  return isAssignee;
};

// Returns the status buttons this user should see, e.g. [{ to: 'resolved', label: 'Mark resolved' }]
export const getAvailableStatusActions = (incident, user) => {
  return STATUS_ACTIONS.filter((action) => {
    return action.from === incident.status && canMakeStatusChange(incident, user, action);
  });
};

export const canEditIncident = (incident, user) => {
  if (user.role === 'admin') {
    return true;
  }
  return isSameUser(incident.reportedBy, user) && incident.status === 'open';
};

export const canAssignIncident = (incident, user) => {
  return user.role === 'admin' && incident.status !== 'closed';
};

export const canCommentOnIncident = (incident) => {
  return incident.status !== 'closed';
};
