'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { FiX } from 'react-icons/fi';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  size?: ModalSize;
  /** Hide the X close button (rare). */
  hideCloseButton?: boolean;
  /** Optional footer content rendered below the body. */
  footer?: ReactNode;
}

const SIZE: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  hideCloseButton = false,
  footer,
}: ModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Esc to close + lock body scroll while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
      />
      <div
        ref={cardRef}
        className={`relative z-10 w-full ${SIZE[size]} overflow-hidden rounded-2xl bg-white shadow-[0_20px_60px_rgba(15,23,42,0.18)]`}
      >
        {(title || !hideCloseButton) && (
          <div className="flex items-center justify-between border-b border-slate-100 bg-[#f4f7fe]/50 px-5 py-3.5">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {!hideCloseButton ? (
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <FiX className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        )}
        <div className="px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Modal;
