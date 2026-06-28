import type { ReactNode } from 'react';

/** Full-bleed layout for the video player (no content padding). */
export default function LearnerLearnLayout({ children }: { children: ReactNode }) {
  return (
    <div className="-m-6 flex h-[calc(100vh-3.5rem)] min-h-0 flex-col overflow-hidden">
      {children}
    </div>
  );
}
