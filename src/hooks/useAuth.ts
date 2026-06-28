'use client';

import { useAppSelector } from '@/store/hooks';
import {
  selectAccessToken,
  selectAuthReady,
  selectIsLoading,
  selectRole,
  selectUser,
} from '@/store/slices/authSlice';
import type { User, UserRole } from '@/types';

export interface UseAuthResult {
  user: User | null;
  accessToken: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authReady: boolean;
  isAdmin: boolean;
  isSupport: boolean;
  isLearner: boolean;
  /** Only admins can issue DELETE requests across the app. */
  canDelete: boolean;
  /** Admins and support can unenroll learners from courses. */
  canUnenroll: boolean;
}

export function useAuth(): UseAuthResult {
  const user = useAppSelector(selectUser);
  const accessToken = useAppSelector(selectAccessToken);
  const isLoading = useAppSelector(selectIsLoading);
  const authReady = useAppSelector(selectAuthReady);
  const role = useAppSelector(selectRole);

  return {
    user,
    accessToken,
    role,
    isAuthenticated: user !== null && accessToken !== null,
    isLoading,
    authReady,
    isAdmin: role === 'admin',
    isSupport: role === 'support',
    isLearner: role === 'learner',
    canDelete: role === 'admin',
    canUnenroll: role === 'admin' || role === 'support',
  };
}
