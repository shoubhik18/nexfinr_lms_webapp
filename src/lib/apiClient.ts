// ----------------------------------------------------------------------------
// Axios API client (cookie-free auth).
//   • accessToken in Redux → Authorization header
//   • refreshToken in localStorage → POST body on /auth/refresh & /auth/logout
//   • Single-flight refresh on 401 with a queue for concurrent requests
// ----------------------------------------------------------------------------

import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';

import { getStore } from '@/store';
import { setAccessToken, setCredentials } from '@/store/slices/authSlice';
import { isAbortError } from '@/lib/errors';
import { clearSession } from '@/lib/session';
import {
  clearRefreshToken,
  getRefreshToken,
  setRefreshToken,
} from '@/lib/tokenStorage';
import type { ApiResponse, RefreshResponse } from '@/types';

/** Aborted requests settle here so callers never get an unhandled rejection. */
function abortPending<T>(): Promise<T> {
  return new Promise(() => {});
}

const baseURL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api/v1';

export const apiClient: AxiosInstance = axios.create({
  baseURL,
  timeout: 20_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// ---- Request interceptor ---------------------------------------------------

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStore().getState().auth.accessToken;
  if (token && config.headers) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  if (config.data instanceof FormData && config.headers) {
    config.headers.delete('Content-Type');
  }
  return config;
});

// ---- Response interceptor (single-flight refresh + queue) ------------------

type RetriableConfig = AxiosRequestConfig & { _retry?: boolean };

let isRefreshing = false;
let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function flushQueue(error: unknown, token: string | null) {
  refreshQueue.forEach((p) => {
    if (token) p.resolve(token);
    else p.reject(error);
  });
  refreshQueue = [];
}

async function forceLoginRedirect(): Promise<void> {
  if (typeof window === 'undefined') return;
  await clearSession();
  if (window.location.pathname.startsWith('/login')) return;
  const next = encodeURIComponent(
    window.location.pathname + window.location.search,
  );
  window.location.replace(`/login?next=${next}`);
}

async function performRefresh(): Promise<string> {
  const storedRefresh = getRefreshToken();
  if (!storedRefresh) {
    throw new Error('No refresh token');
  }

  const { data } = await axios.post<ApiResponse<RefreshResponse>>(
    '/auth/refresh',
    { refreshToken: storedRefresh },
    { baseURL, timeout: 20_000 },
  );

  const accessToken = data?.data?.accessToken;
  const refreshToken = data?.data?.refreshToken;
  if (!accessToken || !refreshToken) {
    throw new Error('Invalid refresh response');
  }

  setRefreshToken(refreshToken);
  getStore().dispatch(setAccessToken(accessToken));

  const user = getStore().getState().auth.user;
  if (user) {
    getStore().dispatch(setCredentials({ user, accessToken }));
  }

  return accessToken;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (isAbortError(error)) {
      return Promise.reject(error);
    }

    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    if (status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }

    const url = original.url ?? '';
    if (
      url.includes('/auth/refresh') ||
      url.includes('/auth/login') ||
      url.includes('/auth/logout')
    ) {
      clearRefreshToken();
      void forceLoginRedirect();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      })
        .then((token) => {
          original._retry = true;
          original.headers = {
            ...(original.headers ?? {}),
            Authorization: `Bearer ${token}`,
          };
          return apiClient(original);
        })
        .catch((err) => Promise.reject(err));
    }

    original._retry = true;
    isRefreshing = true;
    try {
      const accessToken = await performRefresh();
      flushQueue(null, accessToken);

      original.headers = {
        ...(original.headers ?? {}),
        Authorization: `Bearer ${accessToken}`,
      };
      return apiClient(original);
    } catch (refreshErr) {
      flushQueue(refreshErr, null);
      void forceLoginRedirect();
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  },
);

// ---- Small typed helpers ---------------------------------------------------

async function request<T>(
  call: () => ReturnType<typeof apiClient.get<ApiResponse<T>>>,
): Promise<ApiResponse<T>> {
  try {
    const res = await call();
    return res.data;
  } catch (err) {
    if (isAbortError(err)) return abortPending();
    throw err;
  }
}

export function apiGet<T>(url: string, config?: AxiosRequestConfig) {
  return request<T>(() => apiClient.get<ApiResponse<T>>(url, config));
}

export function apiPost<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
) {
  return request<T>(() => apiClient.post<ApiResponse<T>>(url, body, config));
}

export function apiPut<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
) {
  return request<T>(() => apiClient.put<ApiResponse<T>>(url, body, config));
}

export function apiPatch<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
) {
  return request<T>(() => apiClient.patch<ApiResponse<T>>(url, body, config));
}

export function apiDelete<T>(url: string, config?: AxiosRequestConfig) {
  return request<T>(() => apiClient.delete<ApiResponse<T>>(url, config));
}

export function apiUpload<T>(
  url: string,
  file: File,
  fieldName = 'file',
  config?: AxiosRequestConfig,
) {
  const form = new FormData();
  form.append(fieldName, file);
  return request<T>(() => apiClient.post<ApiResponse<T>>(url, form, config));
}

export default apiClient;
