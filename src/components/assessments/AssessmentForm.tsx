'use client';

import { useEffect, useMemo, useState } from 'react';
import { FiCheck, FiPlus, FiTrash2 } from 'react-icons/fi';

import { apiGet } from '@/lib/apiClient';
import { validateAssessmentPayload } from '@/lib/assessments/validate';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import type {
  AssessmentFormPayload,
  AssessmentQuestionInput,
  StaffAssessmentDetail,
  User,
} from '@/types';
import type { PaginatedData } from '@/types';

export interface AssessmentFormProps {
  initial?: StaffAssessmentDetail | null;
  submitting?: boolean;
  questionsLocked?: boolean;
  onSubmit: (payload: AssessmentFormPayload) => void | Promise<void>;
  onCancel?: () => void;
  onValidationError?: (message: string) => void;
  submitLabel?: string;
}

interface DraftQuestion extends AssessmentQuestionInput {}

function createBlankQuestion(): DraftQuestion {
  return {
    text: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0,
  };
}

function assessmentToDraft(assessment: StaffAssessmentDetail): AssessmentFormPayload {
  return {
    title: assessment.title,
    description: assessment.description ?? '',
    timeLimitMinutes: assessment.timeLimitMinutes,
    allowRetake: assessment.allowRetake,
    learnerIds: assessment.assignedLearners.map((l) => l.id),
    questions:
      assessment.questions.length > 0
        ? assessment.questions.map((q) => {
            const correctOptionIndex = q.options.findIndex((o) => o.isCorrect);
            return {
              text: q.text,
              options: q.options.map((o) => o.text),
              correctOptionIndex: correctOptionIndex >= 0 ? correctOptionIndex : 0,
            };
          })
        : [createBlankQuestion()],
  };
}

export function AssessmentForm({
  initial = null,
  submitting = false,
  questionsLocked = false,
  onSubmit,
  onCancel,
  onValidationError,
  submitLabel = 'Save assessment',
}: AssessmentFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(
    initial?.timeLimitMinutes ?? 30,
  );
  const [allowRetake, setAllowRetake] = useState(initial?.allowRetake ?? false);
  const [questions, setQuestions] = useState<DraftQuestion[]>(() =>
    initial ? assessmentToDraft(initial).questions : [createBlankQuestion()],
  );
  const [learnerIds, setLearnerIds] = useState<string[]>(
    initial?.assignedLearners.map((l) => l.id) ?? [],
  );
  const [learners, setLearners] = useState<User[]>([]);
  const [loadingLearners, setLoadingLearners] = useState(true);
  const [learnerSearch, setLearnerSearch] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoadingLearners(true);
    apiGet<PaginatedData<User>>('/users?role=learner&limit=100', {
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setLearners(res.data?.users ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLearners([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingLearners(false);
      });
    return () => controller.abort();
  }, []);

  const filteredLearners = useMemo(() => {
    const q = learnerSearch.trim().toLowerCase();
    if (!q) return learners;
    return learners.filter(
      (u) =>
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [learners, learnerSearch]);

  function updateQuestion(idx: number, patch: Partial<DraftQuestion>) {
    setQuestions((qs) =>
      qs.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    );
  }

  function updateOption(qIdx: number, optIdx: number, value: string) {
    setQuestions((qs) =>
      qs.map((q, i) =>
        i === qIdx
          ? {
              ...q,
              options: q.options.map((o, j) => (j === optIdx ? value : o)),
            }
          : q,
      ),
    );
  }

  function toggleLearner(id: string) {
    setLearnerIds((current) =>
      current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: AssessmentFormPayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      timeLimitMinutes,
      allowRetake,
      questions,
      learnerIds,
    };
    const err = validateAssessmentPayload(payload);
    if (err) {
      onValidationError?.(err);
      return;
    }
    void onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          disabled={submitting}
        />
        <Input
          label="Time limit (minutes)"
          type="number"
          min={1}
          max={480}
          value={String(timeLimitMinutes)}
          onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
          required
          disabled={submitting}
        />
      </div>

      <div>
        <label
          htmlFor="assessment-description"
          className="mb-1.5 block text-sm font-medium text-gray-700"
        >
          Description
        </label>
        <textarea
          id="assessment-description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={submitting}
          className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-gray-50"
          placeholder="Optional description for learners..."
        />
      </div>

      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={allowRetake}
          onChange={(e) => setAllowRetake(e.target.checked)}
          disabled={submitting}
          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
        Allow learners to retake after completion
      </label>

      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Questions</h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Each question needs 4 or 5 answer options.
          </p>
        </div>
        {questionsLocked ? (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            Questions are locked because learners have already submitted this
            assessment. You can still update title, description, time limit,
            retake settings, and learner assignments.
          </div>
        ) : null}
        {questions.map((question, qIdx) => (
          <article
            key={qIdx}
            className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                Question {qIdx + 1}
              </span>
              {questions.length > 1 && !questionsLocked ? (
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((qs) => qs.filter((_, i) => i !== qIdx))
                  }
                  className="rounded p-1 text-gray-400 transition hover:bg-white hover:text-red-600"
                  aria-label="Remove question"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            <textarea
              rows={2}
              value={question.text}
              onChange={(e) => updateQuestion(qIdx, { text: e.target.value })}
              required
              disabled={submitting || questionsLocked}
              placeholder="Question text"
              className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-gray-50"
            />

            <div className="grid gap-2 sm:grid-cols-2">
              {question.options.map((option, optIdx) => (
                <div key={optIdx} className="flex items-center gap-2">
                  <input
                    value={option}
                    onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                    required
                    disabled={submitting || questionsLocked}
                    placeholder={`Option ${optIdx + 1}`}
                    className="block min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-gray-50"
                  />
                  <button
                    type="button"
                    title="Mark correct answer"
                    onClick={() =>
                      updateQuestion(qIdx, { correctOptionIndex: optIdx })
                    }
                    disabled={questionsLocked}
                    className={[
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition',
                      question.correctOptionIndex === optIdx
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-300 bg-white text-gray-400 hover:border-indigo-300 hover:text-indigo-600',
                    ].join(' ')}
                  >
                    <FiCheck className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {!questionsLocked ? (
              <div className="flex gap-2">
                {question.options.length < 5 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      updateQuestion(qIdx, {
                        options: [...question.options, ''],
                      })
                    }
                    disabled={submitting}
                  >
                    Add 5th option
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      updateQuestion(qIdx, {
                        options: question.options.slice(0, 4),
                        correctOptionIndex:
                          question.correctOptionIndex > 3
                            ? 0
                            : question.correctOptionIndex,
                      })
                    }
                    disabled={submitting}
                  >
                    Remove 5th option
                  </Button>
                )}
              </div>
            ) : null}
          </article>
        ))}

        {!questionsLocked ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              setQuestions((qs) => [...qs, createBlankQuestion()])
            }
            disabled={submitting}
          >
            <FiPlus className="h-4 w-4" />
            Add question
          </Button>
        ) : null}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900">Assign learners</h3>
        <Input
          label="Search learners"
          value={learnerSearch}
          onChange={(e) => setLearnerSearch(e.target.value)}
          disabled={submitting || loadingLearners}
          placeholder="Filter by name or email..."
        />
        {loadingLearners ? (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        ) : filteredLearners.length === 0 ? (
          <p className="text-sm text-gray-500">No learners found.</p>
        ) : (
          <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-gray-100 bg-white p-3">
            {filteredLearners.map((learner) => (
              <label
                key={learner.id}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={learnerIds.includes(learner.id)}
                  onChange={() => toggleLearner(learner.id)}
                  disabled={submitting}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-medium">{learner.name}</span>
                <span className="text-gray-500">{learner.email}</span>
              </label>
            ))}
          </div>
        )}
        <p className="text-xs text-gray-500">
          {learnerIds.length} learner{learnerIds.length === 1 ? '' : 's'} selected
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" loading={submitting}>
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export default AssessmentForm;
