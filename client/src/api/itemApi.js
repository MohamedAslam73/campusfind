import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const ADMIN_TOKEN_KEY = 'campusfind_admin_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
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
  return config;
});

export function extractErrorMessage(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
  // Vite dev proxy returns HTTP 500 with an empty string body when backend port 5000 is down
  if (!err.response || (err.response.status >= 500 && !err.response.data?.message)) {
    return import.meta.env.DEV
      ? 'Backend server is offline (port 5000). Start the backend server and set MONGODB_URI in server/.env.'
      : 'Unable to reach the backend API. Please wait a moment (Render free tier may be waking up) or verify VITE_API_URL and CORS settings.';
  }
  return 'Something went wrong. Please try again.';
}

export async function fetchItems(params = {}) {
  const { data } = await api.get('/items', { params });
  return data;
}

export async function fetchItemStats() {
  const { data } = await api.get('/items/stats');
  return data;
}

export async function fetchItemById(id) {
  const { data } = await api.get(`/items/${id}`);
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

export async function updateItemStatus(id, status) {
  const { data } = await api.patch(`/items/${id}/status`, { status });
  return data;
}

export async function deleteItem(id) {
  const { data } = await api.delete(`/items/${id}`);
  return data;
}

export async function loginAdmin(credentials) {
  const { data } = await api.post('/admin/login', credentials);
  return data;
}

export async function verifyAdminSession() {
  const { data } = await api.get('/admin/me');
  return data;
}

export default api;
