import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'opsdesk_token';

// One configured Axios instance for the whole app. Every API module imports this
// instead of calling axios directly, so the base URL and token logic live in one place.
const apiClient = axios.create({
  // Vite only exposes environment variables that start with VITE_.
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// Runs before every request: attach the login token if we have one.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default apiClient;
