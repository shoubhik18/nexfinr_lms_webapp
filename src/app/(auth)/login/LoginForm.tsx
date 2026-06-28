'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { FiLock, FiMail } from 'react-icons/fi';

import { useAuth } from '@/hooks/useAuth';
import { apiPost } from '@/lib/apiClient';
import { setRefreshToken } from '@/lib/tokenStorage';
import { useAppDispatch } from '@/store/hooks';
import { setCredentials } from '@/store/slices/authSlice';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { LoginResponse, UserRole } from '@/types';

const ROLE_HOME: Record<UserRole, string> = {
  admin: '/admin/dashboard',
  support: '/admin/dashboard',
  learner: '/learner/dashboard',
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { isAuthenticated, role, isLoading, authReady } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authReady || isLoading || !isAuthenticated || !role) return;
    const next = searchParams.get('next');
    router.replace(next && next.startsWith('/') ? next : ROLE_HOME[role]);
  }, [authReady, isAuthenticated, isLoading, role, router, searchParams]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiPost<
        LoginResponse,
        { email: string; password: string }
      >('/auth/login', { email, password });

      if (!res.success || !res.data) {
        setError(res.message ?? 'Invalid credentials');
        return;
      }

      const { user, accessToken, refreshToken } = res.data;
      if (!refreshToken) {
        setError(
          'Login succeeded but the server did not return a refresh token. Redeploy the API with the latest auth changes.',
        );
        return;
      }

      setRefreshToken(refreshToken);
      dispatch(setCredentials({ user, accessToken }));

      const next = searchParams.get('next');
      router.replace(
        next && next.startsWith('/') ? next : ROLE_HOME[user.role],
      );
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Unable to sign in. Check your credentials.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        leftIcon={<FiMail />}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        leftIcon={<FiLock />}
      />
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="primary" loading={submitting} fullWidth>
        Sign In
      </Button>
    </form>
  );
}

export default LoginForm;
