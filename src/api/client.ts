import axios, { AxiosHeaders, isAxiosError } from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { tokenStore } from '../auth/tokenStore';
import type { TokenResponse } from '../auth/types';
import { notify } from '../lib/notify';
import { getErrorMessage } from '../lib/errors';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.getToken();
  if (token) {
    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

let refreshPromise: Promise<TokenResponse> | null = null;
let sessionExpiredDispatched = false;

/**
 * Executa ou reutiliza uma única chamada de refresh em andamento para evitar
 * múltiplas requisições concorrentes a /auth/refresh (ex.: StrictMode ou vários 401 simultâneos).
 */
export function refreshSession(): Promise<TokenResponse> {
  if (!refreshPromise) {
    sessionExpiredDispatched = false;
    refreshPromise = axios
      .post<TokenResponse>(`${import.meta.env.VITE_API_URL}/auth/refresh`, {}, { withCredentials: true })
      .then(({ data }) => {
        tokenStore.setAuth(data.token, data.user);
        return data;
      })
      .catch((err) => {
        tokenStore.setAuth(null, null);
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = isAxiosError(error) ? (error.config as RetryableRequestConfig | undefined) : undefined;
    const isAuthRoute = original?.url?.includes('/auth/') ?? false;

    if (!isAxiosError(error) || !original || error.response?.status !== 401 || original._retry || isAuthRoute) {
      if (isAxiosError(error) && !isAuthRoute && error.response?.status !== 422) {
        notify.error(getErrorMessage(error));
      }
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      const data = await refreshSession();
      original.headers = AxiosHeaders.from(original.headers);
      original.headers.set('Authorization', `Bearer ${data.token}`);
      return api(original);
    } catch (refreshError) {
      if (!sessionExpiredDispatched) {
        sessionExpiredDispatched = true;
        window.dispatchEvent(new CustomEvent('auth:session-expired'));
      }
      return Promise.reject(refreshError);
    }
  }
);