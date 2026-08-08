import axios from 'axios';
import API_BASE, { STORAGE_KEYS } from './config';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const url = config.url || '';
  const isAdminRoute =
    url.startsWith('/admin') ||
    (config.headers && config.headers['X-Auth-Role'] === 'admin');

  const token = isAdminRoute
    ? localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN)
    : localStorage.getItem(STORAGE_KEYS.USER_TOKEN);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAdminRoute = url.startsWith('/admin') || url.includes('/auth/admin');

    if (status === 401) {
      if (isAdminRoute || url.startsWith('/admin')) {
        // Only clear admin session — never touch user session
        const msg = error.response?.data?.message || '';
        if (msg.includes('expired') || msg.includes('Invalid') || msg.includes('required')) {
          // Let AuthContext / ProtectedRoute handle redirect; don't hard-clear here
          // to avoid flicker. Components check auth state.
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
