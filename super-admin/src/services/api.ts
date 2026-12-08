import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

/**
 * Shared Axios instance.
 * Access tokens are attached from memory via setAccessTokenGetter.
 * Refresh tokens travel only via HTTP-only cookies (withCredentials).
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
  withCredentials: true,
});

let accessTokenGetter: () => string | null = () => null;
let accessTokenSetter: (token: string | null) => void = () => undefined;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessTokenGetter(getter: () => string | null): void {
  accessTokenGetter = getter;
}

export function setAccessTokenSetter(setter: (token: string | null) => void): void {
  accessTokenSetter = setter;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = accessTokenGetter();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

async function refreshAccessToken(): Promise<string | null> {
  const response = await api.post('/auth/refresh');
  const token = (response.data?.data?.accessToken as string | undefined) ?? null;
  accessTokenSetter(token);
  return token;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && original && !original._retry) {
      if (
        original.url?.includes('/auth/refresh') ||
        original.url?.includes('/auth/login') ||
        original.url?.includes('/auth/initial-super-admin')
      ) {
        return Promise.reject(error);
      }
      original._retry = true;
      try {
        refreshPromise = refreshPromise ?? refreshAccessToken();
        const token = await refreshPromise;
        refreshPromise = null;
        if (!token) {
          return Promise.reject(error);
        }
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch (refreshError) {
        refreshPromise = null;
        accessTokenSetter(null);
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);

export default api;
