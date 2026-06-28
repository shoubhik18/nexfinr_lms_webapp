'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { IconType } from 'react-icons';
import {
  FiBook,
  FiChevronRight,
  FiClipboard,
  FiHome,
  FiLogOut,
  FiUsers,
} from 'react-icons/fi';

import { BrandLogo } from '@/components/layout/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { clearSession } from '@/lib/session';
import { Badge } from '@/components/ui/Badge';

interface NavItem {
  href: string;
  label: string;
  icon: IconType;
}

const NAV: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: FiHome },
  { href: '/admin/users', label: 'Users', icon: FiUsers },
  { href: '/admin/courses', label: 'Courses', icon: FiBook },
  { href: '/admin/assessments', label: 'Assessments', icon: FiClipboard },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();

  async function handleLogout() {
    await clearSession();
    router.replace('/login');
  }

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-slate-100/80 bg-white shadow-[4px_0_24px_rgba(15,23,42,0.03)]">
      <div className="flex justify-center px-5 py-6">
        <BrandLogo href="/admin/dashboard" variant="sidebar" />
      </div>

      <nav className="flex-1 space-y-2 px-4">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                'flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-all',
                active
                  ? 'bg-gradient-to-r from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-200'
                  : 'text-slate-500 hover:bg-indigo-50 hover:text-indigo-700',
              ].join(' ')}
            >
              <Icon className="h-4 w-4" />
              <span className="flex-1">{item.label}</span>
              <FiChevronRight
                className={`h-4 w-4 ${active ? 'text-white/80' : 'text-slate-300'}`}
              />
            </Link>
          );
        })}
      </nav>

      {user ? (
        <div className="border-t border-slate-100 px-4 py-4">
          <div className="flex items-center gap-3 rounded-2xl bg-indigo-50/60 px-3 py-2.5">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-semibold text-white">
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {user.name}
              </p>
              <Badge variant="indigo">{user.role}</Badge>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-3 rounded-full px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <FiLogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      ) : null}
    </aside>
  );
}

export default AdminSidebar;
