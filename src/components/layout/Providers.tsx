'use client';

import { useEffect, type ReactNode } from 'react';
import { Provider } from 'react-redux';

import { apiGet, apiPost } from '@/lib/apiClient';
import { clearSession } from '@/lib/session';
import {
  getRefreshToken,
  setRefreshToken,
} from '@/lib/tokenStorage';
import { getStore } from '@/store';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  finishAuthBootstrap,
  selectAuthReady,
  setAccessToken,
  setCredentials,
} from '@/store/slices/authSlice';
import { ToasterMount } from '@/hooks/useToast';
import { Spinner } from '@/components/ui/Spinner';
import type { RefreshResponse, User } from '@/types';

/**
 * Bootstraps auth once on app load:
 *   • Already logged in (Redux) → ready immediately
 *   • Refresh token in localStorage → exchange + /auth/me
 *   • Neither → guest session
 */
function AuthGate({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const authReady = useAppSelector(selectAuthReady);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { user, accessToken } = getStore().getState().auth;
      if (user && accessToken) {
        if (!cancelled) dispatch(finishAuthBootstrap());
        return;
      }

      const storedRefresh = getRefreshToken();
      if (!storedRefresh) {
        if (!cancelled) dispatch(finishAuthBootstrap());
        return;
      }

      try {
        const refreshRes = await apiPost<
          RefreshResponse,
          { refreshToken: string }
        >('/auth/refresh', { refreshToken: storedRefresh });

        if (cancelled) return;

        if (!refreshRes.success || !refreshRes.data?.accessToken) {
          await clearSession();
          return;
        }

        setRefreshToken(refreshRes.data.refreshToken);
        dispatch(setAccessToken(refreshRes.data.accessToken));

        const meRes = await apiGet<User>('/auth/me');
        if (cancelled) return;

        if (meRes.success && meRes.data) {
          dispatch(
            setCredentials({
              user: meRes.data,
              accessToken: refreshRes.data.accessToken,
            }),
          );
        } else {
          await clearSession();
        }
      } catch {
        if (!cancelled) await clearSession();
      } finally {
        if (!cancelled) dispatch(finishAuthBootstrap());
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center lms-canvas">
        <Spinner size="lg" />
      </div>
    );
  }

  return <>{children}</>;
}

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={getStore()}>
      <AuthGate>{children}</AuthGate>
      <ToasterMount />
    </Provider>
  );
}
