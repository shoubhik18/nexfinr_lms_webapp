import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export interface KpiCardProps {
  label: string;
  value: ReactNode;
  subtext?: string;
  icon?: ReactNode;
  className?: string;
}

export function KpiCard({
  label,
  value,
  subtext,
  icon,
  className = '',
}: KpiCardProps) {
  return (
    <Card className={className} padding="md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
          {subtext ? (
            <p className="mt-1 text-sm text-slate-500">{subtext}</p>
          ) : null}
        </div>
        {icon ? (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            {icon}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
