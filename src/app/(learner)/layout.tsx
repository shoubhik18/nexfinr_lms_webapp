import type { ReactNode } from 'react';
import { LearnerSidebar } from '@/components/layout/LearnerSidebar';
import { LearnerTopBar } from '@/components/layout/LearnerTopBar';
import { RouteGuard } from '@/components/auth/RouteGuard';

export const dynamic = 'force-dynamic';

export default function LearnerLayout({ children }: { children: ReactNode }) {
  return (
    <RouteGuard allowedRoles={['learner']}>
      <div className="flex h-screen overflow-hidden lms-canvas">
        <LearnerSidebar />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <LearnerTopBar />
          <main className="flex-1 overflow-y-auto lms-canvas">
            <div className="p-6">{children}</div>
          </main>
        </div>
      </div>
    </RouteGuard>
  );
}
