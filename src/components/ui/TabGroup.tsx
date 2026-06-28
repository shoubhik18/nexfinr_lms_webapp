'use client';

import type { ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
}

export interface TabGroupProps {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function TabGroup({
  tabs,
  activeId,
  onChange,
  className = '',
}: TabGroupProps) {
  return (
    <div
      className={[
        'inline-flex flex-wrap gap-1 rounded-full border border-slate-100 bg-white p-1',
        'shadow-[0_2px_12px_rgba(15,23,42,0.04)]',
        className,
      ].join(' ')}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={[
              'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
              active
                ? 'bg-gradient-to-r from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-200/80'
                : 'text-slate-500 hover:bg-indigo-50 hover:text-indigo-700',
            ].join(' ')}
          >
            {tab.icon}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export default TabGroup;
