'use client';

import type { ReactNode } from 'react';
import { FiInbox } from 'react-icons/fi';

export interface TableColumn<T> {
  header: ReactNode;
  accessor?: keyof T;
  render?: (row: T, index: number) => ReactNode;
  className?: string;
  width?: string;
  stopRowClick?: boolean;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  rowKey?: (row: T, index: number) => string | number;
  onRowClick?: (row: T) => void;
}

export function Table<T>({
  columns,
  data,
  loading = false,
  emptyMessage = 'No records to show',
  rowKey,
  onRowClick,
}: TableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-100/90 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
      <table className="min-w-full divide-y divide-slate-100 text-sm">
        <thead className="bg-[#f4f7fe]/80">
          <tr>
            {columns.map((col, idx) => (
              <th
                key={idx}
                style={col.width ? { width: col.width } : undefined}
                className={`px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={`skeleton-${i}`} className="animate-pulse">
                {columns.map((_, j) => (
                  <td key={j} className="px-4 py-3">
                    <div className="h-3 w-3/4 rounded bg-slate-200" />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center">
                <div className="mx-auto flex max-w-xs flex-col items-center text-slate-400">
                  <FiInbox className="mb-3 h-8 w-8" />
                  <p className="text-sm">{emptyMessage}</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map((row, i) => {
              const id = (row as { id?: string | number } | undefined)?.id;
              const key = rowKey?.(row, i) ?? (id !== undefined ? String(id) : i);
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition hover:bg-indigo-50/40 ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((col, j) => (
                    <td
                      key={j}
                      className={`px-4 py-3.5 text-slate-700 ${col.className ?? ''}`}
                      onClick={
                        col.stopRowClick
                          ? (e) => e.stopPropagation()
                          : undefined
                      }
                    >
                      {col.render
                        ? col.render(row, i)
                        : col.accessor !== undefined
                          ? (row[col.accessor] as ReactNode)
                          : null}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Table;
