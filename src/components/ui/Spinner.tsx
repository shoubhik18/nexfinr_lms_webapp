import type { CSSProperties } from 'react';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
  /** Override the default indigo-600 color. */
  color?: string;
}

const SIZE: Record<SpinnerSize, number> = { sm: 16, md: 24, lg: 40 };

export function Spinner({
  size = 'md',
  className = '',
  color,
}: SpinnerProps) {
  const px = SIZE[size];
  const style: CSSProperties = {
    width: px,
    height: px,
    borderTopColor: color ?? '#1d63ed',
  };
  return (
    <span
      role="status"
      aria-label="Loading"
      style={style}
      className={`inline-block animate-spin rounded-full border-2 border-slate-200 ${className}`}
    />
  );
}

export default Spinner;
