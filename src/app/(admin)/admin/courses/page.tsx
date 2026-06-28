'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiPlus, FiSearch } from 'react-icons/fi';

import { apiGet } from '@/lib/apiClient';
import { useToast } from '@/hooks/useToast';
import { formatDateTime, truncate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { Course, PaginatedData } from '@/types';

const PAGE_SIZE = 20;

const TYPE_OPTIONS = [
  { label: 'All types', value: '' },
  { label: 'Recorded', value: 'recorded' },
  { label: 'Ongoing', value: 'ongoing' },
];

const PUBLISH_OPTIONS = [
  { label: 'All statuses', value: '' },
  { label: 'Published', value: 'true' },
  { label: 'Draft', value: 'false' },
];

export default function CoursesPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');
  const [publishedFilter, setPublishedFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);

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
    if (typeFilter) params.set('type', typeFilter);
    if (publishedFilter) params.set('isPublished', publishedFilter);
    if (search) params.set('search', search);
    params.set('page', String(page));
    params.set('limit', String(PAGE_SIZE));
    return params.toString();
  }, [typeFilter, publishedFilter, search, page]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    apiGet<PaginatedData<Course>>(`/courses?${queryString}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setCourses(res.data?.courses ?? []);
        setTotal(res.data?.total ?? 0);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          showToast('Failed to load courses', 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [queryString, showToast]);

  const columns: TableColumn<Course>[] = [
    {
      header: 'Title',
      render: (c) => (
        <span className="font-medium text-indigo-600">{c.title}</span>
      ),
    },
    {
      header: 'Description',
      render: (c) => (
        <span className="text-gray-600">
          {c.description ? truncate(c.description, 60) : '—'}
        </span>
      ),
    },
    {
      header: 'No. of modules',
      className: 'whitespace-nowrap',
      render: (c) =>
        c.type === 'recorded' ? (c.moduleCount ?? 0) : '—',
    },
    {
      header: 'Enrolled users',
      className: 'whitespace-nowrap',
      render: (c) => c.enrollmentCount ?? 0,
    },
    {
      header: 'Last updated',
      className: 'whitespace-nowrap',
      render: (c) =>
        c.updatedAt ? formatDateTime(c.updatedAt) : formatDateTime(c.createdAt),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Courses</h1>
        <nav className="mt-1 text-sm text-gray-500">
          <Link href="/admin/dashboard" className="hover:text-indigo-600">
            Admin
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-gray-700">Courses</span>
        </nav>
      </div>

      <div className="flex items-end gap-3 overflow-x-auto">
        <div className="min-w-[200px] flex-1">
          <Input
            label="Search by course title or description"
            placeholder="Search by any field..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            leftIcon={<FiSearch />}
          />
        </div>
        <div className="w-36 shrink-0">
          <Select
            label="Type"
            options={TYPE_OPTIONS}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-36 shrink-0">
          <Select
            label="Status"
            options={PUBLISH_OPTIONS}
            value={publishedFilter}
            onChange={(e) => {
              setPublishedFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button
          variant="primary"
          onClick={() => router.push('/admin/courses/new')}
          className="mb-0.5 shrink-0 whitespace-nowrap"
        >
          <FiPlus className="h-4 w-4" />
          New course
        </Button>
      </div>

      <Table
        columns={columns}
        data={courses}
        loading={loading}
        emptyMessage="No courses found"
        onRowClick={(c) => router.push(`/admin/courses/${c.id}/details`)}
      />

      <Pagination
        currentPage={page}
        totalItems={total}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
