'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  FiArrowLeft,
  FiEye,
  FiEyeOff,
  FiPower,
  FiRotateCcw,
  FiTrash2,
} from 'react-icons/fi';

import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
} from '@/lib/apiClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import {
  formatDate,
  formatDateTime,
  formatDuration,
} from '@/lib/format';
import {
  normalizeAssessmentResultRow,
  normalizeStaffAssessmentDetail,
  normalizeSubmissionDetail,
} from '@/lib/assessments/normalize';
import { buildAssessmentApiBody } from '@/lib/assessments/validate';
import { AssessmentForm } from '@/components/assessments/AssessmentForm';
import { SubmissionDetailDrawer } from '@/components/assessments/SubmissionDetailDrawer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import { TabGroup } from '@/components/ui/TabGroup';
import { Table, type TableColumn } from '@/components/ui/Table';
import type {
  AssessmentFormPayload,
  AssessmentResultRow,
  AssessmentSubmissionDetail,
  StaffAssessmentDetail,
} from '@/types';

type Tab = 'details' | 'results';

export default function EditAssessmentPage() {
  const params = useParams<{ id: string }>();
  const assessmentId = params.id;
  const router = useRouter();
  const { canDelete } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>('details');
  const [assessment, setAssessment] = useState<StaffAssessmentDetail | null>(
    null,
  );
  const [results, setResults] = useState<AssessmentResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [togglingActive, setTogglingActive] = useState(false);
  const [grantLoading, setGrantLoading] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [detailSubmissionId, setDetailSubmissionId] = useState<string | null>(
    null,
  );
  const [detail, setDetail] = useState<AssessmentSubmissionDetail | null>(
    null,
  );
  const [detailLoading, setDetailLoading] = useState(false);

  const loadAssessment = useCallback(async () => {
    const res = await apiGet<{ assessment: Record<string, unknown> }>(
      `/assessments/${assessmentId}`,
    );
    if (!res.success || !res.data?.assessment) {
      throw new Error(res.message ?? 'Failed to load assessment');
    }
    setAssessment(normalizeStaffAssessmentDetail(res.data.assessment));
  }, [assessmentId]);

  const loadResults = useCallback(async () => {
    setLoadingResults(true);
    try {
      const res = await apiGet<{ results: Record<string, unknown>[] }>(
        `/assessments/${assessmentId}/results`,
      );
      const rows = res.data?.results ?? [];
      setResults(rows.map(normalizeAssessmentResultRow));
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load results'), 'error');
    } finally {
      setLoadingResults(false);
    }
  }, [assessmentId, showToast]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    loadAssessment()
      .catch(() => {
        if (!controller.signal.aborted) {
          showToast('Failed to load assessment', 'error');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadAssessment, showToast]);

  useEffect(() => {
    if (tab !== 'results') return;
    void loadResults();
  }, [tab, loadResults]);

  async function handleSubmit(payload: AssessmentFormPayload) {
    setSubmitting(true);
    try {
      const res = await apiPut(
        `/assessments/${assessmentId}`,
        buildAssessmentApiBody(payload),
      );
      if (!res.success) {
        showToast(res.message ?? 'Failed to update assessment', 'error');
        return;
      }
      showToast('Assessment updated', 'success');
      await loadAssessment();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, 'Failed to update assessment'),
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive() {
    if (!assessment) return;
    setTogglingActive(true);
    try {
      const active = !assessment.isActive;
      const res = await apiPut<{ isActive: boolean }>(
        `/assessments/${assessmentId}/active`,
        { active },
      );
      if (!res.success) {
        showToast(res.message ?? 'Failed to update assessment status', 'error');
        return;
      }
      showToast(
        active ? 'Assessment activated' : 'Assessment deactivated',
        'success',
      );
      await loadAssessment();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, 'Failed to update assessment status'),
        'error',
      );
    } finally {
      setTogglingActive(false);
    }
  }

  async function toggleResultsRelease() {
    if (!assessment) return;
    setReleasing(true);
    try {
      const released = !assessment.resultsReleased;
      const res = await apiPut<{ resultsReleased: boolean }>(
        `/assessments/${assessmentId}/results-release`,
        { released },
      );
      if (!res.success) {
        showToast(res.message ?? 'Failed to update results release', 'error');
        return;
      }
      showToast(
        released ? 'Results released' : 'Results hidden',
        'success',
      );
      await loadAssessment();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, 'Failed to update results release'),
        'error',
      );
    } finally {
      setReleasing(false);
    }
  }

  async function grantReattempt(learnerId: string) {
    setGrantLoading(learnerId);
    try {
      const res = await apiPost(
        `/assessments/${assessmentId}/learners/${learnerId}/reattempt`,
      );
      if (!res.success) {
        showToast(res.message ?? 'Failed to grant reattempt', 'error');
        return;
      }
      showToast('Reattempt granted', 'success');
      await loadAssessment();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Failed to grant reattempt'), 'error');
    } finally {
      setGrantLoading(null);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await apiDelete(`/assessments/${assessmentId}`);
      showToast('Assessment deleted', 'success');
      router.push('/admin/assessments');
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Failed to delete assessment'), 'error');
    } finally {
      setDeleting(false);
      setPendingDelete(false);
    }
  }

  async function openSubmissionDetail(submissionId: string) {
    setDetailSubmissionId(submissionId);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await apiGet<{ submission: Record<string, unknown> }>(
        `/assessments/${assessmentId}/submissions/${submissionId}`,
      );
      if (!res.success || !res.data?.submission) {
        throw new Error(res.message ?? 'Failed to load submission');
      }
      setDetail(normalizeSubmissionDetail(res.data.submission));
    } catch (error) {
      showToast(
        getApiErrorMessage(error, 'Failed to load submission detail'),
        'error',
      );
      setDetailSubmissionId(null);
    } finally {
      setDetailLoading(false);
    }
  }

  const resultColumns: TableColumn<AssessmentResultRow>[] = [
    {
      header: 'Learner',
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-900">{r.learnerName}</p>
          <p className="truncate text-xs text-gray-500">{r.learnerEmail}</p>
        </div>
      ),
    },
    { header: 'Attempt', render: (r) => r.attemptNumber },
    {
      header: 'Score',
      render: (r) => `${r.score}/${r.totalQuestions} (${r.percentage}%)`,
    },
    {
      header: 'Time taken',
      render: (r) =>
        r.timeTakenSeconds !== null
          ? formatDuration(r.timeTakenSeconds)
          : '—',
    },
    {
      header: 'Submitted',
      render: (r) => formatDateTime(r.submittedAt),
    },
    {
      header: 'Status',
      render: (r) =>
        r.timedOut ? <Badge variant="warning">Timed out</Badge> : null,
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-gray-600">Assessment not found.</p>
        <Button variant="secondary" onClick={() => router.push('/admin/assessments')}>
          Back to list
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/assessments')}
            className="mt-1 rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100"
            aria-label="Back"
          >
            <FiArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="lms-page-heading">{assessment.title}</h1>
            <nav className="lms-breadcrumb">
              <Link href="/admin/dashboard" className="hover:text-indigo-600">
                Admin
              </Link>
              <span className="mx-1.5">/</span>
              <Link href="/admin/assessments" className="hover:text-indigo-600">
                Assessments
              </Link>
              <span className="mx-1.5">/</span>
              <span className="text-slate-700">Edit</span>
            </nav>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={togglingActive}
            onClick={toggleActive}
          >
            <FiPower className="h-4 w-4" />
            {assessment.isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={releasing}
            onClick={toggleResultsRelease}
          >
            {assessment.resultsReleased ? (
              <FiEyeOff className="h-4 w-4" />
            ) : (
              <FiEye className="h-4 w-4" />
            )}
            {assessment.resultsReleased ? 'Hide results' : 'Release results'}
          </Button>
          {canDelete ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setPendingDelete(true)}
            >
              <FiTrash2 className="h-4 w-4" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      <TabGroup
        tabs={[
          { id: 'details', label: 'Details' },
          { id: 'results', label: 'Results' },
        ]}
        activeId={tab}
        onChange={(id) => setTab(id as Tab)}
      />

      {tab === 'details' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2 text-sm text-slate-600">
            <Badge variant={assessment.isActive ? 'success' : 'warning'}>
              {assessment.isActive ? 'Active' : 'Inactive'}
            </Badge>
            <Badge variant={assessment.resultsReleased ? 'success' : 'warning'}>
              {assessment.resultsReleased ? 'Results released' : 'Results hidden'}
            </Badge>
            <Badge variant={assessment.allowRetake ? 'info' : 'default'}>
              {assessment.allowRetake ? 'Retake enabled' : 'One attempt'}
            </Badge>
            <span>{assessment.questionCount} questions</span>
            <span>{assessment.timeLimitMinutes} min limit</span>
            <span>Created {formatDate(assessment.createdAt)}</span>
          </div>

          <Card className="max-w-3xl">
            <AssessmentForm
              key={assessment.id}
              initial={assessment}
              submitting={submitting}
              questionsLocked={assessment.submissionCount > 0}
              onSubmit={handleSubmit}
              onValidationError={(message) => showToast(message, 'error')}
              submitLabel="Update assessment"
            />
          </Card>

          {assessment.assignedLearners.length > 0 ? (
            <Card>
              <h2 className="mb-4 text-base font-semibold text-slate-900">
                Assigned learners
              </h2>
              <div className="space-y-3">
                {assessment.assignedLearners.map((learner) => {
                  const hasActive = Boolean(learner.activeAttemptNumber);
                  const canGrant =
                    learner.attemptCount > 0 && !hasActive;

                  return (
                    <article
                      key={learner.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-[#f4f7fe]/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">
                          {learner.name}
                        </p>
                        <p className="text-xs text-slate-500">{learner.email}</p>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
                          <span>{learner.attemptCount} attempts</span>
                          {learner.latestScore !== null ? (
                            <span>
                              Latest: {learner.latestScore}/
                              {learner.latestTotalQuestions}
                            </span>
                          ) : (
                            <span>No score yet</span>
                          )}
                          {hasActive ? (
                            <Badge variant="warning">Active attempt</Badge>
                          ) : null}
                          {learner.reattemptsAllowed > 0 ? (
                            <Badge variant="info">
                              {learner.reattemptsAllowed} reattempt ready
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!canGrant}
                        loading={grantLoading === learner.id}
                        onClick={() => grantReattempt(learner.id)}
                      >
                        <FiRotateCcw className="h-4 w-4" />
                        Grant reattempt
                      </Button>
                    </article>
                  );
                })}
              </div>
            </Card>
          ) : null}
        </div>
      ) : (
        <Table
          columns={resultColumns}
          data={results}
          loading={loadingResults}
          emptyMessage="No submissions yet"
          rowKey={(r) => r.submissionId}
          onRowClick={(r) => openSubmissionDetail(r.submissionId)}
        />
      )}

      <SubmissionDetailDrawer
        detail={detail}
        loading={detailLoading}
        onClose={() => {
          setDetailSubmissionId(null);
          setDetail(null);
        }}
        title={
          detailSubmissionId
            ? 'Submission detail'
            : 'Submission detail'
        }
      />

      <ConfirmDialog
        isOpen={pendingDelete}
        onClose={() => setPendingDelete(false)}
        onConfirm={confirmDelete}
        title="Delete Assessment"
        message={`Delete "${assessment.title}"? This cannot be undone.`}
        loading={deleting}
      />
    </div>
  );
}
