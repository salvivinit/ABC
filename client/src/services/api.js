import axios from 'axios';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api/v1', withCredentials: true,
  headers: { 'X-Requested-With': 'XMLHttpRequest' } });
export const errorText = (e) => e.response?.data?.message || e.response?.data?.error?.message || 'Could not reach the server';
