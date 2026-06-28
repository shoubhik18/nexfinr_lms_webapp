'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiBook, FiCheckCircle } from 'react-icons/fi';

import { useAuth } from '@/hooks/useAuth';
import { useEnrolledCourses } from '@/hooks/useEnrolledCourses';
import { CourseCard } from '@/components/courses/CourseCard';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';

export default function LearnerCoursesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { courses, loading, error } = useEnrolledCourses(user?.id);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <p className="text-sm text-gray-500">
        All courses you are enrolled in.
      </p>

      {courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-400">
            <FiBook className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-gray-900">
            No courses yet
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Your enrolled courses will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <div key={c.id} className="relative">
              <CourseCard
                course={{
                  id: c.course.id,
                  title: c.course.title,
                  description: c.course.description ?? null,
                  type: c.course.type,
                  thumbnailUrl: c.course.thumbnailUrl ?? null,
                  isPublished: c.course.isPublished,
                  createdAt: c.enrolledAt,
                  moduleCount: c.fullProgress?.modules.length ?? 0,
                  lessonCount: c.progress.totalLessons,
                }}
                progress={
                  c.course.type === 'ongoing' ? undefined : c.progress
                }
                onOpen={() => {
                  const target = c.resumeLessonId
                    ? `/learner/courses/${c.courseId}/learn?lessonId=${c.resumeLessonId}`
                    : `/learner/courses/${c.courseId}`;
                  router.push(target);
                }}
              />
              {c.isComplete && c.course.type === 'recorded' ? (
                <div className="absolute right-3 top-3 z-10">
                  <Badge variant="success" className="flex items-center gap-1">
                    <FiCheckCircle className="h-3 w-3" />
                    Completed
                  </Badge>
                </div>
              ) : null}
              <Link
                href={`/learner/courses/${c.courseId}`}
                className="absolute inset-x-0 top-0 h-40"
                aria-label={`Open ${c.course.title} overview`}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
