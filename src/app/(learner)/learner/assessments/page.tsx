'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FiAward,
  FiCheckCircle,
  FiClock,
  FiList,
  FiRotateCcw,
} from 'react-icons/fi';

import { apiGet, apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import {
  normalizeLearnerAssessmentListItem,
  normalizeLearnerReleasedResult,
  normalizeSubmissionDetail,
} from '@/lib/assessments/normalize';
import { SubmissionDetailDrawer } from '@/components/assessments/SubmissionDetailDrawer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { TabGroup } from '@/components/ui/TabGroup';
import { Table, type TableColumn } from '@/components/ui/Table';
import type {
  AssessmentSubmissionDetail,
  LearnerAssessmentListItem,
} from '@/types';
import type { LearnerReleasedResult } from '@/lib/assessments/normalize';

type Tab = 'assessments' | 'results';

export default function LearnerAssessmentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const initialTab =
    searchParams.get('tab') === 'results' ? 'results' : 'assessments';

  const [tab, setTab] = useState<Tab>(initialTab);
  const [assessments, setAssessments] = useState<LearnerAssessmentListItem[]>(
    [],
  );
  const [results, setResults] = useState<LearnerReleasedResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<AssessmentSubmissionDetail | null>(
    null,
  );
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [assessmentsRes, resultsRes] = await Promise.all([
        apiGet<{ assessments: Record<string, unknown>[] }>(
          '/assessments/mine',
        ),
        apiGet<{ results: Record<string, unknown>[] }>(
          '/assessments/mine/results',
        ),
      ]);
      setAssessments(
        (assessmentsRes.data?.assessments ?? []).map(
          normalizeLearnerAssessmentListItem,
        ),
      );
      setResults(
        (resultsRes.data?.results ?? []).map(normalizeLearnerReleasedResult),
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load assessments'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const nextTab =
      searchParams.get('tab') === 'results' ? 'results' : 'assessments';
    setTab(nextTab);
  }, [searchParams]);

  async function startRetake(id: string) {
    try {
      await apiPost(`/assessments/${id}/retake`);
      showToast('Retake started', 'success');
      router.push(`/learner/assessments/${id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to start retake'), 'error');
    }
  }

  async function openResultDetail(assessmentId: string, submissionId: string) {
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await apiGet<{ submission: Record<string, unknown> }>(
        `/assessments/${assessmentId}/results/${submissionId}`,
      );
      if (!res.success || !res.data?.submission) {
        throw new Error(res.message ?? 'Failed to load result');
      }
      setDetail(normalizeSubmissionDetail(res.data.submission));
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load result detail'), 'error');
    } finally {
      setDetailLoading(false);
    }
  }

  const resultColumns: TableColumn<LearnerReleasedResult>[] = useMemo(
    () => [
      {
        header: 'Assessment',
        render: (r) => (
          <span className="font-medium text-gray-900">{r.assessmentTitle}</span>
        ),
      },
      { header: 'Attempt', render: (r) => r.attemptNumber },
      {
        header: 'Score',
        render: (r) => `${r.score}/${r.totalQuestions} (${r.percentage}%)`,
      },
      {
        header: 'Submitted',
        render: (r) => formatDateTime(r.submittedAt),
      },
    ],
    [],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="lms-page-heading">Assessments</h1>
        <p className="lms-page-subtitle">
          Timed quizzes assigned to you by your instructors.
        </p>
      </div>

      <TabGroup
        tabs={[
          {
            id: 'assessments',
            label: 'Assessments',
            icon: <FiList className="h-4 w-4" />,
          },
          {
            id: 'results',
            label: 'Results',
            icon: <FiAward className="h-4 w-4" />,
          },
        ]}
        activeId={tab}
        onChange={(id) => {
          router.push(
            id === 'results'
              ? '/learner/assessments?tab=results'
              : '/learner/assessments',
          );
        }}
      />

      {tab === 'assessments' ? (
        <Card padding="none" className="overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner />
            </div>
          ) : assessments.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-gray-500">
              No assessments assigned yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {assessments.map((assessment) => {
                const canRetake =
                  assessment.status === 'completed' &&
                  (assessment.allowRetake || assessment.reattemptsAllowed > 0);
                const inProgress =
                  assessment.status === 'pending' &&
                  (Boolean(assessment.activeAttemptNumber) ||
                    !assessment.submittedAt);

                return (
                  <article
                    key={assessment.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-6 py-5"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium text-slate-900">
                        {assessment.title}
                      </h3>
                      {assessment.description ? (
                        <p className="mt-0.5 text-sm text-slate-600">
                          {assessment.description}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{assessment.totalQuestions} questions</span>
                        <span className="inline-flex items-center gap-1">
                          <FiClock className="h-3.5 w-3.5" />
                          {assessment.timeLimitMinutes} min
                        </span>
                        <Badge
                          variant={
                            assessment.status === 'completed'
                              ? 'success'
                              : 'warning'
                          }
                        >
                          {assessment.status === 'completed'
                            ? 'Completed'
                            : 'Pending'}
                        </Badge>
                        {assessment.status === 'completed' ? (
                          assessment.resultsReleased ? (
                            <span>
                              Score: {assessment.score ?? 0}/
                              {assessment.submittedTotalQuestions ?? 0}
                            </span>
                          ) : (
                            <Badge variant="warning">Result pending</Badge>
                          )
                        ) : null}
                        <span>{assessment.attemptCount} attempts</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {assessment.status === 'completed' ? (
                        <>
                          {assessment.resultsReleased ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                const match = results.find(
                                  (r) =>
                                    r.assessmentId === assessment.id &&
                                    r.attemptNumber ===
                                      assessment.latestAttemptNumber,
                                );
                                if (match) {
                                  void openResultDetail(
                                    assessment.id,
                                    match.id,
                                  );
                                } else {
                                  router.push(
                                    '/learner/assessments?tab=results',
                                  );
                                }
                              }}
                            >
                              <FiCheckCircle className="h-4 w-4" />
                              View result
                            </Button>
                          ) : (
                            <Button variant="secondary" size="sm" disabled>
                              Result pending
                            </Button>
                          )}
                          {canRetake ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => startRetake(assessment.id)}
                            >
                              <FiRotateCcw className="h-4 w-4" />
                              Retake
                            </Button>
                          ) : null}
                        </>
                      ) : (
                        <Link href={`/learner/assessments/${assessment.id}`}>
                          <Button variant="primary" size="sm">
                            <FiList className="h-4 w-4" />
                            {inProgress ? 'Continue' : 'Start'}
                          </Button>
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Card>
      ) : null}

      {tab === 'results' ? (
        <Table
          columns={resultColumns}
          data={results}
          loading={loading}
          emptyMessage="No released results yet"
          rowKey={(r) => r.id}
          onRowClick={(r) => openResultDetail(r.assessmentId, r.id)}
        />
      ) : null}

      <SubmissionDetailDrawer
        detail={detail}
        loading={detailLoading}
        onClose={() => {
          setDetail(null);
        }}
        title={detail?.title ?? 'Result detail'}
      />
    </div>
  );
}
