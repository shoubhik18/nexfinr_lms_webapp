'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FiX } from 'react-icons/fi';

import { apiDelete, apiGet, apiPost } from '@/lib/apiClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { Enrollment, PaginatedData } from '@/types';

const PAGE_SIZE = 20;

interface BulkEnrollResult {
  enrolled: Enrollment[];
  notFound: string[];
  notLearner: string[];
  alreadyEnrolled: string[];
}

function parseEmails(raw: string): string[] {
  const tokens = raw.split(/[\s,;\n]+/).map((s) => s.trim().toLowerCase());
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return [...new Set(tokens.filter((t) => emailRe.test(t)))];
}

export default function CourseEnrollmentsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const courseId = params.id;
  const { canUnenroll } = useAuth();
  const { showToast } = useToast();

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Enrollment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set('courseId', courseId);
    p.set('page', String(page));
    p.set('limit', String(PAGE_SIZE));
    return p.toString();
  }, [courseId, page]);

  async function loadEnrollments(signal?: AbortSignal) {
    const res = await apiGet<PaginatedData<Enrollment>>(
      `/enrollments?${queryString}`,
      { signal },
    );
    if (signal?.aborted) return;
    setEnrollments(res.data?.enrollments ?? []);
    setTotal(res.data?.total ?? 0);
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    loadEnrollments(controller.signal)
      .catch(() => {
        if (!controller.signal.aborted)
          showToast('Failed to load enrollments', 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [queryString, showToast]);

  async function handleBulkEnroll() {
    setBulkFeedback(null);
    const emails = parseEmails(emailInput);
    if (emails.length === 0) {
      setBulkFeedback('Enter at least one valid email address.');
      return;
    }
    setEnrolling(true);
    try {
      const res = await apiPost<BulkEnrollResult>('/enrollments/bulk', {
        courseId,
        emails,
      });
      const result = res.data;
      if (!result) {
        showToast('Unexpected response from server', 'error');
        return;
      }

      const parts: string[] = [];
      if (result.enrolled.length > 0) {
        parts.push(`${result.enrolled.length} enrolled`);
      }
      if (result.alreadyEnrolled.length > 0) {
        parts.push(`${result.alreadyEnrolled.length} already enrolled`);
      }
      if (result.notFound.length > 0) {
        parts.push(`${result.notFound.length} not found`);
      }
      if (result.notLearner.length > 0) {
        parts.push(`${result.notLearner.length} not learners`);
      }

      const summary = parts.join(' · ');
      if (result.enrolled.length > 0) {
        showToast(summary || 'Enrolled', 'success');
        setEmailInput('');
        setPage(1);
        await loadEnrollments();
      } else {
        setBulkFeedback(summary || 'No learners were enrolled.');
      }

      if (result.notFound.length > 0) {
        setBulkFeedback(
          (prev) =>
            `${prev ? `${prev}\n` : ''}Not found: ${result.notFound.join(', ')}`,
        );
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to enroll learners'), 'error');
    } finally {
      setEnrolling(false);
    }
  }

  async function confirmUnenroll() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await apiDelete(`/enrollments/${pendingDelete.id}`);
      showToast('Learner unenrolled', 'success');
      setPendingDelete(null);
      await loadEnrollments();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to unenroll'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const columns: TableColumn<Enrollment>[] = [
    {
      header: 'Name',
      render: (e) => (
        <span className="font-medium text-gray-900">
          {e.learnerName ?? e.learnerEmail ?? '—'}
        </span>
      ),
    },
    {
      header: 'Email',
      render: (e) => (
        <span className="text-gray-600">{e.learnerEmail ?? '—'}</span>
      ),
    },
    {
      header: 'Unenroll',
      className: 'w-20 text-center',
      stopRowClick: true,
      render: (e) =>
        canUnenroll ? (
          <button
            type="button"
            onClick={() => setPendingDelete(e)}
            className="inline-flex rounded-md p-1.5 text-red-500 transition hover:bg-red-50"
            aria-label={`Unenroll ${e.learnerName ?? e.learnerEmail}`}
          >
            <FiX className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <Table
        columns={columns}
        data={enrollments}
        loading={loading}
        emptyMessage="No learners enrolled yet"
        onRowClick={(e) => router.push(`/admin/users/${e.learnerId}`)}
      />

      <Pagination
        currentPage={page}
        totalItems={total}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-900">
          Enroll learners by email
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Paste one or more learner emails (comma, space, or newline separated).
          Only existing learner accounts will be enrolled.
        </p>
        <textarea
          rows={4}
          value={emailInput}
          onChange={(e) => setEmailInput(e.target.value)}
          disabled={enrolling}
          placeholder="learner1@example.com, learner2@example.com"
          className="mt-3 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-gray-50"
        />
        {bulkFeedback ? (
          <p className="mt-2 whitespace-pre-wrap text-xs text-amber-700">
            {bulkFeedback}
          </p>
        ) : null}
        <div className="mt-3 flex justify-end">
          <Button
            variant="primary"
            loading={enrolling}
            onClick={handleBulkEnroll}
          >
            Enroll
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmUnenroll}
        title="Unenroll Learner"
        message={`Remove ${pendingDelete?.learnerName ?? pendingDelete?.learnerEmail ?? 'this learner'} from this course? Their progress for this course will also be deleted.`}
        loading={deleting}
        confirmLabel="Unenroll"
      />
    </div>
  );
}
