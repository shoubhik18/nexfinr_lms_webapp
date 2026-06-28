import type {
  AssessmentListItem,
  AssessmentQuestion,
  AssessmentResultRow,
  AssessmentSubmissionDetail,
  AssignedLearner,
  LearnerAssessmentListItem,
  LearnerTakeAssessment,
  StaffAssessmentDetail,
} from '@/types';

type Raw = Record<string, unknown>;

function pick<T>(row: Raw, camel: string, snake: string): T | undefined {
  if (row[camel] !== undefined && row[camel] !== null) {
    return row[camel] as T;
  }
  if (row[snake] !== undefined && row[snake] !== null) {
    return row[snake] as T;
  }
  return undefined;
}

function num(row: Raw, camel: string, snake: string, fallback = 0): number {
  const v = pick<number | string>(row, camel, snake);
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function bool(row: Raw, camel: string, snake: string, fallback = false): boolean {
  const v = pick<unknown>(row, camel, snake);
  if (typeof v === 'boolean') return v;
  if (v === 1 || v === '1' || v === 'true') return true;
  if (v === 0 || v === '0' || v === 'false') return false;
  return fallback;
}

function str(row: Raw, camel: string, snake: string): string | null {
  const v = pick<string>(row, camel, snake);
  return v ?? null;
}

function iso(row: Raw, camel: string, snake: string): string | null {
  const v = pick<string | Date>(row, camel, snake);
  if (!v) return null;
  return v instanceof Date ? v.toISOString() : String(v);
}

export function normalizeAssessmentListItem(row: Raw): AssessmentListItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    description: pick<string | null>(row, 'description', 'description') ?? null,
    timeLimitMinutes: num(row, 'timeLimitMinutes', 'time_limit_minutes'),
    allowRetake: bool(row, 'allowRetake', 'allow_retake'),
    resultsReleased: bool(row, 'resultsReleased', 'results_released'),
    isActive: bool(row, 'isActive', 'is_active', true),
    createdAt: iso(row, 'createdAt', 'created_at') ?? '',
    questionCount: num(row, 'questionCount', 'question_count'),
    assignedLearnerCount: num(row, 'assignedLearnerCount', 'assigned_learner_count'),
  };
}

export function normalizeQuestion(row: Raw): AssessmentQuestion {
  const optionsRaw = (row.options as Raw[] | undefined) ?? [];
  return {
    id: row.id !== undefined ? String(row.id) : undefined,
    text: String(row.text ?? row.questionText ?? ''),
    orderIndex: num(row, 'orderIndex', 'order_index', 0),
    options: optionsRaw.map((opt) => ({
      id: String(opt.id),
      text: String(opt.text ?? opt.optionText ?? ''),
      orderIndex: num(opt, 'orderIndex', 'order_index', 0),
      ...(opt.isCorrect !== undefined ? { isCorrect: Boolean(opt.isCorrect) } : {}),
    })),
  };
}

export function normalizeAssignedLearner(row: Raw): AssignedLearner {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    email: String(row.email ?? ''),
    assignedAt: iso(row, 'assignedAt', 'assigned_at') ?? '',
    reattemptsAllowed: num(row, 'reattemptsAllowed', 'reattempts_allowed'),
    attemptCount: num(row, 'attemptCount', 'attempt_count'),
    latestAttemptNumber:
      pick<number | null>(row, 'latestAttemptNumber', 'latest_attempt_number') ??
      null,
    latestScore: pick<number | null>(row, 'latestScore', 'latest_score') ?? null,
    latestTotalQuestions:
      pick<number | null>(row, 'latestTotalQuestions', 'latest_total_questions') ??
      null,
    latestSubmittedAt: iso(row, 'latestSubmittedAt', 'latest_submitted_at'),
    activeAttemptNumber:
      pick<number | null>(row, 'activeAttemptNumber', 'active_attempt_number') ??
      null,
    activeStartedAt: iso(row, 'activeStartedAt', 'active_started_at'),
  };
}

export function normalizeStaffAssessmentDetail(raw: Raw): StaffAssessmentDetail {
  const base = normalizeAssessmentListItem(raw);
  const questionsRaw = (raw.questions as Raw[] | undefined) ?? [];
  const learnersRaw =
    (raw.assignedLearners as Raw[] | undefined) ??
    (raw.assigned_learners as Raw[] | undefined) ??
    [];

  return {
    ...base,
    updatedAt: iso(raw, 'updatedAt', 'updated_at') ?? undefined,
    submissionCount: num(raw, 'submissionCount', 'submission_count'),
    questions: questionsRaw.map(normalizeQuestion),
    assignedLearners: learnersRaw.map(normalizeAssignedLearner),
  };
}

export function normalizeAssessmentResultRow(row: Raw): AssessmentResultRow {
  return {
    submissionId: String(
      pick(row, 'submissionId', 'submission_id') ?? row.id ?? '',
    ),
    learnerId: String(pick(row, 'learnerId', 'learner_id') ?? ''),
    learnerName: String(pick(row, 'learnerName', 'learner_name') ?? ''),
    learnerEmail: String(pick(row, 'learnerEmail', 'learner_email') ?? ''),
    attemptNumber: num(row, 'attemptNumber', 'attempt_number'),
    score: num(row, 'score', 'score'),
    totalQuestions: num(row, 'totalQuestions', 'total_questions'),
    percentage: num(row, 'percentage', 'percentage'),
    timedOut: bool(row, 'timedOut', 'timed_out'),
    submittedAt: iso(row, 'submittedAt', 'submitted_at') ?? '',
    timeTakenSeconds:
      pick<number | null>(row, 'timeTakenSeconds', 'time_taken_seconds') ?? null,
  };
}

export function normalizeLearnerAssessmentListItem(
  row: Raw,
): LearnerAssessmentListItem {
  const statusRaw = String(row.status ?? '');
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    description: str(row, 'description', 'description'),
    timeLimitMinutes: num(row, 'timeLimitMinutes', 'time_limit_minutes'),
    allowRetake: bool(row, 'allowRetake', 'allow_retake'),
    resultsReleased: bool(row, 'resultsReleased', 'results_released'),
    reattemptsAllowed: num(row, 'reattemptsAllowed', 'reattempts_allowed'),
    totalQuestions: num(row, 'totalQuestions', 'total_questions'),
    attemptCount: num(row, 'attemptCount', 'attempt_count'),
    score: pick<number | null>(row, 'score', 'score') ?? null,
    submittedTotalQuestions:
      pick<number | null>(
        row,
        'submittedTotalQuestions',
        'submitted_total_questions',
      ) ?? null,
    latestAttemptNumber:
      pick<number | null>(row, 'latestAttemptNumber', 'latest_attempt_number') ??
      null,
    submittedAt: iso(row, 'submittedAt', 'submitted_at'),
    remainingSeconds:
      pick<number | null>(row, 'remainingSeconds', 'remaining_seconds') ?? null,
    activeAttemptNumber:
      pick<number | null>(row, 'activeAttemptNumber', 'active_attempt_number') ??
      null,
    status: statusRaw === 'completed' ? 'completed' : 'pending',
  };
}

export function normalizeLearnerTakeAssessment(raw: Raw): LearnerTakeAssessment {
  const questionsRaw = (raw.questions as Raw[] | undefined) ?? [];
  const statusRaw = String(raw.status ?? '');
  return {
    id: String(raw.id),
    title: String(raw.title ?? ''),
    description: str(raw, 'description', 'description'),
    timeLimitMinutes: num(raw, 'timeLimitMinutes', 'time_limit_minutes'),
    allowRetake: bool(raw, 'allowRetake', 'allow_retake'),
    resultsReleased: bool(raw, 'resultsReleased', 'results_released'),
    reattemptsAllowed: num(raw, 'reattemptsAllowed', 'reattempts_allowed'),
    activeAttemptNumber:
      pick<number | null>(raw, 'activeAttemptNumber', 'active_attempt_number') ??
      null,
    latestAttemptNumber:
      pick<number | null>(raw, 'latestAttemptNumber', 'latest_attempt_number') ??
      null,
    score: pick<number | null>(raw, 'score', 'score') ?? null,
    totalQuestions: pick<number | null>(raw, 'totalQuestions', 'total_questions') ?? null,
    submittedAt: iso(raw, 'submittedAt', 'submitted_at'),
    startedAt: iso(raw, 'startedAt', 'started_at'),
    endsAt: iso(raw, 'endsAt', 'ends_at'),
    remainingSeconds:
      pick<number | null>(raw, 'remainingSeconds', 'remaining_seconds') ?? null,
    status: statusRaw === 'completed' ? 'completed' : 'pending',
    questions: questionsRaw.map(normalizeQuestion),
  };
}

export function normalizeLearnerResultRow(row: Raw): AssessmentResultRow {
  return {
    submissionId: String(pick(row, 'submissionId', 'id') ?? row.id ?? ''),
    learnerId: String(pick(row, 'learnerId', 'learner_id') ?? ''),
    learnerName: String(
      pick(row, 'learnerName', 'assessment_title') ??
        pick(row, 'assessmentTitle', 'assessment_title') ??
        '',
    ),
    learnerEmail: String(pick(row, 'learnerEmail', 'learner_email') ?? ''),
    attemptNumber: num(row, 'attemptNumber', 'attempt_number'),
    score: num(row, 'score', 'score'),
    totalQuestions: num(row, 'totalQuestions', 'total_questions'),
    percentage: num(row, 'percentage', 'percentage'),
    timedOut: bool(row, 'timedOut', 'timed_out'),
    submittedAt: iso(row, 'submittedAt', 'submitted_at') ?? '',
    timeTakenSeconds:
      pick<number | null>(row, 'timeTakenSeconds', 'time_taken_seconds') ?? null,
  };
}

export interface LearnerReleasedResult {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  attemptNumber: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  timedOut: boolean;
  submittedAt: string;
  timeTakenSeconds: number | null;
}

export function normalizeLearnerReleasedResult(row: Raw): LearnerReleasedResult {
  return {
    id: String(row.id),
    assessmentId: String(pick(row, 'assessmentId', 'assessment_id') ?? ''),
    assessmentTitle: String(
      pick(row, 'assessmentTitle', 'assessment_title') ?? '',
    ),
    attemptNumber: num(row, 'attemptNumber', 'attempt_number'),
    score: num(row, 'score', 'score'),
    totalQuestions: num(row, 'totalQuestions', 'total_questions'),
    percentage: num(row, 'percentage', 'percentage'),
    timedOut: bool(row, 'timedOut', 'timed_out'),
    submittedAt: iso(row, 'submittedAt', 'submitted_at') ?? '',
    timeTakenSeconds:
      pick<number | null>(row, 'timeTakenSeconds', 'time_taken_seconds') ?? null,
  };
}

export function normalizeSubmissionDetail(raw: Raw): AssessmentSubmissionDetail {
  const answersRaw = (raw.answers as Raw[] | undefined) ?? [];
  return {
    id: String(raw.id),
    learnerId: pick<string>(raw, 'learnerId', 'learner_id'),
    learnerName: pick<string>(raw, 'learnerName', 'learner_name'),
    learnerEmail: pick<string>(raw, 'learnerEmail', 'learner_email'),
    attemptNumber: num(raw, 'attemptNumber', 'attempt_number'),
    score: num(raw, 'score', 'score'),
    totalQuestions: num(raw, 'totalQuestions', 'total_questions'),
    timedOut: bool(raw, 'timedOut', 'timed_out'),
    submittedAt: iso(raw, 'submittedAt', 'submitted_at') ?? '',
    percentage: num(raw, 'percentage', 'percentage'),
    title: pick<string>(raw, 'title', 'title'),
    answers: answersRaw.map((a) => ({
      questionId: String(a.questionId ?? a.question_id),
      questionText: String(a.questionText ?? a.question_text ?? ''),
      orderIndex: num(a, 'orderIndex', 'order_index'),
      optionId: String(a.optionId ?? a.option_id ?? ''),
      optionText: String(a.optionText ?? a.option_text ?? ''),
      isCorrect: bool(a, 'isCorrect', 'is_correct'),
      selectedOptionId: pick<string>(
        a,
        'selectedOptionId',
        'selected_option_id',
      ),
    })),
  };
}
