import axios, { AxiosError } from 'axios';
import { useAuthStore } from '@/store/auth.store';
import type { ApiEnvelope, ApiError } from '@/types';

const baseURL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Attach JWT from the persisted auth store on every request.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Unwrap the backend's { success, data } envelope and normalise errors.
api.interceptors.response.use(
  (response) => {
    const body = response.data as ApiEnvelope<unknown>;
    // Replace the body with just `data` so callers get the payload directly.
    if (body && typeof body === 'object' && 'data' in body) {
      response.data = body.data;
    }
    return response;
  },
  (error: AxiosError<ApiError>) => {
    // 401 → token invalid/expired: clear session (offline 401s won't fire).
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(normaliseError(error));
  },
);

export function normaliseError(error: AxiosError<ApiError>): Error {
  const data = error.response?.data;
  const message = data
    ? Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message
    : error.message;
  const err = new Error(message || 'Nomaʼlum xatolik');
  (err as Error & { status?: number }).status = error.response?.status;
  return err;
}

/** True when the failure is a network error (offline), not an HTTP response. */
export function isNetworkError(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    !error.response &&
    error.code !== 'ERR_CANCELED'
  );
}
