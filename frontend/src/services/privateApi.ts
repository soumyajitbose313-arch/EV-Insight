import axios, { type AxiosRequestConfig } from 'axios';

const client = axios.create({
  baseURL: window.location.origin,
  timeout: 35_000,
  headers: { 'X-EV-Request': '1' },
});

export const SESSION_EVENT = 'ev-insight-session-changed';
const channel =
  typeof window.BroadcastChannel === 'undefined'
    ? null
    : new window.BroadcastChannel(SESSION_EVENT);
channel?.addEventListener('message', () => window.dispatchEvent(new Event(SESSION_EVENT)));

export function notifySessionChanged() {
  channel?.postMessage('changed');
}

export function isSignedOut(error: unknown) {
  return (
    axios.isAxiosError<{ error?: { code?: string } }>(error) &&
    error.response?.data?.error?.code === 'SESSION_REQUIRED'
  );
}

type ResponseBody<T> = { data: T; meta: { api_version: string; request_id: string } };

export async function privateRequest<T>(path: string, config?: AxiosRequestConfig) {
  const response = await client.request<ResponseBody<T>>({ ...config, url: `/api/v1${path}` });
  return response.data;
}

let refreshing: Promise<void> | undefined;

async function refreshAfterExpiry() {
  try {
    // A different tab may already have renewed the shared cookies.
    await privateRequest('/auth/session');
  } catch (error) {
    if (!isSignedOut(error)) throw error;
    await privateRequest('/auth/refresh', { method: 'POST' });
  }
}

export function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request(SESSION_EVENT, task) : task();
}

function refreshOnce() {
  refreshing ??= withSessionLock(refreshAfterExpiry).finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}

export async function sessionRequest<T>(path: string, config?: AxiosRequestConfig) {
  try {
    return await privateRequest<T>(path, config);
  } catch (error) {
    if (!isSignedOut(error)) throw error;
    try {
      await refreshOnce();
      return await privateRequest<T>(path, config);
    } catch (retryError) {
      if (isSignedOut(retryError) && path !== '/auth/session') {
        window.dispatchEvent(new Event(SESSION_EVENT));
        notifySessionChanged();
      }
      throw retryError;
    }
  }
}
