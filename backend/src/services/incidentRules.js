// The incident business rules, as plain functions: data in, answer out.
// They never touch the database, which makes them easy to read and easy to unit test
// (see tests/unit/incidentRules.test.js). incident.service.js uses them.

// The incident lifecycle: which statuses each status may move to next.
export const ALLOWED_STATUS_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
};

export const isTransitionAllowed = (currentStatus, newStatus) => {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus].includes(newStatus);
};

// The single rule for "which incidents can this user see?", as a MongoDB filter.
// Used by every incident endpoint and by the dashboard stats.
export const buildVisibilityFilter = (currentUser) => {
  if (currentUser.role === 'admin') {
    return {};
  }

  if (currentUser.role === 'engineer') {
    return {
      $or: [
        { assignedTo: currentUser._id },
        { assignedTo: null },
        { reportedBy: currentUser._id },
      ],
    };
  }

  return { reportedBy: currentUser._id };
};

// reportedBy is null for monitoring incidents, and assignedTo is null until someone is assigned.
export const isSameUser = (userId, currentUser) => {
  if (userId === null) {
    return false;
  }
  return userId.equals(currentUser._id);
};

export const canChangeStatus = (incident, currentUser, newStatus) => {
  if (currentUser.role === 'admin') {
    return true;
  }

  const isReporter = isSameUser(incident.reportedBy, currentUser);
  const isAssignee = isSameUser(incident.assignedTo, currentUser);

  // Only the reporter confirms the fix by closing the incident.
  if (newStatus === 'closed') {
    return isReporter;
  }

  // Reopening a resolved incident: the reporter says "still broken", or the engineer takes it back.
  const isReopening = incident.status === 'resolved' && newStatus === 'in_progress';
  if (isReopening) {
    return isReporter || isAssignee;
  }

  // Starting work and resolving belong to the assigned engineer.
  return isAssignee;
};

// Admins can always edit; the reporter only while nobody has started working on it.
export const canEditIncident = (incident, currentUser) => {
  const isAdmin = currentUser.role === 'admin';
  const isReporter = isSameUser(incident.reportedBy, currentUser);
  const isOpen = incident.status === 'open';

  return isAdmin || (isReporter && isOpen);
};
