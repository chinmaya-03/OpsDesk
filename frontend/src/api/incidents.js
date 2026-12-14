import apiClient from './client.js';

// Every function returns just the useful part of the response, so pages never
// have to dig through response.data.data themselves.

// params can hold: status, priority, category, source, page, limit
export const fetchIncidents = async (params) => {
  const response = await apiClient.get('/incidents', { params });
  return response.data.data; // { incidents, pagination }
};

// Dashboard numbers. timezone (e.g. 'Asia/Kolkata') decides where each day starts.
export const fetchIncidentStats = async (timezone) => {
  const response = await apiClient.get('/incidents/stats', { params: { timezone } });
  return response.data.data.stats; // { byStatus, activeByPriority, createdPerDay }
};

export const fetchIncidentById = async (incidentId) => {
  const response = await apiClient.get(`/incidents/${incidentId}`);
  return response.data.data.incident;
};

// details: { title, description, priority, category }
export const createIncident = async (details) => {
  const response = await apiClient.post('/incidents', details);
  return response.data.data.incident;
};

// changes: any of { title, description, priority, category }
export const updateIncident = async (incidentId, changes) => {
  const response = await apiClient.patch(`/incidents/${incidentId}`, changes);
  return response.data.data.incident;
};

export const assignIncident = async (incidentId, engineerId) => {
  const response = await apiClient.patch(`/incidents/${incidentId}/assign`, { engineerId });
  return response.data.data.incident;
};

export const changeIncidentStatus = async (incidentId, status) => {
  const response = await apiClient.patch(`/incidents/${incidentId}/status`, { status });
  return response.data.data.incident;
};

export const addComment = async (incidentId, message) => {
  const response = await apiClient.post(`/incidents/${incidentId}/comments`, { message });
  return response.data.data.incident;
};
