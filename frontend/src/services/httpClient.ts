import axios from 'axios';

import { env } from '@/lib/env';

export const httpClient = axios.create({
  ...(env.VITE_API_BASE_URL
    ? {
        baseURL:
          env.VITE_API_BASE_URL === 'same-origin' ? window.location.origin : env.VITE_API_BASE_URL,
      }
    : {}),
  timeout: 30_000,
});

// Without a configured address nothing is sent: a relative request would reach
// the static host instead of the API.
httpClient.interceptors.request.use((config) => {
  if (!config.baseURL) throw new Error('The API address is not configured.');
  return config;
});
