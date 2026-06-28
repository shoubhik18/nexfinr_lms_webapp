// Helpers to extract user-friendly error info from axios errors.

import axios, { CanceledError, type AxiosError } from 'axios';

/** True when a request was aborted (navigation, unmount, AbortController). */
export function isAbortError(err: unknown): boolean {
  if (axios.isCancel(err)) return true;
  if (err instanceof CanceledError) return true;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  if (typeof err === 'object' && err !== null) {
    const e = err as { code?: string; name?: string; message?: string };
    return (
      e.code === 'ERR_CANCELED' ||
      e.name === 'CanceledError' ||
      e.message === 'canceled'
    );
  }
  return false;
}

interface ApiErrorBody {
  message?: string;
  errors?: Array<{ field?: string; path?: string; message: string }>;
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  const response = (err as AxiosError<ApiErrorBody>)?.response;
  return response?.data?.message ?? fallback;
}

/**
 * Returns a `Record<fieldName, message>` for field-level errors returned by
 * the API (e.g. Zod validation results).
 */
export function getApiFieldErrors(err: unknown): Record<string, string> {
  const list = (err as AxiosError<ApiErrorBody>)?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  const out: Record<string, string> = {};
  for (const item of list) {
    const key = item.field ?? item.path;
    if (key && !out[key]) out[key] = item.message;
  }
  return out;
}

export function getApiStatus(err: unknown): number | undefined {
  return (err as AxiosError)?.response?.status;
}
