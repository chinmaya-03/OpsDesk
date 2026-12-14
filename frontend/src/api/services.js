import apiClient from './client.js';

// Everyone signed in can read services. Creating, editing, deleting and checking are admin-only.

// params can hold: status ('up', 'down' or 'unknown')
export const fetchServices = async (params) => {
  const response = await apiClient.get('/services', { params });
  return response.data.data.services;
};

// details: { name, url, description }
export const createService = async (details) => {
  const response = await apiClient.post('/services', details);
  return response.data.data.service;
};

// changes: any of { name, url, description, isMonitored }
export const updateService = async (serviceId, changes) => {
  const response = await apiClient.patch(`/services/${serviceId}`, changes);
  return response.data.data.service;
};

export const deleteService = async (serviceId) => {
  await apiClient.delete(`/services/${serviceId}`);
};

// Runs a health check right now and returns the service with the new result.
export const runServiceCheck = async (serviceId) => {
  const response = await apiClient.post(`/services/${serviceId}/check`);
  return response.data.data.service;
};
