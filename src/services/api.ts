import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

export const TOKEN_STORAGE_KEY = 'kidditag_jwt_token';
export const USER_STORAGE_KEY = 'kidditag_user_json';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.kidditag.app/api';

export const WEB_BASE_URL =
  process.env.EXPO_PUBLIC_WEB_URL || 'https://www.kidditag.app';

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url || '');
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/forgot-password') ||
      url.includes('/auth/2fa/verify-login');

    if (!isAuthEndpoint && status === 401) {
      await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
      await SecureStore.deleteItemAsync(USER_STORAGE_KEY);
      unauthorizedListeners.forEach((cb) => cb());
    }

    const message =
      error.response?.data?.message || error.message || 'Network request failed';
    const enriched = new Error(message) as Error & {
      status?: number;
      code?: string;
    };
    enriched.status = status;
    enriched.code = error.response?.data?.code;
    return Promise.reject(enriched);
  }
);

export function unwrapData<T>(res: { data: any }): T {
  return (res.data?.data ?? res.data) as T;
}

export default api;
