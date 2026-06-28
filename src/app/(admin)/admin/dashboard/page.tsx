'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FiBook,
  FiShield,
  FiUserPlus,
  FiUsers,
} from 'react-icons/fi';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { apiGet } from '@/lib/apiClient';
import { useAuth } from '@/hooks/useAuth';
import { formatDate, truncate } from '@/lib/format';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { Course, Enrollment, PaginatedData, User } from '@/types';

interface DashboardStats {
  learnersTotal: number;
  supportTotal: number;
  coursesTotal: number;
  enrollmentsTotal: number;
  recentEnrollments: Enrollment[];
  courses: Course[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const cfg = { signal: controller.signal };

    Promise.all([
      apiGet<PaginatedData<User>>('/users?role=learner&limit=1', cfg),
      apiGet<PaginatedData<User>>('/users?role=support&limit=1', cfg),
      apiGet<PaginatedData<Course>>('/courses?limit=1', cfg),
      apiGet<PaginatedData<Enrollment>>('/enrollments?limit=1', cfg),
      apiGet<PaginatedData<Enrollment>>('/enrollments?limit=10', cfg),
      apiGet<PaginatedData<Course>>('/courses?limit=100', cfg),
    ])
      .then(
        ([
          learnersRes,
          supportRes,
          coursesCountRes,
          enrollmentsCountRes,
          recentRes,
          allCoursesRes,
        ]) => {
          if (controller.signal.aborted) return;
          setStats({
            learnersTotal: learnersRes.data?.total ?? 0,
            supportTotal: supportRes.data?.total ?? 0,
            coursesTotal: coursesCountRes.data?.total ?? 0,
            enrollmentsTotal: enrollmentsCountRes.data?.total ?? 0,
            recentEnrollments: recentRes.data?.enrollments ?? [],
            courses: allCoursesRes.data?.courses ?? [],
          });
        },
      )
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Failed to load dashboard data');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
        {error ?? 'Something went wrong.'}
      </div>
    );
  }

  // Top 8 courses by lessonCount as a stand-in for popularity (we don't have
  // a server-side enrollment count per course yet — would be a future addition).
  const chartData = stats.courses
    .slice()
    .sort((a, b) => (b.lessonCount ?? 0) - (a.lessonCount ?? 0))
    .slice(0, 8)
    .map((c) => ({
      name: truncate(c.title, 15),
      lessons: c.lessonCount ?? 0,
    }));

  const columns: TableColumn<Enrollment>[] = [
    {
      header: 'Learner',
      render: (row) => (
        <span className="font-medium text-slate-900">
          {row.learnerName ?? '—'}
        </span>
      ),
    },
    { header: 'Course', accessor: 'courseTitle' },
    {
      header: 'Enrolled At',
      render: (row) => formatDate(row.enrolledAt),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="lms-page-heading">Dashboard</h1>
        <p className="lms-page-subtitle">
          Welcome back{user ? `, ${user.name}` : ''}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Learners"
          value={stats.learnersTotal}
          icon={<FiUsers />}
          colorClass="bg-sky-50 text-sky-600"
        />
        <StatsCard
          title="Total Courses"
          value={stats.coursesTotal}
          icon={<FiBook />}
          colorClass="bg-indigo-50 text-indigo-600"
        />
        <StatsCard
          title="Total Enrollments"
          value={stats.enrollmentsTotal}
          icon={<FiUserPlus />}
          colorClass="bg-emerald-50 text-emerald-600"
        />
        <StatsCard
          title="Support Staff"
          value={stats.supportTotal}
          icon={<FiShield />}
          colorClass="bg-violet-50 text-violet-600"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" padding="md">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Lessons per Course (top 8)
          </h2>
          {chartData.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">
              Add courses with lessons to see this chart.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                  }}
                  cursor={{ fill: 'rgba(29, 99, 237, 0.06)' }}
                />
                <Bar dataKey="lessons" fill="#1d63ed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card padding="md">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Recent Enrollments
          </h2>
          <div className="space-y-3">
            {stats.recentEnrollments.slice(0, 5).map((e) => (
              <div
                key={e.id}
                className="flex items-start justify-between border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {e.learnerName ?? '—'}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {e.courseTitle ?? '—'}
                  </p>
                </div>
                <div className="ml-3 text-right">
                  <p className="text-[10px] text-slate-400">
                    {formatDate(e.enrolledAt)}
                  </p>
                </div>
              </div>
            ))}
            {stats.recentEnrollments.length === 0 ? (
              <p className="text-xs text-slate-500">No enrollments yet.</p>
            ) : null}
          </div>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Recent Enrollments
        </h2>
        <Table
          columns={columns}
          data={stats.recentEnrollments}
          emptyMessage="No enrollments yet"
          onRowClick={(row) =>
            router.push(`/admin/courses/${row.courseId}/enrollments`)
          }
        />
      </div>
    </div>
  );
}
