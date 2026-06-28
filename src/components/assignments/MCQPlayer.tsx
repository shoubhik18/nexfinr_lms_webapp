'use client';

import { useMemo, useState } from 'react';
import { FiCheck, FiX } from 'react-icons/fi';

import { apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import type { Assignment, LearnerSubmission } from '@/types';

export interface MCQPlayerProps {
  assignment: Assignment;
  onCompleted: () => void;
  existingSubmission?: LearnerSubmission | null;
}

interface CheckResponse {
  isCorrect: boolean;
  correctIndex: number;
}

interface SubmitResponse {
  results: boolean[];
  score: number;
}

const NO_ANSWER = -1;

export function MCQPlayer({
  assignment,
  onCompleted,
  existingSubmission,
}: MCQPlayerProps) {
  const { showToast } = useToast();
  const questions = assignment.questions ?? [];
  const alreadySubmitted = Boolean(existingSubmission);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() =>
    questions.map(() => NO_ANSWER),
  );
  const [revealed, setRevealed] = useState<boolean[]>(() =>
    questions.map(() => false),
  );
  const [correctIndices, setCorrectIndices] = useState<(number | null)[]>(() =>
    questions.map(() => null),
  );
  const [checking, setChecking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(alreadySubmitted);

  const q = questions[currentIdx];
  const userAnswer = answers[currentIdx];
  const isRevealed = revealed[currentIdx] || finished;
  const correctIndex = correctIndices[currentIdx];
  const isLastQuestion = currentIdx === questions.length - 1;
  const allRevealed = useMemo(
    () => finished || revealed.every(Boolean),
    [finished, revealed],
  );

  function selectOption(optIdx: number) {
    if (isRevealed || finished) return;
    setAnswers((arr) => arr.map((v, i) => (i === currentIdx ? optIdx : v)));
  }

  async function handleSubmitQuestion() {
    if (userAnswer === NO_ANSWER) {
      showToast('Select an answer before submitting.', 'error');
      return;
    }
    setChecking(true);
    try {
      const res = await apiPost<CheckResponse>(
        `/assignments/${assignment.id}/submit/mcq/check`,
        { questionIndex: currentIdx, answer: userAnswer },
      );
      if (!res.success || !res.data) {
        showToast(res.message ?? 'Failed to check answer', 'error');
        return;
      }
      setCorrectIndices((prev) =>
        prev.map((v, i) =>
          i === currentIdx ? res.data!.correctIndex : v,
        ),
      );
      setRevealed((prev) =>
        prev.map((v, i) => (i === currentIdx ? true : v)),
      );
      showToast(
        res.data.isCorrect ? 'Correct answer!' : 'Wrong answer.',
        res.data.isCorrect ? 'success' : 'info',
      );
    } catch (err) {
      showToast(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to check answer',
        'error',
      );
    } finally {
      setChecking(false);
    }
  }

  async function handleFinishQuiz() {
    if (finished || alreadySubmitted) {
      onCompleted();
      return;
    }
    setFinishing(true);
    try {
      const res = await apiPost<SubmitResponse>(
        `/assignments/${assignment.id}/submit/mcq`,
        { answers },
      );
      if (!res.success || !res.data) {
        showToast(res.message ?? 'Failed to save quiz', 'error');
        return;
      }
      setFinished(true);
      showToast(
        `Quiz complete — ${res.data.results.filter(Boolean).length}/${questions.length} correct (${res.data.score}%)`,
        'success',
      );
      onCompleted();
    } catch (err) {
      showToast(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to save quiz',
        'error',
      );
    } finally {
      setFinishing(false);
    }
  }

  function goNextQuestion() {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    }
  }

  if (alreadySubmitted && !finished) {
    return (
      <div className="space-y-4 rounded-xl border border-green-100 bg-green-50 p-4">
        <p className="text-sm text-green-800">
          You have already completed this quiz
          {existingSubmission?.score != null
            ? ` (${existingSubmission.score}%)`
            : ''}
          .
        </p>
        <Button variant="primary" onClick={onCompleted}>
          Continue
        </Button>
      </div>
    );
  }

  if (!q) return null;

  const questionCorrect =
    isRevealed &&
    correctIndex !== null &&
    userAnswer === correctIndex;
  const questionWrong =
    isRevealed &&
    correctIndex !== null &&
    userAnswer !== NO_ANSWER &&
    userAnswer !== correctIndex;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>
          Question {currentIdx + 1} of {questions.length}
        </span>
        {allRevealed && !finished ? (
          <span className="font-medium text-green-700">All questions attempted</span>
        ) : null}
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <p className="mb-3 text-sm font-medium text-gray-900">
          <span className="mr-1 text-gray-400">Q{currentIdx + 1}.</span>
          {q.questionText}
        </p>
        <div className="space-y-2">
          {q.options.map((opt, optIdx) => {
            const selected = userAnswer === optIdx;
            const isCorrectOption =
              isRevealed && correctIndex !== null && optIdx === correctIndex;
            const isWrongSelection = isRevealed && selected && questionWrong;

            let cls =
              'border-gray-200 bg-white text-gray-700 hover:bg-gray-50';
            if (isCorrectOption) {
              cls = 'border-green-500 bg-green-100 text-green-800';
            } else if (isWrongSelection) {
              cls = 'border-red-500 bg-red-100 text-red-800';
            } else if (!isRevealed && selected) {
              cls = 'border-indigo-500 bg-indigo-50 text-indigo-700';
            }

            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => selectOption(optIdx)}
                disabled={isRevealed}
                className={[
                  'flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition',
                  cls,
                  isRevealed ? 'cursor-default' : 'cursor-pointer',
                ].join(' ')}
              >
                <span>
                  <span className="mr-2 font-semibold">
                    {String.fromCharCode(65 + optIdx)}.
                  </span>
                  {opt}
                </span>
                {isCorrectOption ? (
                  <FiCheck className="h-4 w-4 text-green-600" />
                ) : isWrongSelection ? (
                  <FiX className="h-4 w-4 text-red-600" />
                ) : null}
              </button>
            );
          })}
        </div>

        {isRevealed ? (
          <p
            className={[
              'mt-3 text-sm font-medium',
              questionCorrect ? 'text-green-700' : 'text-red-700',
            ].join(' ')}
          >
            {questionCorrect ? 'Correct answer!' : 'Wrong answer.'}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-end gap-2">
        {!isRevealed ? (
          <Button
            variant="primary"
            onClick={handleSubmitQuestion}
            loading={checking}
            disabled={userAnswer === NO_ANSWER}
          >
            Submit answer
          </Button>
        ) : isLastQuestion ? (
          <Button
            variant="primary"
            onClick={handleFinishQuiz}
            loading={finishing}
          >
            Continue
          </Button>
        ) : (
          <Button variant="primary" onClick={goNextQuestion}>
            Next question
          </Button>
        )}
      </div>
    </div>
  );
}

export default MCQPlayer;
