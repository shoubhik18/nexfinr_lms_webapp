import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';

// Plain Redux store factory — does NOT pull in react-redux hooks. Safe to
// import from any module (including code accidentally pulled into the server
// bundle).
export const makeStore = () =>
  configureStore({
    reducer: { auth: authReducer },
    devTools: process.env.NODE_ENV !== 'production',
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

// Singleton, created lazily on first access.
let _store: AppStore | null = null;

export function getStore(): AppStore {
  if (!_store) _store = makeStore();
  return _store;
}

// Typed hooks live in `./hooks` (a `'use client'` module). Import them from
// `@/store/hooks` in client components — keeping them out of this file
// ensures the server bundle never pulls in the react-redux runtime.
