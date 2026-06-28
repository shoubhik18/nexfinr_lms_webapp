'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { apiGet, apiPatch, apiPut } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { CourseThumbnailField } from '@/components/courses/CourseThumbnailField';
import type { Course, CourseType } from '@/types';

const TYPE_OPTIONS = [
  { label: 'Recorded — pre-recorded videos with quizzes', value: 'recorded' },
  { label: 'Ongoing — live or frequent uploads', value: 'ongoing' },
];

export default function CourseDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const courseId = params.id;
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<CourseType>('recorded');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiGet<Course>(`/courses/${courseId}`, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res.success && res.data) {
          setCourse(res.data);
          setTitle(res.data.title);
          setType(res.data.type);
          setDescription(res.data.description ?? '');
          setThumbnailUrl(res.data.thumbnailUrl ?? '');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          showToast('Failed to load course', 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [courseId, showToast]);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiPut<Course>(`/courses/${courseId}`, {
        title: title.trim(),
        type,
        description: description.trim() || undefined,
        thumbnailUrl: thumbnailUrl.trim() || undefined,
      });
      if (res.success && res.data) {
        setCourse(res.data);
        showToast('Course saved', 'success');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish() {
    if (!course) return;
    setToggling(true);
    try {
      const res = await apiPatch<Course>(`/courses/${courseId}/publish`);
      if (res.success && res.data) {
        setCourse(res.data);
        showToast(
          res.data.isPublished
            ? 'Course published'
            : 'Course unpublished',
          'success',
        );
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to toggle publish'), 'error');
    } finally {
      setToggling(false);
    }
  }

  const hasContent = useMemo(() => {
    if (!course) return false;
    if ((course.modules?.length ?? 0) > 0) return true;
    if ((course.lessons?.length ?? 0) > 0) return true;
    return false;
  }, [course]);

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
        Course not found or you do not have access.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="max-w-xl space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
    >
      {course.updatedAt ? (
        <p className="text-xs text-gray-500">
          Last updated {formatDateTime(course.updatedAt)}
        </p>
      ) : null}

      <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 p-3">
        <Badge variant={course.isPublished ? 'success' : 'default'}>
          {course.isPublished ? 'Published' : 'Draft'}
        </Badge>
        <Button
          type="button"
          variant={course.isPublished ? 'secondary' : 'primary'}
          size="sm"
          loading={toggling}
          onClick={togglePublish}
        >
          {course.isPublished ? 'Unpublish' : 'Publish'}
        </Button>
      </div>

      {!course.isPublished ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
          This course is a draft. You can still enroll learners from the
          Enrollments tab — publish when you want it fully live.
        </p>
      ) : null}

      <Input
        label="Course Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        disabled={saving}
      />
      <Select
        label="Course Type"
        options={TYPE_OPTIONS}
        value={type}
        onChange={(e) => setType(e.target.value as CourseType)}
        required
        disabled={saving || hasContent}
        hint={
          hasContent
            ? 'Course type cannot be changed after content has been added.'
            : undefined
        }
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
          disabled={saving}
          className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm transition outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-gray-50"
        />
      </div>
      <CourseThumbnailField
        courseId={courseId}
        thumbnailUrl={thumbnailUrl}
        onThumbnailUrlChange={setThumbnailUrl}
        disabled={saving}
      />

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push('/admin/courses')}
          disabled={saving}
        >
          Back to Courses
        </Button>
        <Button type="submit" variant="primary" loading={saving}>
          Save Changes
        </Button>
      </div>
    </form>
  );
}
