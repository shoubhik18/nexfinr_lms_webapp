'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  FiArrowLeft,
  FiBook,
  FiCheckCircle,
  FiChevronDown,
  FiChevronRight,
  FiLock,
  FiPlayCircle,
} from 'react-icons/fi';

import { apiGet } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { Course, CourseProgress, Lesson } from '@/types';

interface CourseDetailWithProgress {
  course: Course;
  progress: CourseProgress;
}

function findResumeLessonId(progress: CourseProgress): string | null {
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

export default function LearnerCourseDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const courseId = params.id;
  const { showToast } = useToast();

  const [data, setData] = useState<CourseDetailWithProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const controller = new AbortController();
    const cfg = { signal: controller.signal };

    Promise.all([
      apiGet<Course>(`/courses/${courseId}`, cfg),
      apiGet<CourseProgress>(`/progress/courses/${courseId}`, cfg),
    ])
      .then(([courseRes, progressRes]) => {
        if (controller.signal.aborted) return;
        if (
          !courseRes.success ||
          !courseRes.data ||
          !progressRes.success ||
          !progressRes.data
        ) {
          throw new Error('Failed to load course');
        }
        setData({ course: courseRes.data, progress: progressRes.data });
        // Default: expand the first module so the learner has somewhere to start.
        const firstModule = progressRes.data.modules?.[0];
        if (firstModule) setExpanded({ [firstModule.id]: true });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const msg = getApiErrorMessage(err, 'Failed to load course');
        setError(msg);
        showToast(msg, 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [courseId, showToast]);

  const resumeLessonId = useMemo(
    () => (data ? findResumeLessonId(data.progress) : null),
    [data],
  );
  const isComplete = useMemo(() => {
    if (!data) return false;
    return (
      data.progress.totalLessons > 0 &&
      data.progress.completedLessons === data.progress.totalLessons
    );
  }, [data]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-8">
        <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
          {error ?? 'Course not found'}
        </div>
      </div>
    );
  }

  const { course, progress } = data;
  const isRecorded = progress.modules.length > 0;
  const isOngoing = progress.lessons.length > 0;
  const hasContent = isRecorded || isOngoing;

  function gotoLesson(lesson: Lesson) {
    router.push(`/learner/courses/${courseId}/learn?lessonId=${lesson.id}`);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push('/learner/courses')}
          className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100"
          aria-label="Back"
        >
          <FiArrowLeft className="h-4 w-4" />
        </button>
        <span className="text-sm text-gray-500">My Learning</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="relative h-44 w-full bg-gradient-to-br from-indigo-500 to-purple-600">
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt={course.title}
              fill
              sizes="100vw"
              className="object-cover opacity-90"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white/80">
              <FiBook className="h-12 w-12" />
            </div>
          )}
        </div>
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-gray-900">
              {course.title}
            </h1>
            <Badge variant={course.type === 'recorded' ? 'indigo' : 'success'}>
              {course.type}
            </Badge>
          </div>
          {course.description ? (
            <p className="mt-2 text-sm text-gray-600">{course.description}</p>
          ) : null}

          {isRecorded ? (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>
                {progress.completedLessons} of {progress.totalLessons} lessons complete
              </span>
              <span className="font-semibold text-gray-700">
                {progress.percentComplete}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${progress.percentComplete}%` }}
              />
            </div>
          </div>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-900">Course content</h2>
        {!hasContent ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            This course has no content yet. Check back soon.
          </div>
        ) : isOngoing ? (
          <div className="space-y-2">
            {progress.lessons.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center gap-3 rounded-lg border border-gray-100 bg-white p-3 shadow-sm"
                >
                  <FiPlayCircle className="h-4 w-4 shrink-0 text-indigo-500" />
                  <span className="flex-1 text-sm text-gray-900">{l.title}</span>
                  <button
                    type="button"
                    onClick={() => gotoLesson(l)}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Watch
                  </button>
                </div>
            ))}
          </div>
        ) : (
          progress.modules.map((m) => {
            const open = !!expanded[m.id];
            return (
              <div
                key={m.id}
                className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpanded((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                  }
                  className="flex w-full items-center justify-between px-5 py-3 text-left transition hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    {open ? (
                      <FiChevronDown className="h-4 w-4 text-gray-400" />
                    ) : (
                      <FiChevronRight className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="text-sm font-semibold text-gray-900">
                      {m.title}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {m.lessons.length} lesson{m.lessons.length === 1 ? '' : 's'}
                  </span>
                </button>
                {open ? (
                  <ul className="divide-y divide-gray-100 border-t border-gray-100">
                    {m.lessons.map((l) => {
                      const locked = l.isLocked;
                      const completed = l.isCompleted;
                      const watched = l.isVideoWatched;
                      return (
                        <li key={l.id}>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => gotoLesson(l)}
                            className={[
                              'flex w-full items-center gap-3 px-5 py-3 text-left transition',
                              locked
                                ? 'cursor-not-allowed text-gray-400'
                                : 'text-gray-700 hover:bg-indigo-50/40 hover:text-indigo-700',
                            ].join(' ')}
                          >
                            <span className="flex h-6 w-6 items-center justify-center">
                              {completed ? (
                                <FiCheckCircle className="h-4 w-4 text-green-500" />
                              ) : watched ? (
                                <FiCheckCircle className="h-4 w-4 text-indigo-500" />
                              ) : locked ? (
                                <FiLock className="h-4 w-4 text-gray-400" />
                              ) : (
                                <FiPlayCircle className="h-4 w-4 text-indigo-500" />
                              )}
                            </span>
                            <span className="flex-1 text-sm">{l.title}</span>
                            {locked ? (
                              <span className="text-[10px] uppercase tracking-wide text-gray-400">
                                locked
                              </span>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                    {m.lessons.length === 0 ? (
                      <li className="px-5 py-3 text-xs text-gray-500">
                        No lessons in this module yet.
                      </li>
                    ) : null}
                  </ul>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      <div className="sticky bottom-4 z-10 flex justify-center">
        {isRecorded && isComplete ? (
          <div className="flex items-center gap-2 rounded-full bg-green-100 px-5 py-2 text-sm font-medium text-green-700 shadow-sm">
            <FiCheckCircle className="h-4 w-4" />
            Course completed
          </div>
        ) : isOngoing && progress.lessons.length > 0 ? (
          <Button
            variant="primary"
            onClick={() => gotoLesson(progress.lessons[0])}
            className="shadow-lg"
          >
            Browse videos
          </Button>
        ) : resumeLessonId ? (
          <Button
            variant="primary"
            onClick={() =>
              router.push(
                `/learner/courses/${courseId}/learn?lessonId=${resumeLessonId}`,
              )
            }
            className="shadow-lg"
          >
            {progress.completedLessons > 0 ? 'Continue' : 'Start Learning'}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
