import apiClient from './client.js';

// All of these are admin-only on the server.

// params can hold: role
export const fetchUsers = async (params) => {
  const response = await apiClient.get('/users', { params });
  return response.data.data.users;
};

export const changeUserRole = async (userId, role) => {
  const response = await apiClient.patch(`/users/${userId}/role`, { role });
  return response.data.data.user;
};

export const changeUserStatus = async (userId, isActive) => {
  const response = await apiClient.patch(`/users/${userId}/status`, { isActive });
  return response.data.data.user;
};
