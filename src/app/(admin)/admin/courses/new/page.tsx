'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FiArrowLeft } from 'react-icons/fi';

import { apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/errors';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { CourseThumbnailField } from '@/components/courses/CourseThumbnailField';
import type { Course, CourseType } from '@/types';

const TYPE_OPTIONS = [
  { label: 'Recorded — pre-recorded videos with quizzes', value: 'recorded' },
  { label: 'Ongoing — live or frequent uploads', value: 'ongoing' },
];

export default function NewCoursePage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [type, setType] = useState<CourseType | ''>('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    if (!type) {
      setErrors({ type: 'Choose a course type' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost<Course>('/courses', {
        title: title.trim(),
        type,
        description: description.trim() || undefined,
        thumbnailUrl: thumbnailUrl.trim() || undefined,
      });
      if (!res.success || !res.data) {
        showToast(res.message ?? 'Failed to create course', 'error');
        return;
      }
      showToast('Course created', 'success');
      router.push(`/admin/courses/${res.data.id}/builder`);
    } catch (err) {
      const fieldErrs = getApiFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
      } else {
        showToast(getApiErrorMessage(err, 'Failed to create course'), 'error');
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
          onClick={() => router.push('/admin/courses')}
          className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100"
          aria-label="Back"
        >
          <FiArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-2xl font-semibold text-gray-900">Create Course</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-xl space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
      >
        <Input
          label="Course Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          error={errors.title}
          disabled={submitting}
        />
        <Select
          label="Course Type"
          options={TYPE_OPTIONS}
          value={type}
          onChange={(e) => setType(e.target.value as CourseType)}
          placeholder="Choose a type"
          required
          error={errors.type}
          disabled={submitting}
        />
        <div>
          <label
            htmlFor="description"
            className="mb-1.5 block text-sm font-medium text-gray-700"
          >
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-gray-50"
            placeholder="Optional — describe what learners will gain..."
          />
        </div>
        <CourseThumbnailField
          thumbnailUrl={thumbnailUrl}
          onThumbnailUrlChange={setThumbnailUrl}
          disabled={submitting}
        />

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push('/admin/courses')}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Create Course
          </Button>
        </div>
      </form>
    </div>
  );
}
