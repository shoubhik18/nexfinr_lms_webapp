'use client';

import { FiCheck, FiX } from 'react-icons/fi';

import { formatDateTime } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import type { AssessmentSubmissionDetail } from '@/types';

export interface SubmissionDetailDrawerProps {
  detail: AssessmentSubmissionDetail | null;
  loading?: boolean;
  onClose: () => void;
  title?: string;
}

export function SubmissionDetailDrawer({
  detail,
  loading = false,
  onClose,
  title = 'Submission detail',
}: SubmissionDetailDrawerProps) {
  if (!detail && !loading) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40"
      onClick={onClose}
      role="presentation"
    >
      <aside
        className="absolute right-0 top-0 flex h-full w-full max-w-lg flex-col bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-start justify-between border-b border-gray-200 p-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900">{title}</h2>
            {detail ? (
              <>
                {detail.learnerName ? (
                  <p className="mt-1 text-sm text-gray-700">{detail.learnerName}</p>
                ) : null}
                {detail.learnerEmail ? (
                  <p className="text-xs text-gray-500">{detail.learnerEmail}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                  <span>Attempt {detail.attemptNumber}</span>
                  <span>
                    Score {detail.score}/{detail.totalQuestions} ({detail.percentage}%)
                  </span>
                  {detail.timedOut ? (
                    <Badge variant="warning">Timed out</Badge>
                  ) : null}
                  <span>{formatDateTime(detail.submittedAt)}</span>
                </div>
              </>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
          >
            <FiX className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : detail ? (
            <div className="space-y-4">
              {detail.answers.map((answer, idx) => (
                <article
                  key={`${answer.questionId}-${answer.optionId}`}
                  className="rounded-lg border border-gray-100 bg-gray-50 p-4"
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-gray-900">
                      {idx + 1}. {answer.questionText}
                    </p>
                    {answer.isCorrect ? (
                      <Badge variant="success">
                        <FiCheck className="mr-1 inline h-3 w-3" />
                        Correct
                      </Badge>
                    ) : (
                      <Badge variant="danger">Incorrect</Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-700">{answer.optionText}</p>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

export default SubmissionDetailDrawer;
