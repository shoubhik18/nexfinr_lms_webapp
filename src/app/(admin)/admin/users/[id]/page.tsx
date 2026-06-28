'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FiArrowLeft, FiTrash2 } from 'react-icons/fi';

import { apiDelete, apiGet, apiPost, apiPut } from '@/lib/apiClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import type { User, UserRole } from '@/types';

function roleVariant(role: UserRole) {
  if (role === 'admin') return 'indigo';
  if (role === 'support') return 'info';
  return 'default';
}

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const { canDelete } = useAuth();
  const { showToast } = useToast();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiGet<User>(`/users/${userId}`, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res.success && res.data) {
          setUser(res.data);
          setName(res.data.name);
          setEmail(res.data.email);
          setIsActive(res.data.isActive);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          showToast('Failed to load user', 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [userId, showToast]);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiPut<User>(`/users/${userId}`, {
        name: name.trim(),
        email: email.trim(),
        isActive,
      });
      if (res.success && res.data) {
        setUser(res.data);
        showToast('User updated', 'success');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }
    setResetting(true);
    try {
      await apiPost(`/users/${userId}/reset-password`, {
        newPassword,
      });
      showToast(
        'Password reset. User will be notified via email.',
        'success',
      );
      setNewPassword('');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to reset password'), 'error');
    } finally {
      setResetting(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await apiDelete(`/users/${userId}`);
      showToast('User deleted', 'success');
      router.push('/admin/users');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete user'), 'error');
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
        User not found.
      </div>
    );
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
        <h1 className="text-2xl font-semibold text-gray-900">Edit User</h1>
        <Badge variant={user.isActive ? 'success' : 'danger'}>
          {user.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-2"
        >
          <h2 className="text-sm font-semibold text-gray-900">
            Account details
          </h2>
          <Input
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={saving}
            required
          />
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={saving}
            required
          />
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600"
              disabled={saving}
            />
            Account is active
          </label>
          <div className="flex items-center justify-end pt-2">
            <Button type="submit" variant="primary" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900">
              Account info
            </h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Role</dt>
                <dd>
                  <Badge variant={roleVariant(user.role)}>{user.role}</Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-700">{formatDate(user.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">User ID</dt>
                <dd className="mt-1 break-all rounded bg-gray-50 px-2 py-1 font-mono text-[10px] text-gray-600">
                  {user.id}
                </dd>
              </div>
            </dl>
          </div>

          {canDelete ? (
            <form
              onSubmit={handleResetPassword}
              className="space-y-3 rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-semibold text-gray-900">
                Reset password
              </h3>
              <Input
                label="New password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={resetting}
                hint="Minimum 6 characters"
              />
              <Button
                type="submit"
                variant="secondary"
                loading={resetting}
                disabled={newPassword.length < 6}
                fullWidth
              >
                Reset Password
              </Button>
            </form>
          ) : null}

          {canDelete ? (
            <div className="space-y-3 rounded-xl border border-red-200 bg-red-50/40 p-5">
              <h3 className="text-sm font-semibold text-red-700">
                Danger Zone
              </h3>
              <p className="text-xs text-red-600/80">
                Deleting a user is permanent and removes their submissions,
                enrollments, and progress history.
              </p>
              <Button
                variant="danger"
                onClick={() => setShowDeleteDialog(true)}
                fullWidth
              >
                <FiTrash2 className="h-4 w-4" />
                Delete User
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Delete User"
        message={`Are you sure you want to delete ${user.name}? This cannot be undone.`}
        loading={deleting}
      />
    </div>
  );
}
