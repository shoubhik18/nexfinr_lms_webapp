'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiClock, FiSend } from 'react-icons/fi';

import { apiGet, apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { formatDuration } from '@/lib/format';
import { normalizeLearnerTakeAssessment } from '@/lib/assessments/normalize';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { LearnerTakeAssessment } from '@/types';

export interface LearnerAssessmentTakePanelProps {
  assessmentId: string;
  onSubmitted?: () => void;
}

export function LearnerAssessmentTakePanel({
  assessmentId,
  onSubmitted,
}: LearnerAssessmentTakePanelProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeAssessment, setActiveAssessment] =
    useState<LearnerTakeAssessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const loadAssessment = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiGet<{ assessment: Record<string, unknown> }>(
        `/assessments/${assessmentId}/take`,
      );
      if (!res.success || !res.data?.assessment) {
        setLoadError(res.message ?? 'Failed to load assessment');
        setActiveAssessment(null);
        return;
      }

      const assessment = normalizeLearnerTakeAssessment(res.data.assessment);
      if (
        assessment.status === 'completed' &&
        !assessment.activeAttemptNumber
      ) {
        setLoadError('This assessment is already completed.');
        setActiveAssessment(null);
        return;
      }

      setActiveAssessment(assessment);
      setAnswers({});
      setRemainingSeconds(
        assessment.remainingSeconds ?? assessment.timeLimitMinutes * 60,
      );
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Failed to start assessment'));
      setActiveAssessment(null);
    } finally {
      setLoading(false);
    }
  }, [assessmentId]);

  useEffect(() => {
    void loadAssessment();
  }, [loadAssessment]);

  const submitAssessment = useCallback(
    async ({ timedOut = false } = {}) => {
      if (!activeAssessment || submittingRef.current) return;

      submittingRef.current = true;
      setSubmitting(true);

      const answerPayload = Object.entries(answers).map(
        ([questionId, optionId]) => ({ questionId, optionId }),
      );

      try {
        const res = await apiPost<{
          resultsReleased?: boolean;
          message?: string;
        }>(`/assessments/${activeAssessment.id}/submit`, {
          answers: answerPayload,
          timedOut,
        });

        showToast(
          res.message ??
            (timedOut
              ? 'Time ended — assessment submitted'
              : 'Assessment submitted'),
          'success',
        );
        setActiveAssessment(null);
        setAnswers({});
        setRemainingSeconds(null);
        onSubmitted?.();
        router.push(
          res.data?.resultsReleased
            ? '/learner/assessments?tab=results'
            : '/learner/assessments',
        );
      } catch (err) {
        showToast(
          getApiErrorMessage(err, 'Failed to submit assessment'),
          'error',
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [activeAssessment, answers, onSubmitted, router, showToast],
  );

  useEffect(() => {
    if (
      !activeAssessment ||
      activeAssessment.status === 'completed' ||
      remainingSeconds === null
    ) {
      return undefined;
    }

    if (remainingSeconds <= 0) {
      void submitAssessment({ timedOut: true });
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      setRemainingSeconds((current) => Math.max((current ?? 1) - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timerId);
  }, [remainingSeconds, activeAssessment, submitAssessment]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (loadError || !activeAssessment) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-gray-600">
          {loadError ?? 'Assessment unavailable.'}
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={() => router.push('/learner/assessments')}
        >
          Back to assessments
        </Button>
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
            Assessment
          </p>
          <h2 className="text-xl font-semibold text-gray-900">
            {activeAssessment.title}
          </h2>
          {activeAssessment.description ? (
            <p className="mt-1 text-sm text-gray-600">
              {activeAssessment.description}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={[
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium',
              remainingSeconds !== null && remainingSeconds <= 60
                ? 'bg-red-50 text-red-700'
                : 'bg-indigo-50 text-indigo-700',
            ].join(' ')}
          >
            <FiClock className="h-4 w-4" />
            {formatDuration(remainingSeconds)}
          </span>
          <Link href="/learner/assessments">
            <Button variant="secondary" size="sm">
              Back
            </Button>
          </Link>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitAssessment();
        }}
        className="space-y-5"
      >
        {activeAssessment.questions.map((question, idx) => (
          <article
            key={question.id ?? idx}
            className="rounded-lg border border-gray-100 bg-gray-50 p-4"
          >
            <h3 className="mb-3 text-sm font-medium text-gray-900">
              {idx + 1}. {question.text}
            </h3>
            <div className="space-y-2">
              {question.options.map((option) => (
                <label
                  key={option.id}
                  className={[
                    'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition',
                    answers[question.id ?? ''] === option.id
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-indigo-200',
                  ].join(' ')}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    checked={answers[question.id ?? ''] === option.id}
                    onChange={() =>
                      setAnswers((current) => ({
                        ...current,
                        [question.id ?? '']: option.id,
                      }))
                    }
                    className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{option.text}</span>
                </label>
              ))}
            </div>
          </article>
        ))}

        <Button type="submit" variant="primary" loading={submitting}>
          <FiSend className="h-4 w-4" />
          Submit assessment
        </Button>
      </form>
    </section>
  );
}
