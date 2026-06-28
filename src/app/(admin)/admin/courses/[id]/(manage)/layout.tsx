import type { ReactNode } from 'react';
import { CourseShell } from '@/components/courses/CourseShell';

export default function CourseManageLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <CourseShell>{children}</CourseShell>;
}
