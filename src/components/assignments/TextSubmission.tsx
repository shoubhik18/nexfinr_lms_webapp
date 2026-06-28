'use client';

import { useState } from 'react';
import { FiInfo } from 'react-icons/fi';

import { apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { Assignment, LearnerSubmission } from '@/types';

export interface TextSubmissionProps {
  assignment: Assignment;
  onCompleted: () => void;
  existingSubmission?: LearnerSubmission | null;
}

export function TextSubmission({
  assignment,
  onCompleted,
  existingSubmission,
}: TextSubmissionProps) {
  const { showToast } = useToast();
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<LearnerSubmission | null>(
    existingSubmission ?? null,
  );

  async function handleSubmit() {
    const trimmed = answer.trim();
    if (trimmed.length < 1) {
      showToast('Please write an answer before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost<LearnerSubmission>(
        `/assignments/${assignment.id}/submit/text`,
        { answer: trimmed },
      );
      if (!res.success || !res.data) {
        showToast(res.message ?? 'Failed to submit', 'error');
        return;
      }
      setSubmitted(res.data);
      showToast('Answer submitted', 'success');
    } catch (err) {
      showToast(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to submit',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    const submittedAnswer =
      (submitted.submissionData as { answer?: string })?.answer ?? answer;
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
          <FiInfo className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-500" />
          <div>
            <p className="text-sm font-semibold text-blue-900">
              Your answer has been submitted for review.
            </p>
            <p className="text-xs text-blue-700">
              An instructor will assess your response and you&apos;ll see the
              outcome when it&apos;s ready.
            </p>
          </div>
          <Badge variant="info" className="ml-auto">
            {submitted.status}
          </Badge>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
            Your answer
          </p>
          <blockquote className="whitespace-pre-wrap border-l-4 border-indigo-200 pl-3 text-sm text-gray-700">
            {submittedAnswer}
          </blockquote>
        </div>
        <div className="flex justify-end">
          {submitted.status === 'passed' ? (
            <Button variant="primary" onClick={onCompleted}>
              Continue
            </Button>
          ) : submitted.status === 'failed' ? (
            <Button
              variant="secondary"
              onClick={() => {
                setSubmitted(null);
                setAnswer('');
              }}
            >
              Revise and resubmit
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {assignment.description ? (
        <p className="text-sm text-gray-700">{assignment.description}</p>
      ) : null}
      <div>
        <label
          htmlFor={`text-answer-${assignment.id}`}
          className="mb-1.5 block text-sm font-medium text-gray-700"
        >
          Your answer
        </label>
        <textarea
          id={`text-answer-${assignment.id}`}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={8}
          className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          placeholder="Write your response here..."
        />
        <p className="mt-1.5 text-xs text-gray-500">
          {answer.length} characters
        </p>
      </div>
      <div className="flex justify-end">
        <Button
          variant="primary"
          onClick={handleSubmit}
          loading={submitting}
          disabled={answer.trim().length < 1}
        >
          Submit Answer
        </Button>
      </div>
    </div>
  );
}

export default TextSubmission;
