import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'default'
  | 'indigo';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const VARIANT: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
  danger: 'bg-red-50 text-red-700 ring-1 ring-red-100',
  warning: 'bg-amber-50 text-amber-800 ring-1 ring-amber-100',
  info: 'bg-sky-50 text-sky-700 ring-1 ring-sky-100',
  indigo: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100',
  default: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200/80',
};

export function Badge({
  variant = 'default',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${VARIANT[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export default Badge;
