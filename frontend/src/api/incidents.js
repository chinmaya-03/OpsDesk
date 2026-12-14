import apiClient from './client.js';

// params can hold: status, priority, category, source, page, limit
export const fetchIncidents = async (params) => {
  const response = await apiClient.get('/incidents', { params });
  return response.data.data; // { incidents, pagination }
};
