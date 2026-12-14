// The same values the backend allows (see backend/src/models/incident.model.js),
// each with the label we show on screen.

export const INCIDENT_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const INCIDENT_PRIORITIES = [
  { value: 'P1', label: 'P1 - Critical' },
  { value: 'P2', label: 'P2 - High' },
  { value: 'P3', label: 'P3 - Medium' },
  { value: 'P4', label: 'P4 - Low' },
];

export const INCIDENT_SOURCES = [
  { value: 'user', label: 'Reported by a person' },
  { value: 'monitoring', label: 'Monitoring' },
];

export const INCIDENT_CATEGORIES = [
  { value: 'network', label: 'Network' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'software', label: 'Software' },
  { value: 'access', label: 'Access' },
  { value: 'other', label: 'Other' },
];

export const getCategoryLabel = (category) => {
  const match = INCIDENT_CATEGORIES.find((item) => item.value === category);
  if (match) {
    return match.label;
  }
  return category;
};

export const getStatusLabel = (status) => {
  const match = INCIDENT_STATUSES.find((item) => item.value === status);
  if (match) {
    return match.label;
  }
  return status;
};
