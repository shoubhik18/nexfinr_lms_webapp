'use client';

import dynamicImport from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { FiX } from 'react-icons/fi';

import { apiGet, apiPut } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { collectCourseLessons } from '@/lib/courses/collectLessons';
import { formatDateTime } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Table, type TableColumn } from '@/components/ui/Table';
import type {
  AdminSubmission,
  Assignment,
  AssignmentType,
  Course,
  PaginatedData,
  SubmissionStatus,
} from '@/types';

const MonacoEditor = dynamicImport(
  () => import('@monaco-editor/react').then((m) => m.default),
  { ssr: false },
);

interface FlattenedSubmission extends AdminSubmission {
  assignmentTitle: string;
  assignmentType: AssignmentType;
  lessonTitle: string;
}

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Passed', value: 'passed' },
  { label: 'Failed', value: 'failed' },
];

function statusVariant(status: SubmissionStatus) {
  if (status === 'passed') return 'success' as const;
  if (status === 'failed') return 'danger' as const;
  return 'warning' as const;
}

interface AssignmentMeta {
  id: string;
  title: string;
  type: AssignmentType;
  lessonTitle: string;
}

export default function SubmissionsPage() {
  const params = useParams<{ id: string }>();
  const courseId = params.id;
  const { showToast } = useToast();

  const [submissions, setSubmissions] = useState<FlattenedSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignmentFilter, setAssignmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewing, setReviewing] = useState<FlattenedSubmission | null>(null);
  const [feedback, setFeedback] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const cfg = { signal: controller.signal };

    (async () => {
      try {
        const courseRes = await apiGet<Course>(`/courses/${courseId}`, cfg);
        if (controller.signal.aborted) return;
        if (!courseRes.success || !courseRes.data) {
          throw new Error('Failed to load course');
        }

        const lessonAssignments: AssignmentMeta[] = [];
        await Promise.all(
          collectCourseLessons(courseRes.data).map((l) =>
            apiGet<Assignment[]>(`/lessons/${l.id}/assignments`, cfg).then(
              (res) => {
                for (const a of res.data ?? []) {
                  lessonAssignments.push({
                    id: a.id,
                    title: a.title,
                    type: a.type,
                    lessonTitle: l.title,
                  });
                }
              },
            ),
          ),
        );
        if (controller.signal.aborted) return;

        const flat: FlattenedSubmission[] = [];
        await Promise.all(
          lessonAssignments.map(async (meta) => {
            try {
              const res = await apiGet<PaginatedData<AdminSubmission>>(
                `/assignments/${meta.id}/submissions?limit=200`,
                cfg,
              );
              const list =
                (res.data as { submissions?: AdminSubmission[] } | undefined)
                  ?.submissions ??
                res.data?.items ??
                [];
              for (const s of list) {
                flat.push({
                  ...s,
                  assignmentId: s.assignmentId ?? meta.id,
                  assignmentTitle: meta.title,
                  assignmentType: meta.type,
                  lessonTitle: meta.lessonTitle,
                });
              }
            } catch {
              /* ignore individual assignment failures */
            }
          }),
        );
        if (controller.signal.aborted) return;

        flat.sort(
          (a, b) =>
            new Date(b.submittedAt).getTime() -
            new Date(a.submittedAt).getTime(),
        );
        setSubmissions(flat);
      } catch (err) {
        if (!controller.signal.aborted)
          showToast(
            getApiErrorMessage(err, 'Failed to load submissions'),
            'error',
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [courseId, showToast]);

  const assignmentOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: { label: string; value: string }[] = [
      { label: 'All Assignments', value: '' },
    ];
    for (const s of submissions) {
      if (seen.has(s.assignmentId)) continue;
      seen.add(s.assignmentId);
      out.push({ label: s.assignmentTitle, value: s.assignmentId });
    }
    return out;
  }, [submissions]);

  const filtered = useMemo(() => {
    return submissions.filter((s) => {
      if (assignmentFilter && s.assignmentId !== assignmentFilter) return false;
      if (statusFilter && s.status !== statusFilter) return false;
      return true;
    });
  }, [submissions, assignmentFilter, statusFilter]);

  function openReview(sub: FlattenedSubmission) {
    setReviewing(sub);
    const existing = (sub.submissionData as { feedback?: string })?.feedback;
    setFeedback(existing ?? '');
  }

  async function handleReview(status: 'passed' | 'failed') {
    if (!reviewing) return;
    setSubmittingReview(true);
    try {
      await apiPut(
        `/assignments/${reviewing.assignmentId}/submissions/${reviewing.id}/review`,
        { status, feedback: feedback.trim() || undefined },
      );
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === reviewing.id
            ? {
                ...s,
                status,
                reviewedAt: new Date().toISOString(),
                submissionData: feedback.trim()
                  ? { ...s.submissionData, feedback: feedback.trim() }
                  : s.submissionData,
              }
            : s,
        ),
      );
      showToast('Review submitted', 'success');
      setReviewing(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to submit review'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  }

  const columns: TableColumn<FlattenedSubmission>[] = [
    {
      header: 'Learner',
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-900">{s.learnerName}</p>
          <p className="truncate text-xs text-gray-500">{s.learnerEmail}</p>
        </div>
      ),
    },
    {
      header: 'Assignment',
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-700">
            {s.assignmentTitle}
          </p>
          <p className="truncate text-xs text-gray-500">{s.lessonTitle}</p>
        </div>
      ),
    },
    {
      header: 'Type',
      render: (s) => (
        <Badge
          variant={
            s.assignmentType === 'mcq'
              ? 'indigo'
              : s.assignmentType === 'text'
                ? 'info'
                : 'warning'
          }
        >
          {s.assignmentType}
        </Badge>
      ),
    },
    {
      header: 'Submitted',
      render: (s) => formatDateTime(s.submittedAt),
    },
    {
      header: 'Status',
      render: (s) => (
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
          {s.score !== null && s.score !== undefined ? (
            <span className="text-xs text-gray-500">{s.score}%</span>
          ) : null}
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      stopRowClick: true,
      render: (s) =>
        s.assignmentType !== 'mcq' && s.status === 'pending' ? (
          <Button variant="primary" size="sm" onClick={() => openReview(s)}>
            Review
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openReview(s)}
            className="!text-gray-600"
          >
            View
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-600">
        Review learner submissions for text, code, and MCQ assignments in this
        course.
      </p>

      <div className="flex items-end gap-3 overflow-x-auto">
        <div className="w-64 shrink-0">
          <Select
            label="Assignment"
            options={assignmentOptions}
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
          />
        </div>
        <div className="w-44 shrink-0">
          <Select
            label="Status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </div>

      <Table
        columns={columns}
        data={filtered}
        loading={loading}
        emptyMessage="No submissions yet"
        onRowClick={(s) => openReview(s)}
      />

      {reviewing ? (
        <ReviewPanel
          submission={reviewing}
          feedback={feedback}
          onFeedbackChange={setFeedback}
          onClose={() => setReviewing(null)}
          onReview={handleReview}
          submitting={submittingReview}
        />
      ) : null}
    </div>
  );
}

interface ReviewPanelProps {
  submission: FlattenedSubmission;
  feedback: string;
  onFeedbackChange: (value: string) => void;
  onClose: () => void;
  onReview: (status: 'passed' | 'failed') => void;
  submitting: boolean;
}

function ReviewPanel({
  submission,
  feedback,
  onFeedbackChange,
  onClose,
  onReview,
  submitting,
}: ReviewPanelProps) {
  const data = submission.submissionData as Record<string, unknown>;
  const isText = submission.assignmentType === 'text';
  const isCode = submission.assignmentType === 'code';
  const isMcq = submission.assignmentType === 'mcq';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40"
      onClick={onClose}
      role="presentation"
    >
      <aside
        className="absolute right-0 top-0 flex h-full w-full max-w-[500px] flex-col bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-start justify-between border-b border-gray-200 p-5">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <h2 className="truncate text-base font-semibold text-gray-900">
                {submission.assignmentTitle}
              </h2>
              <Badge
                variant={
                  submission.assignmentType === 'mcq'
                    ? 'indigo'
                    : submission.assignmentType === 'text'
                      ? 'info'
                      : 'warning'
                }
              >
                {submission.assignmentType}
              </Badge>
            </div>
            <p className="text-sm text-gray-700">{submission.learnerName}</p>
            <p className="text-xs text-gray-500">{submission.learnerEmail}</p>
            <p className="mt-1 text-xs text-gray-400">
              Submitted {formatDateTime(submission.submittedAt)}
            </p>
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

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {isText ? (
            <blockquote className="rounded border-l-4 border-indigo-400 bg-gray-50 p-4 text-sm text-gray-800">
              {String(data.answer ?? '')}
            </blockquote>
          ) : null}

          {isCode ? (
            <div>
              <p className="mb-2 text-xs uppercase tracking-wide text-gray-500">
                Language:{' '}
                <span className="font-mono text-gray-700">
                  {String(data.language ?? '')}
                </span>
              </p>
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <MonacoEditor
                  height="250px"
                  language={String(data.language ?? 'javascript')}
                  theme="vs-dark"
                  value={String(data.code ?? '')}
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    fontSize: 13,
                    scrollBeyondLastLine: false,
                  }}
                />
              </div>
            </div>
          ) : null}

          {isMcq ? (
            <div className="space-y-2 rounded-lg border border-gray-100 bg-gray-50 p-4 text-sm">
              <p className="font-medium text-gray-700">MCQ submission</p>
              <p className="text-xs text-gray-500">
                Score:{' '}
                <span className="font-semibold text-gray-700">
                  {submission.score ?? 0}%
                </span>{' '}
                · Status:{' '}
                <Badge variant={statusVariant(submission.status)}>
                  {submission.status}
                </Badge>
              </p>
              {Array.isArray(data.results) ? (
                <p className="text-xs text-gray-500">
                  {((data.results as boolean[]).filter(Boolean).length)} /{' '}
                  {(data.results as boolean[]).length} questions correct
                </p>
              ) : null}
            </div>
          ) : null}

          {(data.feedback as string | undefined) ? (
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-4 text-sm">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Previous feedback
              </p>
              <p className="text-gray-700">{String(data.feedback)}</p>
            </div>
          ) : null}

          {submission.status === 'pending' && !isMcq ? (
            <div>
              <label
                htmlFor="feedback"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Feedback (optional)
              </label>
              <textarea
                id="feedback"
                rows={4}
                value={feedback}
                onChange={(e) => onFeedbackChange(e.target.value)}
                disabled={submitting}
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-gray-50"
              />
            </div>
          ) : null}
        </div>

        {submission.status === 'pending' && !isMcq ? (
          <footer className="flex items-center justify-end gap-2 border-t border-gray-200 p-4">
            <Button
              variant="danger"
              onClick={() => onReview('failed')}
              loading={submitting}
            >
              Fail
            </Button>
            <Button
              variant="primary"
              onClick={() => onReview('passed')}
              loading={submitting}
              className="!bg-green-600 hover:!bg-green-700 focus:!ring-green-500"
            >
              Pass
            </Button>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
