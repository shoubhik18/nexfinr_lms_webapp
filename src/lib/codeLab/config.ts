const DEFAULT_COMPILER_API = 'http://localhost:8001';
const DEFAULT_COMPILER_WS = 'ws://localhost:8001';

export function getCompilerApiUrl(): string {
  return (
    process.env.NEXT_PUBLIC_CODE_COMPILER_API_URL?.replace(/\/$/, '') ??
    DEFAULT_COMPILER_API
  );
}

export function getCompilerWsUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_CODE_COMPILER_WS_URL?.replace(
    /\/$/,
    '',
  );
  if (explicit) {
    return `${explicit}/ws/compiler/execute/`;
  }

  const api = getCompilerApiUrl();
  const wsBase = api.replace(/^http/, 'ws');
  return `${wsBase}/ws/compiler/execute/`;
}

export function isCompilerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CODE_COMPILER_API_URL ||
      process.env.NEXT_PUBLIC_CODE_COMPILER_WS_URL ||
      typeof window !== 'undefined',
  );
}

export const COMPILER_SETUP_HINT =
  'Start the Code Compiler API (port 8001), build the Docker runner image, and set NEXT_PUBLIC_CODE_COMPILER_API_URL in .env.local.';
