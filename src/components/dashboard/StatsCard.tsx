import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  colorClass: string;
  subtitle?: string;
  trend?: {
    label: string;
    direction?: 'up' | 'down' | 'neutral';
  };
}

const TREND_COLOR: Record<NonNullable<StatsCardProps['trend']>['direction'] & string, string> = {
  up: 'text-emerald-600',
  down: 'text-red-600',
  neutral: 'text-slate-500',
};

export function StatsCard({
  title,
  value,
  icon,
  colorClass,
  subtitle,
  trend,
}: StatsCardProps) {
  return (
    <Card padding="lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
          {subtitle ? (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          ) : null}
          {trend ? (
            <p
              className={`mt-1 text-xs font-medium ${TREND_COLOR[trend.direction ?? 'neutral']}`}
            >
              {trend.label}
            </p>
          ) : null}
        </div>
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-2xl text-lg ${colorClass}`}
        >
          {icon}
        </span>
      </div>
    </Card>
  );
}

export default StatsCard;
