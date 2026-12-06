import axios from 'axios';

const defaultBaseURL = import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';
const baseURL = (import.meta.env.VITE_API_URL || defaultBaseURL)
  .replace(/\/+$/, '');

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('scholarsetu_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.error?.message
    || error?.response?.data?.message;
  if (serverMessage) return serverMessage;
  if (error?.code === 'ECONNABORTED') {
    return 'The request took too long. Check your connection and try again.';
  }
  if (error?.isAxiosError && !error.response) {
    return 'Could not reach ScholarSetu. Check that the API is running, then try again.';
  }
  return error?.message || 'Something went wrong. Please try again.';
}

export default api;
