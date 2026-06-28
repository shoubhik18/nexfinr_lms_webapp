import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Slightly stronger shadow on hover (e.g. course grids). */
  hoverable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  children,
  className = '',
  hoverable = false,
  padding = 'md',
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-2xl border border-slate-100/90 bg-white',
        'shadow-[0_4px_24px_rgba(15,23,42,0.04)]',
        hoverable ? 'transition-shadow hover:shadow-[0_8px_30px_rgba(29,99,237,0.08)]' : '',
        PADDING[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

export default Card;
