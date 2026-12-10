import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

/**
 * Shared Axios instance configured for cookie-based HttpOnly authentication.
 * Avoids storing sensitive tokens in Web Storage (XSS protection).
 */
const axiosClient = axios.create({
  baseURL: API_BASE_URL ? `${API_BASE_URL}/api` : '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default axiosClient;
