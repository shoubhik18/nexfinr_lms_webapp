'use client';

import { type ReactNode } from 'react';
import toast, { Toaster } from 'react-hot-toast';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastApi {
  showToast: (message: string, type?: ToastType) => void;
}

// Module-level function — `react-hot-toast` is a global singleton, no React
// state required. Keeping this stable means consumers can safely list
// `showToast` in `useEffect` / `useCallback` dependency arrays without
// triggering re-render storms.
export function showToast(message: string, type: ToastType = 'info') {
  if (type === 'success') {
    toast.success(message);
  } else if (type === 'error') {
    toast.error(message);
  } else {
    toast(message);
  }
}

// Frozen singleton so `const { showToast } = useToast()` always returns the
// same reference across renders.
const TOAST_API: ToastApi = Object.freeze({ showToast });

/**
 * Thin wrapper around `react-hot-toast`. Returns a stable reference; safe to
 * destructure into `useEffect` deps.
 */
export function useToast(): ToastApi {
  return TOAST_API;
}

/**
 * Compatibility shim — left as a no-op so older imports keep compiling.
 * `react-hot-toast` ships its own portal via `<Toaster />`.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** Mount once near the root of the app to render the toast portal. */
export function ToasterMount() {
  return (
    <Toaster
      position="top-right"
      gutter={8}
      toastOptions={{
        duration: 3000,
        style: {
          fontSize: '0.875rem',
          padding: '10px 14px',
          borderRadius: '0.625rem',
          boxShadow: '0 10px 24px -12px rgba(15, 23, 42, 0.25)',
          color: '#1f2937',
        },
        success: {
          iconTheme: { primary: '#16a34a', secondary: '#ffffff' },
        },
        error: {
          iconTheme: { primary: '#dc2626', secondary: '#ffffff' },
        },
      }}
    />
  );
}
