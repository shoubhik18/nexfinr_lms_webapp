'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiPlus } from 'react-icons/fi';

import { apiGet } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/lib/format';
import {
  normalizeAssessmentListItem,
} from '@/lib/assessments/normalize';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { AssessmentListItem } from '@/types';

export default function AssessmentsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [assessments, setAssessments] = useState<AssessmentListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    apiGet<{ assessments: Record<string, unknown>[] }>('/assessments', {
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        const rows = res.data?.assessments ?? [];
        setAssessments(rows.map(normalizeAssessmentListItem));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          showToast('Failed to load assessments', 'error');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [showToast]);

  const columns: TableColumn<AssessmentListItem>[] = [
    {
      header: 'Title',
      render: (a) => (
        <span className="font-medium text-slate-900">{a.title}</span>
      ),
    },
    {
      header: 'Questions',
      render: (a) => a.questionCount,
    },
    {
      header: 'Time limit',
      render: (a) => `${a.timeLimitMinutes} min`,
    },
    {
      header: 'Assigned',
      render: (a) => a.assignedLearnerCount,
    },
    {
      header: 'Status',
      render: (a) => (
        <Badge variant={a.isActive ? 'success' : 'warning'}>
          {a.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Results',
      render: (a) => (
        <Badge variant={a.resultsReleased ? 'success' : 'warning'}>
          {a.resultsReleased ? 'Released' : 'Hidden'}
        </Badge>
      ),
    },
    {
      header: 'Retake',
      render: (a) => (
        <Badge variant={a.allowRetake ? 'info' : 'default'}>
          {a.allowRetake ? 'Enabled' : 'One attempt'}
        </Badge>
      ),
    },
    {
      header: 'Created',
      render: (a) => formatDate(a.createdAt),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="lms-page-heading">Assessments</h1>
          <nav className="lms-breadcrumb">
            <Link href="/admin/dashboard" className="hover:text-indigo-600">
              Admin
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-slate-700">Assessments</span>
          </nav>
        </div>
        <Button
          variant="primary"
          onClick={() => router.push('/admin/assessments/new')}
        >
          <FiPlus className="h-4 w-4" />
          Create Assessment
        </Button>
      </div>

      <Table
        columns={columns}
        data={assessments}
        loading={loading}
        emptyMessage="No assessments yet"
        onRowClick={(a) => router.push(`/admin/assessments/${a.id}`)}
      />
    </div>
  );
}
