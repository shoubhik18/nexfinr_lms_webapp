'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FiArrowLeft } from 'react-icons/fi';

import { LearnerAssessmentTakePanel } from '@/components/assessments/LearnerAssessmentTakePanel';

export default function LearnerAssessmentTakePage() {
  const params = useParams<{ id: string }>();

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
      <div className="flex items-start gap-3">
        <Link
          href="/learner/assessments"
          className="mt-1 rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100"
          aria-label="Back to assessments"
        >
          <FiArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Take assessment</h1>
          <p className="mt-1 text-sm text-gray-600">
            Complete your assigned quiz before time runs out.
          </p>
        </div>
      </div>

      <LearnerAssessmentTakePanel assessmentId={params.id} />
    </div>
  );
}
