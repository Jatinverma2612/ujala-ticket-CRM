import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '')
  .trim()
  .replace(/\/+$/, '');

// Stored in memory because cross-origin production deployments (Vercel + Render)
// cannot read the backend's CSRF cookie via document.cookie.
let memoryCsrfToken = '';

/**
 * Shared Axios instance configured for cookie-based HttpOnly authentication
 * so sensitive tokens stay out of Web Storage.
 */
function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const encodedName = `${name}=`;
  const match = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(encodedName));
  return match ? decodeURIComponent(match.slice(encodedName.length)) : '';
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL ? `${API_BASE_URL}/api` : '/api',
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken =
      memoryCsrfToken ||
      readCookie('__Host-ujala_csrf') ||
      readCookie('ujala_csrf');
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => {
    if (response.data?.csrfToken) {
      memoryCsrfToken = response.data.csrfToken;
    }
    if ((response.config?.url || '').includes('/auth/logout')) {
      memoryCsrfToken = '';
    }
    return response;
  },
  async (error) => {
    const config = error.config;
    const method = (config?.method || 'get').toUpperCase();
    const status = error.response?.status;
    const isTransientGet =
      method === 'GET' &&
      (!error.response || status === 502 || status === 503 || status === 504);

    if (config && isTransientGet && (config.__retryCount || 0) < 2) {
      config.__retryCount = (config.__retryCount || 0) + 1;
      await new Promise((resolve) => setTimeout(resolve, 500));
      return axiosClient.request(config);
    }

    const serverMessage = error.response?.data?.message;
    const message =
      serverMessage ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Network error. Please check your connection.');

    const requestUrl = config?.url || '';
    if (
      status === 401 &&
      !requestUrl.includes('/auth/me') &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/login')
    ) {
      window.location.href = '/login';
    }

    return Promise.reject(new Error(message));
  }
);

export default axiosClient;
