'use client';

import { usePathname } from 'next/navigation';
import { FiBell } from 'react-icons/fi';
import { useAuth } from '@/hooks/useAuth';

export interface AdminHeaderProps {
  title?: string;
}

function titleFromPath(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  const section = parts[1] ?? parts[0] ?? 'Dashboard';
  return section.charAt(0).toUpperCase() + section.slice(1);
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

export function AdminHeader({ title }: AdminHeaderProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const heading = title ?? titleFromPath(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-100/80 bg-white/90 px-6 backdrop-blur-md">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">{heading}</h1>
        <p className="text-xs text-slate-500">NexProCode admin</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-xl border border-slate-100 bg-white p-2.5 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
        >
          <FiBell className="h-4 w-4" />
        </button>
        {user ? (
          <div className="hidden items-center gap-2 rounded-full border border-slate-100 bg-[#f4f7fe]/80 py-1 pl-1 pr-3 sm:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-semibold text-white">
              {initials(user.name)}
            </span>
            <span className="text-sm font-medium text-slate-700">{user.name}</span>
          </div>
        ) : null}
      </div>
    </header>
  );
}

export default AdminHeader;
