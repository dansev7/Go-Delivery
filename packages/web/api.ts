// Talks to the backend for every website
import axios, { isAxiosError } from 'axios';

export const BASE_URL: string = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'authToken';

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value: string) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY), // the theme and an open order stay
};

let onExpired = () => {};
export const setOnExpired = (handler: () => void) => { onExpired = handler; };

export const api = axios.create({ baseURL: BASE_URL, timeout: 20000 });
api.interceptors.request.use((config) => {
  if (token.get()) config.headers.Authorization = `Bearer ${token.get()}`;
  return config;
});
api.interceptors.response.use(undefined, (error) => {
  // A 401 from the login itself means a wrong password, not an expired session
  if (isAxiosError(error) && error.response?.status === 401 && !error.config?.url?.endsWith('/login')) onExpired();
  return Promise.reject(error);
});

export const get = async <R>(url: string) => (await api.get<R>(url)).data;

/** Address of an uploaded image. A newly chosen photo is still a data: URL. */
export const imageUrl = (image?: string | null) => {
  if (image?.startsWith('data:')) return image;
  return image?.startsWith('/uploads/') ? BASE_URL.replace(/\/api\/?$/, '') + image : undefined;
};

/** What to tell the person when something failed */
export const errorText = (error: unknown, fallback = 'Something went wrong. Please try again.') => {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return 'No connection to the server. Check your internet and try again.';
  const { message, error: detail } = (error.response.data ?? {}) as { message?: string; error?: { message?: string } };
  return (error.response.status < 500 && (message || detail?.message)) || fallback;
};
