'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FiEdit2,
  FiPlus,
  FiToggleLeft,
  FiToggleRight,
  FiTrash2,
} from 'react-icons/fi';

import { apiDelete, apiGet, apiPatch } from '@/lib/apiClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { PaginatedData, User, UserRole } from '@/types';

const PAGE_SIZE = 20;

const ROLE_OPTIONS = [
  { label: 'All Roles', value: '' },
  { label: 'Admin', value: 'admin' },
  { label: 'Support', value: 'support' },
  { label: 'Learner', value: 'learner' },
];

function roleVariant(role: UserRole) {
  if (role === 'admin') return 'indigo';
  if (role === 'support') return 'info';
  return 'default';
}

export default function UsersPage() {
  const router = useRouter();
  const { canDelete } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search input → committed search.
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function handleSearchChange(value: string) {
    setSearchInput(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 400);
  }

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (roleFilter) params.set('role', roleFilter);
    if (search) params.set('search', search);
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));
    return params.toString();
  }, [roleFilter, search, page]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    apiGet<PaginatedData<User>>(`/users?${queryString}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setUsers(res.data?.users ?? []);
        setTotal(res.data?.total ?? 0);
      })
      .catch(() => {
        if (!controller.signal.aborted) showToast('Failed to load users', 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [queryString, showToast]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function refresh() {
    try {
      const res = await apiGet<PaginatedData<User>>(`/users?${queryString}`);
      setUsers(res.data?.users ?? []);
      setTotal(res.data?.total ?? 0);
    } catch {
      /* swallow — user already saw a previous error toast */
    }
  }

  async function toggleStatus(user: User) {
    try {
      await apiPatch(`/users/${user.id}/toggle-status`);
      showToast(
        `${user.name} is now ${user.isActive ? 'inactive' : 'active'}`,
        'success',
      );
      await refresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to toggle status'), 'error');
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await apiDelete(`/users/${pendingDelete.id}`);
      showToast('User deleted', 'success');
      setPendingDelete(null);
      await refresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete user'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const columns: TableColumn<User>[] = [
    {
      header: 'Name',
      render: (u) => (
        <span className="font-medium text-gray-900">{u.name}</span>
      ),
    },
    { header: 'Email', accessor: 'email' },
    {
      header: 'Role',
      render: (u) => (
        <Badge variant={roleVariant(u.role)}>{u.role}</Badge>
      ),
    },
    {
      header: 'Status',
      render: (u) => (
        <Badge variant={u.isActive ? 'success' : 'danger'}>
          {u.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Created',
      render: (u) => formatDate(u.createdAt),
    },
    {
      header: 'Actions',
      className: 'text-right',
      stopRowClick: true,
      render: (u) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => router.push(`/admin/users/${u.id}`)}
            className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Edit user"
          >
            <FiEdit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleStatus(u)}
            className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Toggle status"
          >
            {u.isActive ? (
              <FiToggleRight className="h-4 w-4 text-green-600" />
            ) : (
              <FiToggleLeft className="h-4 w-4" />
            )}
          </button>
          {canDelete ? (
            <button
              type="button"
              onClick={() => setPendingDelete(u)}
              className="rounded-md p-1.5 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
              aria-label="Delete user"
            >
              <FiTrash2 className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Users</h1>
          <nav className="mt-1 text-sm text-gray-500">
            <Link href="/admin/dashboard" className="hover:text-indigo-600">
              Admin
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-gray-700">Users</span>
          </nav>
        </div>
        <Button
          variant="primary"
          onClick={() => router.push('/admin/users/new')}
        >
          <FiPlus className="h-4 w-4" />
          Create User
        </Button>
      </div>

      <div className="flex items-end gap-3 overflow-x-auto">
        <div className="min-w-[200px] flex-1">
          <Input
            label="Search by name or email"
            placeholder="Search by any field..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="w-36 shrink-0">
          <Select
            label="Role"
            options={ROLE_OPTIONS}
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <Table
        columns={columns}
        data={users}
        loading={loading}
        emptyMessage="No users found"
        onRowClick={(u) => router.push(`/admin/users/${u.id}`)}
      />

      <Pagination
        currentPage={page}
        totalItems={total}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete User"
        message={`Are you sure you want to delete ${pendingDelete?.name ?? ''}? This cannot be undone.`}
        loading={deleting}
      />
    </div>
  );
}
