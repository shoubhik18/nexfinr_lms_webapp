import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export interface ChartPanelProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function ChartPanel({
  title,
  description,
  children,
  className = '',
}: ChartPanelProps) {
  return (
    <Card className={className} padding="md">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description ? (
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </Card>
  );
}
