import axios, { isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

/** Address of an uploaded image, for <Image source={{ uri }} /> */
export const imageUrl = (image?: string | null) =>
  image?.startsWith('/uploads/') ? BASE_URL.replace(/\/api\/?$/, '') + image : undefined;

/** An error whose message can be shown as it is */
export class FriendlyError extends Error {}

/** What to tell the person when a request fails */
export const errorText = (error: unknown, fallback: string) => {
  if (error instanceof FriendlyError) return error.message;
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return 'You seem to be offline. Check your connection and try again.';
  const { message, error: detail } = (error.response.data ?? {}) as { message?: string; error?: { message?: string } };
  return message || detail?.message || fallback;
};

let onExpired = () => {};
/** Called when the server no longer accepts the login */
export const setOnExpired = (handler: () => void) => { onExpired = handler; };

/** Each app keeps its login under its own name on the phone */
export const createApi = (tokenKey: string) => {
  const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });
  api.interceptors.request.use(async (config) => {
    const token = await SecureStore.getItemAsync(tokenKey);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  api.interceptors.response.use(async (response) => {
    // A new password ends all logins, this one included; the answer brings a new one
    if (response.config.url?.endsWith('/change-password') && response.data?.token) {
      await SecureStore.setItemAsync(tokenKey, response.data.token);
    }
    return response;
  }, async (error) => {
    // Phone networks drop out for moments. Reading again is harmless; anything that changes something is left to the person.
    const { config } = error;
    if (config?.method === 'get' && !error.response && error.code !== 'ERR_CANCELED' && (config.tries ?? 0) < 2) {
      config.tries = (config.tries ?? 0) + 1;
      await new Promise((resolve) => { setTimeout(resolve, 600 * config.tries); });
      return api.request(config);
    }
    if (error.response?.status === 401 && !error.config?.url?.includes('/users/login')) onExpired();
    return Promise.reject(error);
  });
  return api;
};
