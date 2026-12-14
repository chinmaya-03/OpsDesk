import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'opsdesk_token';

// One configured Axios instance for the whole app. Every API module imports this
// instead of calling axios directly, so the base URL and token logic live in one place.
// Vite only exposes environment variables that start with VITE_.
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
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

// What to do when the server rejects our token. AuthProvider sets this to its logout function.
let handleUnauthorized = () => {};

export const setUnauthorizedHandler = (handler) => {
  handleUnauthorized = handler;
};

// Runs after every failed response. A 401 on a request that carried a token means the
// token expired or the account was deactivated, so the user is logged out.
// (A 401 from the login form itself has no token, so it is left for the form to show.)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isUnauthorized = error.response && error.response.status === 401;
    const hadToken = Boolean(error.config && error.config.headers.Authorization);

    if (isUnauthorized && hadToken) {
      handleUnauthorized();
    }

    return Promise.reject(error);
  }
);

export default apiClient;
