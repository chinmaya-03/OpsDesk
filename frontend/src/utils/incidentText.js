// Monitoring incidents have no person as reporter, so we show the failed service instead.
export const getReporterText = (incident) => {
  if (incident.source === 'monitoring') {
    if (incident.service) {
      return `Monitoring: ${incident.service.name}`;
    }
    return 'Monitoring';
  }

  if (incident.reportedBy) {
    return incident.reportedBy.name;
  }
  return 'Unknown';
};

export const getAssigneeText = (incident) => {
  if (incident.assignedTo) {
    return incident.assignedTo.name;
  }
  return 'Unassigned';
};
