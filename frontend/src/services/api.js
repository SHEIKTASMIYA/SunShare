import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  try {
    const raw = sessionStorage.getItem('sunshare_auth_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.authToken) {
        config.headers.Authorization = `Bearer ${parsed.authToken}`;
      }
    }
  } catch {
    // Ignore sessionStorage parse issues
  }
  return config;
});

export function extractErrorMessage(error) {
  if (!error.response) {
    return 'Unable to reach the SunShare server. Verify Spring Boot is running on http://localhost:8080.';
  }

  const { status, data } = error.response;
  const serverMsg =
    typeof data === 'string' && data.trim()
      ? data.trim()
      : data?.message || data?.error || '';

  switch (status) {
    case 400:
      return serverMsg || 'Invalid request data. Please check your inputs.';
    case 401:
      return serverMsg || 'Invalid credentials or expired session.';
    case 403:
      return serverMsg || 'You do not have permission to perform this action.';
    case 404:
      return serverMsg || 'The requested resource was not found.';
    case 409:
      return serverMsg || 'Conflict: a duplicate record already exists.';
    case 500:
      return serverMsg || 'Internal server error. Please try again shortly.';
    default:
      return serverMsg || `Unexpected server error (HTTP ${status}).`;
  }
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = extractErrorMessage(error);
    if (import.meta.env.DEV) {
      console.warn('[SunShare API Error]', error.config?.method?.toUpperCase(), error.config?.url, message);
    }
    const normalizedError = new Error(message);
    normalizedError.status = error.response?.status;
    return Promise.reject(normalizedError);
  }
);

export default api;
