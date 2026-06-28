'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { FiArrowLeft } from 'react-icons/fi';

import { apiGet } from '@/lib/apiClient';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { CourseProvider } from '@/components/courses/CourseContext';
import type { Course } from '@/types';

const ALL_TABS = [
  { href: 'details', label: 'Details' },
  { href: 'builder', label: 'Builder' },
  { href: 'enrollments', label: 'Enrollments' },
  { href: 'submissions', label: 'Submissions', recordedOnly: true as const },
] as const;

export function CourseShell({ children }: { children: ReactNode }) {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  const courseId = params.id;

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    apiGet<Course>(`/courses/${courseId}`, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && res.success && res.data) {
          setCourse(res.data);
        }
      })
      .catch(() => {
        /* aborted or failed — handled below / by abort guard */
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [courseId]);

  const basePath = `/admin/courses/${courseId}`;
  const activeTab = ALL_TABS.find((t) => pathname.startsWith(`${basePath}/${t.href}`))
    ?.href;

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
        Course not found.
      </div>
    );
  }

  return (
    <CourseProvider course={course}>
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
            <Link href="/admin/courses" className="hover:text-indigo-600">
              Admin
            </Link>
            <span>/</span>
            <Link href="/admin/courses" className="hover:text-indigo-600">
              Courses
            </Link>
            <span>/</span>
            <span className="truncate text-gray-700">{course.title}</span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/admin/courses"
                  className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100"
                  aria-label="Back to courses"
                >
                  <FiArrowLeft className="h-4 w-4" />
                </Link>
                <h1 className="truncate text-2xl font-semibold text-gray-900">
                  {course.title}
                </h1>
                <Badge
                  variant={course.type === 'recorded' ? 'indigo' : 'success'}
                >
                  {course.type}
                </Badge>
                <Badge variant={course.isPublished ? 'success' : 'default'}>
                  {course.isPublished ? 'Published' : 'Draft'}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="border-b border-gray-200">
          <nav className="-mb-px flex gap-6">
            {ALL_TABS.filter(
              (tab) =>
                !('recordedOnly' in tab) || course.type === 'recorded',
            ).map((tab) => {
              const href = `${basePath}/${tab.href}`;
              const active = activeTab === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={href}
                  className={[
                    'border-b-2 pb-3 text-sm font-medium transition',
                    active
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700',
                  ].join(' ')}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {children}
      </div>
    </CourseProvider>
  );
}

export default CourseShell;
