import axios from 'axios';

import { getStore } from '@/store';
import { clearCredentials } from '@/store/slices/authSlice';
import { clearRefreshToken, getRefreshToken } from '@/lib/tokenStorage';

const baseURL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api/v1';

/** Clears Redux auth, local refresh token, and revokes refresh on the API. */
export async function clearSession(): Promise<void> {
  const refreshToken = getRefreshToken();
  getStore().dispatch(clearCredentials());
  clearRefreshToken();

  if (!refreshToken) return;

  try {
    await axios.post(
      '/auth/logout',
      { refreshToken },
      { baseURL, timeout: 10_000 },
    );
  } catch {
    /* best effort — stale sessions may already be invalid */
  }
}
