'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { FiInfo } from 'react-icons/fi';

// Code compiler disabled — requires external Code Compiler service.
// import { CodeLabPlayground } from '@/components/codeLab/CodeLabPlayground';
import { apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { ASSIGNMENT_CODE_LANGUAGES, ASSIGNMENT_STARTER } from '@/lib/codeLab/languages';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import type { Assignment, LearnerSubmission } from '@/types';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] items-center justify-center rounded-md bg-slate-900">
      <Spinner size="md" color="#a5b4fc" />
    </div>
  ),
});

const LANGUAGE_OPTIONS = ASSIGNMENT_CODE_LANGUAGES.map((l) => ({
  label: l.name,
  value: l.id,
}));

export interface CodeSubmissionProps {
  assignment: Assignment;
  onCompleted: () => void;
  existingSubmission?: LearnerSubmission | null;
}

export function CodeSubmission({
  assignment,
  onCompleted,
  existingSubmission,
}: CodeSubmissionProps) {
  const { showToast } = useToast();
  const [language, setLanguage] = useState<string>('javascript');
  const [code, setCode] = useState<string>(ASSIGNMENT_STARTER.javascript);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<LearnerSubmission | null>(
    existingSubmission ?? null,
  );

  function changeLanguage(next: string) {
    setLanguage(next);
    if (!code.trim() || code === ASSIGNMENT_STARTER[language]) {
      setCode(ASSIGNMENT_STARTER[next] ?? '');
    }
  }

  async function handleSubmit() {
    if (!code.trim()) {
      showToast('Please write some code before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost<LearnerSubmission>(
        `/assignments/${assignment.id}/submit/code`,
        { language, code },
      );
      if (!res.success || !res.data) {
        showToast(res.message ?? 'Failed to submit', 'error');
        return;
      }
      setSubmitted(res.data);
      showToast('Code submitted', 'success');
    } catch (err) {
      showToast(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to submit',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    const data = submitted.submissionData as {
      language?: string;
      code?: string;
    };
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
          <FiInfo className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-500" />
          <div>
            <p className="text-sm font-semibold text-blue-900">
              Your code has been submitted for review.
            </p>
            <p className="text-xs text-blue-700">
              An instructor will review and provide feedback.
            </p>
          </div>
          <Badge variant="info" className="ml-auto">
            {submitted.status}
          </Badge>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
            Submitted code ({data.language ?? 'unknown'})
          </p>
          <MonacoEditor
            height="300px"
            language={data.language ?? 'plaintext'}
            value={data.code ?? ''}
            theme="vs-dark"
            options={{ readOnly: true, minimap: { enabled: false } }}
          />
        </div>
        <div className="flex justify-end">
          {submitted.status === 'passed' ? (
            <Button variant="primary" onClick={onCompleted}>
              Continue
            </Button>
          ) : submitted.status === 'failed' ? (
            <Button
              variant="secondary"
              onClick={() => setSubmitted(null)}
            >
              Revise and resubmit
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {assignment.description ? (
        <p className="text-sm text-gray-700">{assignment.description}</p>
      ) : null}

      <div className="max-w-xs">
        <Select
          label="Language"
          options={LANGUAGE_OPTIONS}
          value={language}
          onChange={(e) => changeLanguage(e.target.value)}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200">
        <MonacoEditor
          height="320px"
          language={
            ASSIGNMENT_CODE_LANGUAGES.find((l) => l.id === language)?.monaco ??
            language
          }
          value={code}
          theme="vs-dark"
          onChange={(v) => setCode(v ?? '')}
          options={{ minimap: { enabled: false }, scrollBeyondLastLine: false }}
        />
      </div>

      {/* Code compiler run panel disabled.
      <CodeLabPlayground
        compact
        hideLanguageSelect
        language={language}
        code={code}
      />
      */}

      <div className="flex justify-end">
        <Button variant="primary" onClick={handleSubmit} loading={submitting}>
          Submit Code
        </Button>
      </div>
    </div>
  );
}

export default CodeSubmission;
