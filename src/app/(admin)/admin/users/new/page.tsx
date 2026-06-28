'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FiArrowLeft, FiInfo } from 'react-icons/fi';

import { apiPost } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/errors';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { User, UserRole } from '@/types';

const ROLE_OPTIONS = [
  { label: 'Admin', value: 'admin' },
  { label: 'Support', value: 'support' },
  { label: 'Learner', value: 'learner' },
];

export default function NewUserPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    if (!role) {
      setFieldErrors({ role: 'Pick a role for this user' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost<User>('/users', {
        name: name.trim(),
        email: email.trim(),
        role,
      });
      if (!res.success || !res.data) {
        showToast(res.message ?? 'Failed to create user', 'error');
        return;
      }
      showToast('User created successfully', 'success');
      router.push('/admin/users');
    } catch (err) {
      const fieldErrs = getApiFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setFieldErrors(fieldErrs);
      } else {
        showToast(getApiErrorMessage(err, 'Failed to create user'), 'error');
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
          onClick={() => router.push('/admin/users')}
          className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100"
          aria-label="Back"
        >
          <FiArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-2xl font-semibold text-gray-900">Create User</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-lg space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
      >
        <Input
          label="Full Name"
          name="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
          disabled={submitting}
        />
        <Input
          label="Email Address"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          disabled={submitting}
        />
        <Select
          label="Role"
          name="role"
          required
          placeholder="Choose a role"
          options={ROLE_OPTIONS}
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          error={fieldErrors.role}
          disabled={submitting}
        />

        <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
          <FiInfo className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-500" />
          <p>
            A default password (<code className="font-mono">lms@1234</code>)
            will be set and emailed to the user automatically. They&apos;ll be
            prompted to change it on first login.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push('/admin/users')}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Create User
          </Button>
        </div>
      </form>
    </div>
  );
}
