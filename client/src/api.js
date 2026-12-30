import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'https://habitautopsy.onrender.com/api' });
api.interceptors.request.use(c => { if (localStorage.token) c.headers.Authorization = `Bearer ${localStorage.token}`; return c; });
export const message = e => e.response?.data?.message || 'Cannot reach the server';
export default api;
