'use client';

import { useEffect, useState } from 'react';

import { apiGet } from '@/lib/apiClient';
import type { CourseProgress, LearnerEnrollment } from '@/types';

export interface EnrolledCourseCard extends LearnerEnrollment {
  resumeLessonId: string | null;
  isComplete: boolean;
  fullProgress?: CourseProgress;
}

function findResumeLessonId(
  progress: CourseProgress | undefined,
): string | null {
  if (!progress) return null;
  for (const m of progress.modules ?? []) {
    for (const l of m.lessons ?? []) {
      if (!l.isCompleted && !l.isLocked) return l.id;
    }
  }
  for (const l of progress.lessons ?? []) {
    if (!l.isCompleted && !l.isLocked) return l.id;
  }
  return null;
}

export function useEnrolledCourses(userId: string | undefined) {
  const [courses, setCourses] = useState<EnrolledCourseCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();

    (async () => {
      try {
        const enrollmentsRes = await apiGet<LearnerEnrollment[]>(
          `/enrollments/learner/${userId}`,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        const enrollments = enrollmentsRes.data ?? [];

        const progressList = await Promise.all(
          enrollments.map((en) =>
            apiGet<CourseProgress>(`/progress/courses/${en.courseId}`, {
              signal: controller.signal,
            })
              .then((res) => res.data)
              .catch(() => undefined),
          ),
        );
        if (controller.signal.aborted) return;

        const built: EnrolledCourseCard[] = enrollments.map((en, i) => {
          const fullProgress = progressList[i] ?? undefined;
          const isOngoing = en.course.type === 'ongoing';
          const resumeLessonId = isOngoing
            ? fullProgress?.lessons?.[0]?.id ?? null
            : findResumeLessonId(fullProgress);
          const isComplete =
            !isOngoing &&
            (fullProgress?.totalLessons ?? 0) > 0 &&
            (fullProgress?.completedLessons ?? 0) ===
              (fullProgress?.totalLessons ?? 0);
          return {
            ...en,
            fullProgress,
            resumeLessonId,
            isComplete,
          };
        });

        setCourses(built);
        setError(null);
      } catch {
        if (!controller.signal.aborted)
          setError('Failed to load your courses');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [userId]);

  return { courses, loading, error };
}
