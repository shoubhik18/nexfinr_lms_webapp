'use client';

import { useState } from 'react';
import {
  FiCheck,
  FiEdit3,
  FiList,
  FiPlus,
  FiTrash2,
  FiX,
} from 'react-icons/fi';

import { apiPost, apiPut } from '@/lib/apiClient';
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/errors';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { Assignment, AssignmentType, McqQuestion } from '@/types';

export interface AssignmentDrawerProps {
  lessonId: string;
  /** When set, the drawer opens in edit mode for this assignment. */
  assignment?: Assignment | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (assignment: Assignment) => void;
}

interface DraftQuestion {
  questionText: string;
  options: string[];
  correctIndex: number;
}

const NEW_QUESTION = (): DraftQuestion => ({
  questionText: '',
  options: ['', '', '', ''],
  correctIndex: 0,
});

function toDraftQuestions(questions: McqQuestion[]): DraftQuestion[] {
  if (questions.length === 0) return [NEW_QUESTION()];
  return questions.map((q) => {
    const options =
      q.options.length >= 4
        ? [...q.options]
        : [...q.options, ...Array(4 - q.options.length).fill('')];
    return {
      questionText: q.questionText,
      options,
      correctIndex: q.correctIndex ?? 0,
    };
  });
}

const TYPE_CARDS: Array<{
  type: AssignmentType;
  title: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    type: 'mcq',
    title: 'MCQ Quiz',
    description: 'Auto-graded multiple-choice questions.',
    icon: <FiList className="h-5 w-5" />,
  },
  {
    type: 'text',
    title: 'Text Answer',
    description: 'Long-form written response, manually reviewed.',
    icon: <FiEdit3 className="h-5 w-5" />,
  },
  // Code assignments disabled — requires Code Compiler service.
  // {
  //   type: 'code',
  //   title: 'Code Submission',
  //   description: 'Code editor with language selector, manually reviewed.',
  //   icon: <FiCode className="h-5 w-5" />,
  // },
];

export function AssignmentDrawer({
  lessonId,
  assignment = null,
  isOpen,
  onClose,
  onSaved,
}: AssignmentDrawerProps) {
  const { showToast } = useToast();
  const isEdit = Boolean(assignment);

  const [type, setType] = useState<AssignmentType | null>(
    assignment?.type ?? null,
  );
  const [title, setTitle] = useState(assignment?.title ?? '');
  const [description, setDescription] = useState(
    assignment?.description ?? '',
  );
  const [questions, setQuestions] = useState<DraftQuestion[]>(() =>
    assignment?.type === 'mcq' && assignment.questions?.length
      ? toDraftQuestions(assignment.questions)
      : [NEW_QUESTION()],
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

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

  function addQuestion() {
    setQuestions((qs) => [...qs, NEW_QUESTION()]);
  }

  function removeQuestion(idx: number) {
    setQuestions((qs) => (qs.length === 1 ? qs : qs.filter((_, i) => i !== idx)));
  }

  async function handleSave() {
    if (!type || !title.trim()) {
      showToast('Please fill in the assignment title.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const desc = description.trim();
      let body: Record<string, unknown>;
      if (type === 'mcq') {
        const cleanQuestions = questions.map((q, i) => {
          const options = q.options.map((o) => o.trim()).filter(Boolean);
          const correctIndex = Math.min(
            Math.max(0, q.correctIndex),
            Math.max(0, options.length - 1),
          );
          return {
            questionText: q.questionText.trim(),
            options,
            correctIndex,
            orderIndex: i,
          };
        });

        const invalid = cleanQuestions.find(
          (q) =>
            !q.questionText ||
            q.options.length < 2 ||
            q.correctIndex < 0 ||
            q.correctIndex >= q.options.length,
        );
        if (invalid) {
          showToast(
            'Each question needs text, at least 2 filled options, and a correct answer.',
            'error',
          );
          setSubmitting(false);
          return;
        }

        body = {
          title: title.trim(),
          ...(desc ? { description: desc } : {}),
          questions: cleanQuestions,
        };

        if (!isEdit) {
          body.type = 'mcq';
          body.orderIndex = 0;
        }
      } else {
        body = {
          title: title.trim(),
          ...(desc ? { description: desc } : {}),
        };

        if (!isEdit) {
          body.type = type;
          body.orderIndex = 0;
        }
      }

      const res = isEdit
        ? await apiPut<Assignment>(`/assignments/${assignment!.id}`, body)
        : await apiPost<Assignment>(`/lessons/${lessonId}/assignments`, body);

      if (!res.success || !res.data) {
        showToast(res.message ?? 'Failed to save assignment', 'error');
        return;
      }
      showToast(isEdit ? 'Assignment updated' : 'Assignment created', 'success');
      onSaved(res.data);
    } catch (err) {
      const fieldErrs = getApiFieldErrors(err);
      const firstField = Object.values(fieldErrs)[0];
      showToast(
        firstField ?? getApiErrorMessage(err, 'Failed to save assignment'),
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        type="button"
        aria-label="Close drawer"
        onClick={onClose}
        className="flex-1 bg-black/40"
      />
      <aside className="flex h-full w-[480px] flex-col bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <h2 className="text-base font-semibold text-gray-900">
            {isEdit ? 'Edit Assignment' : 'New Assignment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <FiX className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {type === null ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Choose what kind of assignment you want to create.
              </p>
              {TYPE_CARDS.map((card) => (
                <button
                  key={card.type}
                  type="button"
                  onClick={() => setType(card.type)}
                  className="flex w-full items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40"
                >
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                    {card.icon}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">
                      {card.title}
                    </span>
                    <span className="block text-xs text-gray-500">
                      {card.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {!isEdit ? (
                <button
                  type="button"
                  onClick={() => setType(null)}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  ← Choose different type
                </button>
              ) : (
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Type: {type}
                </p>
              )}

              <Input
                label="Assignment title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Module 1 quiz"
                required
              />

              {type !== 'mcq' ? (
                <div>
                  <label
                    htmlFor="assignment-description"
                    className="mb-1.5 block text-sm font-medium text-gray-700"
                  >
                    Description
                  </label>
                  <textarea
                    id="assignment-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    placeholder="Instructions for the learner..."
                  />
                </div>
              ) : null}

              {type === 'mcq' ? (
                <div className="space-y-4">
                  {questions.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="rounded-lg border border-gray-200 bg-gray-50/40 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Question {qIdx + 1}
                        </p>
                        {questions.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeQuestion(qIdx)}
                            className="text-gray-400 transition hover:text-red-600"
                            aria-label="Remove question"
                          >
                            <FiTrash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                      <Input
                        label="Question text"
                        value={q.questionText}
                        onChange={(e) =>
                          updateQuestion(qIdx, { questionText: e.target.value })
                        }
                        placeholder="What is..."
                      />
                      <div className="mt-3 space-y-2">
                        {q.options.map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className={[
                              'flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition cursor-pointer',
                              q.correctIndex === optIdx
                                ? 'border-green-400 bg-green-50'
                                : 'border-gray-200 bg-white',
                            ].join(' ')}
                          >
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() =>
                                updateQuestion(qIdx, { correctIndex: optIdx })
                              }
                              className="h-3.5 w-3.5 text-indigo-600"
                            />
                            <input
                              value={opt}
                              onChange={(e) =>
                                updateOption(qIdx, optIdx, e.target.value)
                              }
                              placeholder={`Option ${String.fromCharCode(
                                65 + optIdx,
                              )}`}
                              className="flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
                            />
                            {q.correctIndex === optIdx ? (
                              <FiCheck className="h-4 w-4 text-green-600" />
                            ) : null}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 py-2 text-sm font-medium text-gray-500 transition hover:border-indigo-400 hover:text-indigo-600"
                  >
                    <FiPlus className="h-4 w-4" />
                    Add question
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-3">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            loading={submitting}
            disabled={!type}
          >
            {isEdit ? 'Save Changes' : 'Save Assignment'}
          </Button>
        </footer>
      </aside>
    </div>
  );
}

export default AssignmentDrawer;
