'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiLock,
  FiPlay,
} from 'react-icons/fi';

import { apiGet, apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { VimeoPlayer } from '@/components/courses/VimeoPlayer';
import { MCQPlayer } from '@/components/assignments/MCQPlayer';
import { TextSubmission } from '@/components/assignments/TextSubmission';
// Code assignments disabled — requires Code Compiler service and submit/code API.
// import { CodeSubmission } from '@/components/assignments/CodeSubmission';
import type {
  Assignment,
  Course,
  CourseProgress,
  LearnerSubmission,
  Lesson,
} from '@/types';

interface AssignmentWithSubmission extends Assignment {
  mySubmission: LearnerSubmission | null;
}

interface FlatLesson {
  lesson: Lesson;
  moduleTitle: string;
}

function flattenLessons(progress: CourseProgress | null): FlatLesson[] {
  if (!progress) return [];
  const out: FlatLesson[] = [];
  if (progress.modules?.length) {
    for (const m of progress.modules) {
      for (const l of m.lessons ?? []) {
        out.push({ lesson: l, moduleTitle: m.title });
      }
    }
  } else if (progress.lessons?.length) {
    for (const l of progress.lessons) {
      out.push({ lesson: l, moduleTitle: 'Videos' });
    }
  }
  return out;
}

function LessonStatusIcon({
  lesson,
  locked = false,
}: {
  lesson: Lesson;
  locked?: boolean;
}) {
  if (lesson.isCompleted) {
    return <FiCheck className="h-3.5 w-3.5 text-green-500" />;
  }
  if (lesson.isVideoWatched) {
    return <FiCheck className="h-3.5 w-3.5 text-indigo-500" />;
  }
  if (locked) {
    return <FiLock className="h-3.5 w-3.5 text-gray-400" />;
  }
  return <FiPlay className="h-3.5 w-3.5 text-indigo-400" />;
}

export default function LearnerLearnPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const courseId = params.id;
  const lessonId = searchParams.get('lessonId');
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [assignments, setAssignments] = useState<AssignmentWithSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [currentAssignmentIdx, setCurrentAssignmentIdx] = useState(0);
  const [passedIds, setPassedIds] = useState<Set<string>>(new Set());

  // ---- data loading ------------------------------------------------------

  const refreshProgress = useCallback(
    async (signal?: AbortSignal) => {
      const res = await apiGet<CourseProgress>(
        `/progress/courses/${courseId}`,
        { signal },
      );
      if (signal?.aborted) return null;
      if (res.success && res.data) {
        setProgress(res.data);
        return res.data;
      }
      return null;
    },
    [courseId],
  );

  /* eslint-disable react-hooks/set-state-in-effect */
  // Initial load: fetch course meta + progress.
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
        setCourse(courseRes.data);
        setProgress(progressRes.data);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(getApiErrorMessage(err, 'Failed to load course'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [courseId]);

  // Per-lesson load: assignments + my submissions (recorded courses only).
  useEffect(() => {
    if (!lessonId || !course || course.type === 'ongoing') {
      setAssignments([]);
      setPassedIds(new Set());
      setCurrentAssignmentIdx(0);
      return;
    }
    const controller = new AbortController();

    (async () => {
      try {
        const aRes = await apiGet<Assignment[]>(
          `/lessons/${lessonId}/assignments`,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        const list = aRes.data ?? [];

        // Fetch my latest submission for each assignment in parallel.
        const submissions = await Promise.all(
          list.map((a) =>
            apiGet<LearnerSubmission | null>(
              `/assignments/${a.id}/submissions/mine`,
              { signal: controller.signal },
            )
              .then((res) => res.data ?? null)
              .catch(() => null),
          ),
        );
        if (controller.signal.aborted) return;

        const merged: AssignmentWithSubmission[] = list.map((a, i) => ({
          ...a,
          mySubmission: submissions[i],
        }));
        setAssignments(merged);
        setPassedIds(
          new Set(
            merged
              .filter((a) =>
                a.type === 'mcq'
                  ? Boolean(a.mySubmission)
                  : a.mySubmission?.status === 'passed',
              )
              .map((a) => a.id),
          ),
        );
        const firstPendingIdx = merged.findIndex((a) =>
          a.type === 'mcq'
            ? !a.mySubmission
            : a.mySubmission?.status !== 'passed',
        );
        setCurrentAssignmentIdx(firstPendingIdx === -1 ? 0 : firstPendingIdx);
      } catch (err) {
        if (!controller.signal.aborted)
          showToast(
            getApiErrorMessage(err, 'Failed to load activities'),
            'error',
          );
      }
    })();
    return () => controller.abort();
  }, [lessonId, course, showToast]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // ---- derived state -----------------------------------------------------

  const flatLessons = useMemo(() => flattenLessons(progress), [progress]);

  const currentEntry = useMemo(
    () => flatLessons.find((f) => f.lesson.id === lessonId) ?? null,
    [flatLessons, lessonId],
  );

  const currentIndex = useMemo(
    () => flatLessons.findIndex((f) => f.lesson.id === lessonId),
    [flatLessons, lessonId],
  );

  const previousLesson = currentIndex > 0 ? flatLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < flatLessons.length - 1
      ? flatLessons[currentIndex + 1]
      : null;

  const allAssignmentsComplete = useMemo(() => {
    if (!assignments.length) return true;
    return assignments.every((a) => {
      if (a.type === 'mcq') {
        return passedIds.has(a.id) || Boolean(a.mySubmission);
      }
      return passedIds.has(a.id) || a.mySubmission?.status === 'passed';
    });
  }, [assignments, passedIds]);

  const isRecorded = course?.type === 'recorded';
  const isOngoing = course?.type === 'ongoing';
  const lessonComplete = currentEntry?.lesson.isCompleted ?? false;
  const videoWatched = currentEntry?.lesson.isVideoWatched ?? false;
  const watchProgressPercent = currentEntry?.lesson.watchProgressPercent ?? 0;

  // ---- handlers ----------------------------------------------------------

  function navigateToLesson(targetLessonId: string) {
    const url = `/learner/courses/${courseId}/learn?lessonId=${targetLessonId}`;
    router.push(url);
  }

  function handleAssignmentCompleted(assignmentId: string) {
    setPassedIds((prev) => {
      const next = new Set(prev);
      next.add(assignmentId);
      return next;
    });
    setCurrentAssignmentIdx((idx) =>
      idx < assignments.length - 1 ? idx + 1 : idx,
    );
  }

  function handleWatchUpdate(percent: number, watched: boolean) {
    if (!lessonId) return;
    setProgress((prev) => {
      if (!prev) return prev;
      const patchLesson = (l: Lesson) =>
        l.id === lessonId
          ? {
              ...l,
              watchProgressPercent: percent,
              isVideoWatched: watched,
            }
          : l;

      if (prev.modules?.length) {
        return {
          ...prev,
          modules: prev.modules.map((m) => ({
            ...m,
            lessons: m.lessons.map(patchLesson),
          })),
        };
      }

      return {
        ...prev,
        lessons: prev.lessons.map(patchLesson),
      };
    });
  }

  async function markLessonComplete() {
    if (!lessonId) return;
    setCompleting(true);
    try {
      await apiPost(`/progress/lessons/${lessonId}/complete`);
      showToast('Lesson marked complete', 'success');
      const updated = await refreshProgress();
      // Auto-advance to the next available lesson if there is one.
      if (updated) {
        const flat = flattenLessons(updated);
        const idx = flat.findIndex((f) => f.lesson.id === lessonId);
        const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
        if (next && !next.lesson.isLocked) {
          navigateToLesson(next.lesson.id);
        }
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to mark complete'), 'error');
    } finally {
      setCompleting(false);
    }
  }

  // ---- render ------------------------------------------------------------

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !course || !progress) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-8">
        <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
          {error ?? 'Course not available'}
        </div>
      </div>
    );
  }

  if (!lessonId || !currentEntry) {
    // Pick the first available lesson.
    const first =
      flatLessons.find((f) => !f.lesson.isLocked) ?? flatLessons[0] ?? null;
    return (
      <div className="mx-auto max-w-3xl px-6 py-8 text-center">
        <p className="text-sm text-gray-600">Pick a lesson to begin.</p>
        {first ? (
          <Button
            variant="primary"
            className="mt-4"
            onClick={() => navigateToLesson(first.lesson.id)}
          >
            Start with: {first.lesson.title}
          </Button>
        ) : null}
      </div>
    );
  }

  const currentLesson = currentEntry.lesson;
  const moduleTitle = currentEntry.moduleTitle;
  const currentAssignment = assignments[currentAssignmentIdx];

  return (
    <div className="flex h-full min-h-0 flex-1 bg-white">
      {/* Sidebar */}
      <aside className="hidden w-64 flex-shrink-0 flex-col border-r border-gray-200 bg-white md:flex">
        <div className="border-b border-gray-200 p-4">
          <button
            type="button"
            onClick={() => router.push(`/learner/courses/${courseId}`)}
            className="mb-2 flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
          >
            <FiArrowLeft className="h-3 w-3" />
            Course overview
          </button>
          <p className="truncate text-sm font-semibold text-gray-900">
            {course.title}
          </p>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-3">
          {isRecorded ? (
            progress.modules.map((m) => (
              <div key={m.id}>
                <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  {m.title}
                </p>
                <ul className="space-y-1">
                  {m.lessons.map((l) => {
                    const isCurrent = l.id === lessonId;
                    const locked = l.isLocked;
                    return (
                      <li key={l.id}>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => navigateToLesson(l.id)}
                          className={[
                            'flex w-full items-center gap-2 rounded-lg p-2 text-left text-xs transition',
                            isCurrent
                              ? 'border border-indigo-200 bg-indigo-50 text-indigo-700'
                              : locked
                                ? 'cursor-not-allowed text-gray-400'
                                : 'text-gray-700 hover:bg-gray-50',
                          ].join(' ')}
                        >
                          <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center">
                            <LessonStatusIcon lesson={l} locked={locked} />
                          </span>
                          <span className="flex-1 truncate">{l.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          ) : (
            <ul className="space-y-1">
              {progress.lessons.map((l) => {
                const isCurrent = l.id === lessonId;
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => navigateToLesson(l.id)}
                      className={[
                        'flex w-full items-center gap-2 rounded-lg p-2 text-left text-xs transition',
                        isCurrent
                          ? 'border border-indigo-200 bg-indigo-50 text-indigo-700'
                          : 'text-gray-700 hover:bg-gray-50',
                      ].join(' ')}
                    >
                      <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center">
                        <FiPlay className="h-3.5 w-3.5 text-indigo-400" />
                      </span>
                      <span className="flex-1 truncate">{l.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
          {/* Lesson header */}
          <div>
            {isOngoing ? (
              <p className="text-xs uppercase tracking-wide text-gray-500">
                Videos
              </p>
            ) : (
              <p className="text-xs uppercase tracking-wide text-gray-500">
                {moduleTitle}
              </p>
            )}
            <h1 className="mt-1 text-2xl font-semibold text-gray-900">
              {currentLesson.title}
            </h1>
          </div>

          {/* Video */}
          <VimeoPlayer
            url={currentLesson.vimeoUrl}
            title={currentLesson.title}
            {...(isRecorded
              ? {
                  lessonId,
                  initialProgress: watchProgressPercent,
                  isVideoWatched: videoWatched,
                  onWatchUpdate: handleWatchUpdate,
                }
              : {})}
          />

          {/* Activities / completion — recorded courses only */}
          {isRecorded ? (
          assignments.length > 0 ? (
            !videoWatched ? (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800">
                Watch at least 80% of the video to unlock activities for this
                lesson.
              </div>
            ) : allAssignmentsComplete ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-800">
                  <FiCheckCircle className="h-4 w-4 text-green-600" />
                  All activities completed for this lesson.
                </div>
                {lessonComplete ? (
                  <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                    <Badge variant="success">
                      <FiCheck className="mr-1 inline h-3 w-3" />
                      Lesson completed
                    </Badge>
                    {nextLesson && !nextLesson.lesson.isLocked ? (
                      <Button
                        variant="primary"
                        onClick={() => navigateToLesson(nextLesson.lesson.id)}
                      >
                        Next Lesson
                        <FiArrowRight className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    onClick={markLessonComplete}
                    loading={completing}
                    fullWidth
                  >
                    Mark as Complete
                  </Button>
                )}
              </div>
            ) : currentAssignment ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/40 p-3 text-xs text-gray-600">
                  <span>
                    Activity {currentAssignmentIdx + 1} of {assignments.length}
                  </span>
                  <Badge
                    variant={
                      currentAssignment.type === 'mcq'
                        ? 'indigo'
                        : currentAssignment.type === 'text'
                          ? 'info'
                          : 'warning'
                    }
                  >
                    {currentAssignment.type}
                  </Badge>
                </div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {currentAssignment.title}
                </h2>
                {currentAssignment.type === 'mcq' ? (
                  <MCQPlayer
                    key={currentAssignment.id}
                    assignment={currentAssignment}
                    existingSubmission={currentAssignment.mySubmission}
                    onCompleted={() =>
                      handleAssignmentCompleted(currentAssignment.id)
                    }
                  />
                ) : currentAssignment.type === 'text' ? (
                  <TextSubmission
                    key={currentAssignment.id}
                    assignment={currentAssignment}
                    existingSubmission={currentAssignment.mySubmission}
                    onCompleted={() =>
                      handleAssignmentCompleted(currentAssignment.id)
                    }
                  />
                ) : (
                  <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4 text-sm text-amber-900">
                    Code assignments are temporarily unavailable.
                  </div>
                )}
              </div>
            ) : null
          ) : (
            // No assignments → mark complete after watching the video.
            <div>
              {!videoWatched ? (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800">
                  Watch at least 80% of the video to mark this lesson complete.
                </div>
              ) : lessonComplete ? (
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                  <Badge variant="success">
                    <FiCheck className="mr-1 inline h-3 w-3" />
                    Lesson completed
                  </Badge>
                  {nextLesson && !nextLesson.lesson.isLocked ? (
                    <Button
                      variant="primary"
                      onClick={() => navigateToLesson(nextLesson.lesson.id)}
                    >
                      Next Lesson
                      <FiArrowRight className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              ) : (
                <Button
                  variant="primary"
                  onClick={markLessonComplete}
                  loading={completing}
                  fullWidth
                >
                  Mark as Complete
                </Button>
              )}
            </div>
          )
          ) : null}

          {/* Footer navigation */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            <Button
              variant="ghost"
              size="sm"
              disabled={
                !previousLesson ||
                (isRecorded && previousLesson.lesson.isLocked)
              }
              onClick={() =>
                previousLesson && navigateToLesson(previousLesson.lesson.id)
              }
            >
              <FiArrowLeft className="h-4 w-4" />
              {isOngoing ? 'Previous Video' : 'Previous Lesson'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={
                !nextLesson || (isRecorded && nextLesson.lesson.isLocked)
              }
              onClick={() =>
                nextLesson && navigateToLesson(nextLesson.lesson.id)
              }
            >
              {isOngoing ? 'Next Video' : 'Next Lesson'}
              <FiArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
