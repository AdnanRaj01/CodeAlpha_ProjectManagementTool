import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // send the httpOnly JWT cookie
  timeout: 30000,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.code === 'ECONNABORTED') err.userMessage = 'Request timed out. Please try again.';
    else if (err.request && !err.response) err.userMessage = 'Cannot reach the server. Is the backend running?';
    else err.userMessage = err.response?.data?.message;

    // Session expired while using the app => log the user out
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/')) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(err);
  }
);

export const getErrorMessage = (err) => err?.userMessage || err?.message || 'Something went wrong';

export default api;