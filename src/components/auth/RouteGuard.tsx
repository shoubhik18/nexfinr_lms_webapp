'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useAppSelector } from '@/store/hooks';
import { selectAuthReady } from '@/store/slices/authSlice';
import { Spinner } from '@/components/ui/Spinner';
import type { UserRole } from '@/types';

interface RouteGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

/**
 * Client-side route protection. Waits for auth bootstrap before redirecting
 * so a fresh login is not immediately bounced back to /login.
 */
export function RouteGuard({ allowedRoles, children }: RouteGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const authReady = useAppSelector(selectAuthReady);
  const { role, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!authReady || isLoading) return;

    if (!isAuthenticated || !role) {
      const next = encodeURIComponent(pathname);
      router.replace(`/login?next=${next}`);
      return;
    }

    if (!allowedRoles.includes(role)) {
      router.replace('/unauthorized');
    }
  }, [
    allowedRoles,
    authReady,
    isAuthenticated,
    isLoading,
    pathname,
    role,
    router,
  ]);

  if (!authReady || isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || !role || !allowedRoles.includes(role)) {
    return null;
  }

  return <>{children}</>;
}
