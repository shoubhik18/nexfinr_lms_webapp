'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiArrowLeft } from 'react-icons/fi';

import { apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/errors';
import { buildAssessmentApiBody } from '@/lib/assessments/validate';
import { AssessmentForm } from '@/components/assessments/AssessmentForm';
import { Card } from '@/components/ui/Card';
import type { AssessmentFormPayload } from '@/types';

export default function NewAssessmentPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(payload: AssessmentFormPayload) {
    setSubmitting(true);
    try {
      const res = await apiPost<{ assessmentId: string }>(
        '/assessments',
        buildAssessmentApiBody(payload),
      );
      if (!res.success || !res.data?.assessmentId) {
        showToast(res.message ?? 'Failed to create assessment', 'error');
        return;
      }
      showToast('Assessment created', 'success');
      router.push(`/admin/assessments/${res.data.assessmentId}`);
    } catch (error) {
      const fieldErrs = getApiFieldErrors(error);
      if (Object.keys(fieldErrs).length > 0) {
        showToast(Object.values(fieldErrs)[0], 'error');
      } else {
        showToast(
          getApiErrorMessage(error, 'Failed to create assessment'),
          'error',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push('/admin/assessments')}
          className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100"
          aria-label="Back"
        >
          <FiArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="lms-page-heading">
            Create Assessment
          </h1>
          <nav className="lms-breadcrumb">
            <Link href="/admin/dashboard" className="hover:text-indigo-600">
              Admin
            </Link>
            <span className="mx-1.5">/</span>
            <Link href="/admin/assessments" className="hover:text-indigo-600">
              Assessments
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-slate-700">New</span>
          </nav>
        </div>
      </div>

        <Card className="max-w-3xl" padding="lg">
        <AssessmentForm
          submitting={submitting}
          onSubmit={handleSubmit}
          onValidationError={(message) => showToast(message, 'error')}
          onCancel={() => router.push('/admin/assessments')}
          submitLabel="Create assessment"
        />
        </Card>
    </div>
  );
}
