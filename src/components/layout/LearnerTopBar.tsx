'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export interface LearnerTopBarProps {
  title?: string;
}

function titleFromPath(pathname: string): string {
  if (pathname === '/learner/dashboard') return 'Dashboard';
  if (pathname === '/learner/courses') return 'My Courses';
  if (pathname.startsWith('/learner/courses/') && pathname.endsWith('/learn')) {
    return 'Watch lesson';
  }
  if (pathname.startsWith('/learner/courses/')) return 'Course';
  if (pathname.startsWith('/learner/assessments')) return 'Assessments';
  // if (pathname.startsWith('/learner/code-lab')) return 'Code Lab';
  return 'My Learning';
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

export function LearnerTopBar({ title }: LearnerTopBarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const heading = title ?? titleFromPath(pathname);

  return (
    <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-slate-100/80 bg-white/90 px-6 backdrop-blur-md">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">{heading}</h1>
        <p className="text-xs text-slate-500">Your learning space</p>
      </div>
      {user ? (
        <div className="hidden items-center gap-2 rounded-full border border-slate-100 bg-[#f4f7fe]/80 py-1 pl-1 pr-3 sm:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-semibold text-white">
            {initials(user.name)}
          </span>
          <span className="text-sm text-slate-600">
            Hi, <span className="font-medium text-slate-900">{user.name}</span>
          </span>
        </div>
      ) : null}
    </header>
  );
}

export default LearnerTopBar;
