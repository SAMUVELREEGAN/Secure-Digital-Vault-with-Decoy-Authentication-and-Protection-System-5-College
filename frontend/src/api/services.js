import api from './auth';
import { STORAGE_KEYS } from './config';

export const authAPI = {
  register: (data) => api.post('/auth/user/register', data),
  userLogin: (data) => api.post('/auth/user/login', data),
  adminLogin: (data) => api.post('/auth/admin/login', data),
  getRecoveryQuestion: (email) => api.post('/auth/user/recovery/question', { email }),
  resetPassword: (data) => api.post('/auth/user/recovery/reset', data),
};

export const userAPI = {
  me: () => api.get('/user/me'),
  dashboard: () => api.get('/user/dashboard'),
  updateProfile: (data) => api.put('/user/profile', data),
  updatePasswords: (data) => api.put('/user/passwords', data),
  getVault: () => api.get('/user/vault'),
  getItem: (id) => api.get(`/user/vault/${id}`),
  createNote: (data) => api.post('/user/vault/note', data),
  uploadFile: (formData) =>
    api.post('/user/vault/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateItem: (id, data) => api.put(`/user/vault/${id}`, data),
  deleteItem: (id) => api.delete(`/user/vault/${id}`),
  downloadFile: (id) =>
    api.get(`/user/vault/${id}/download`, { responseType: 'blob' }),
  logout: () => api.post('/user/logout'),
};

export const adminAPI = {
  me: () => api.get('/admin/me'),
  dashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getUser: (id) => api.get(`/admin/users/${id}`),
  updateUserStatus: (id, isActive) =>
    api.patch(`/admin/users/${id}/status`, { isActive }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getActivities: (params) => api.get('/admin/activities', { params }),
  getVaults: (params) => api.get('/admin/vaults', { params }),
  getReports: () => api.get('/admin/reports'),
  getAdmins: () => api.get('/admin/admins'),
  addAdmin: (data) => api.post('/admin/admins', data),
  updateAdminStatus: (id, isActive) =>
    api.patch(`/admin/admins/${id}/status`, { isActive }),
  logout: () => api.post('/admin/logout'),
};

export function saveUserSession({ token, user, vaultMode }) {
  localStorage.setItem(STORAGE_KEYS.USER_TOKEN, token);
  localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(user));
  localStorage.setItem(STORAGE_KEYS.USER_VAULT_MODE, vaultMode || 'real');
}

export function clearUserSession() {
  localStorage.removeItem(STORAGE_KEYS.USER_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER_DATA);
  localStorage.removeItem(STORAGE_KEYS.USER_VAULT_MODE);
}

export function saveAdminSession({ token, admin }) {
  localStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, token);
  localStorage.setItem(STORAGE_KEYS.ADMIN_DATA, JSON.stringify(admin));
}

export function clearAdminSession() {
  localStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.ADMIN_DATA);
}

export function getStoredUserSession() {
  const token = localStorage.getItem(STORAGE_KEYS.USER_TOKEN);
  const raw = localStorage.getItem(STORAGE_KEYS.USER_DATA);
  const vaultMode = localStorage.getItem(STORAGE_KEYS.USER_VAULT_MODE) || 'real';
  if (!token || !raw) return null;
  try {
    return { token, user: JSON.parse(raw), vaultMode };
  } catch {
    return null;
  }
}

export function getStoredAdminSession() {
  const token = localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN);
  const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_DATA);
  if (!token || !raw) return null;
  try {
    return { token, admin: JSON.parse(raw) };
  } catch {
    return null;
  }
}
