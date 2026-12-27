import axios from 'axios';

function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) {
    return '/api';
  }
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();
const ADMIN_TOKEN_KEY = 'campusfind_admin_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getStoredAdminToken() {
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token) {
  try {
    window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredAdminToken() {
  try {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

api.interceptors.request.use((config) => {
  const token = getStoredAdminToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

export function extractErrorMessage(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
  if (!err.response || (err.response.status >= 500 && !err.response.data?.message)) {
    return import.meta.env.DEV
      ? 'Backend server is offline (port 5000). Start the backend server and set MONGODB_URI in server/.env.'
      : 'Unable to reach the backend API. Please wait a moment (Render free tier may be waking up) or verify VITE_API_URL and CORS settings.';
  }
  return 'Something went wrong. Please try again.';
}

export async function fetchPublicItems(params = {}, { signal } = {}) {
  const { data } = await api.get('/items/public', { params, signal });
  return data;
}

export function getPublicItemImageUrl(id) {
  return `${API_BASE_URL}/items/public/${id}/image`;
}

export async function fetchItems(params = {}, { signal } = {}) {
  const { data } = await api.get('/items', { params, signal });
  return data;
}

export async function fetchItemStats({ signal } = {}) {
  const { data } = await api.get('/items/stats', { signal });
  return data;
}

export async function fetchItemById(id, { signal } = {}) {
  const { data } = await api.get(`/items/${id}`, { signal });
  return data;
}

export async function createItem(payload) {
  const { data } = await api.post('/items', payload);
  return data;
}

export async function updateItem(id, payload) {
  const { data } = await api.put(`/items/${id}`, payload);
  return data;
}

export async function updateItemStatus(id, payloadOrStatus) {
  const body =
    typeof payloadOrStatus === 'string'
      ? { status: payloadOrStatus }
      : payloadOrStatus;
  const { data } = await api.patch(`/items/${id}/status`, body);
  return data;
}

export async function linkRelatedReport(id, linkedItemId) {
  const { data } = await api.patch(`/items/${id}/link`, { linkedItemId });
  return data;
}

export async function retryItemNotifications(id) {
  const { data } = await api.post(`/items/${id}/notifications/retry`);
  return data;
}

export async function deleteItem(id) {
  const { data } = await api.delete(`/items/${id}`);
  return data;
}

export async function exportReportsExcel(type = 'all') {
  const response = await api.get('/items/export', {
    params: { type },
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fallbackName =
    type === 'Lost'
      ? 'CampusFind_Lost_Reports.xlsx'
      : type === 'Found'
        ? 'CampusFind_Found_Reports.xlsx'
        : 'CampusFind_All_Reports.xlsx';
  const filename = match?.[1] || fallbackName;

  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);

  return filename;
}

export async function fetchItemImageBlobUrl(id, { signal } = {}) {
  const response = await api.get(`/items/${id}/image`, {
    responseType: 'blob',
    signal,
  });
  return window.URL.createObjectURL(response.data);
}

export async function loginAdmin(credentials) {
  const { data } = await api.post('/admin/login', credentials);
  return data;
}

export async function verifyAdminSession({ signal } = {}) {
  const { data } = await api.get('/admin/me', { signal });
  return data;
}

export default api;
