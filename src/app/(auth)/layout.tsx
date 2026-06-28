import type { ReactNode } from 'react';

import { BrandLogo } from '@/components/layout/BrandLogo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f7fe] p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-indigo-200/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-16 right-0 h-80 w-80 rounded-full bg-sky-200/50 blur-3xl"
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <BrandLogo variant="auth" priority />
          <p className="mt-4 text-sm text-slate-500">
            Welcome back — sign in to continue
          </p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white p-8 shadow-[0_16px_48px_rgba(29,99,237,0.08)]">
          {children}
        </div>
      </div>
    </div>
  );
}
