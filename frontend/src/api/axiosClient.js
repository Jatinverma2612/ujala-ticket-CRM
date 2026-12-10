import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

/**
 * Shared Axios instance configured for cookie-based HttpOnly authentication
 * so sensitive tokens stay out of Web Storage.
 */
const axiosClient = axios.create({
  baseURL: API_BASE_URL ? `${API_BASE_URL}/api` : '/api',
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;
    const message =
      serverMessage ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Network error. Please check your connection.');

    if (
      status === 401 &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/login')
    ) {
      window.location.href = '/login';
    }

    return Promise.reject(new Error(message));
  }
);

export default axiosClient;
