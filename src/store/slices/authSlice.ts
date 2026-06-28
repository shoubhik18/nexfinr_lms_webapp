import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { User, UserRole } from '@/types';
import type { RootState } from '../index';

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  /** True while the initial session bootstrap is in flight. */
  isLoading: boolean;
  /** False until AuthGate (or login) has finished determining session state. */
  authReady: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isLoading: true,
  authReady: false,
};

interface SetCredentialsPayload {
  user: User;
  accessToken: string;
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<SetCredentialsPayload>) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isLoading = false;
      state.authReady = true;
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
      state.isLoading = false;
    },
    clearCredentials(state) {
      state.user = null;
      state.accessToken = null;
      state.isLoading = false;
      state.authReady = true;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    finishAuthBootstrap(state) {
      state.isLoading = false;
      state.authReady = true;
    },
  },
});

export const {
  setCredentials,
  setAccessToken,
  clearCredentials,
  setLoading,
  finishAuthBootstrap,
} = authSlice.actions;

export default authSlice.reducer;

// ---- Selectors -------------------------------------------------------------

export const selectUser = (state: RootState): User | null => state.auth.user;
export const selectAccessToken = (state: RootState): string | null =>
  state.auth.accessToken;
export const selectIsLoading = (state: RootState): boolean =>
  state.auth.isLoading;
export const selectAuthReady = (state: RootState): boolean =>
  state.auth.authReady;
export const selectRole = (state: RootState): UserRole | null =>
  state.auth.user?.role ?? null;
export const selectIsAuthenticated = (state: RootState): boolean =>
  state.auth.user !== null && state.auth.accessToken !== null;
