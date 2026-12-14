import apiClient from './client.js';

export const getHealth = async () => {
  try {
    const response = await apiClient.get('/health');
    return response.data;
  } catch (error) {
    // The API answers 503 when the database is down. That is still a useful
    // health report, so return it instead of treating it as a failure.
    if (error.response) {
      return error.response.data;
    }
    throw error;
  }
};
