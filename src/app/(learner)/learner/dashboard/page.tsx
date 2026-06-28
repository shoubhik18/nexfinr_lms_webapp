'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  FiAward,
  FiBook,
  FiCheckCircle,
  FiClipboard,
  FiClock,
  FiPlayCircle,
} from 'react-icons/fi';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { apiGet } from '@/lib/apiClient';
import { useAuth } from '@/hooks/useAuth';
import { ChartPanel } from '@/components/learner/ChartPanel';
import { KpiCard } from '@/components/learner/KpiCard';
import { PieLegend } from '@/components/learner/PieLegend';
import { Spinner } from '@/components/ui/Spinner';
import { formatWatchDuration } from '@/lib/format';
import type { LearnerDashboardStats } from '@/types';

const CHART_COLORS = {
  indigo: '#1d63ed',
  emerald: '#10B981',
  amber: '#F59E0B',
  slate: '#94A3B8',
  violet: '#8B5CF6',
  rose: '#F43F5E',
};

const VIDEO_PIE_COLORS: Record<string, string> = {
  Watched: CHART_COLORS.emerald,
  'Not watched': CHART_COLORS.slate,
};

const ASSESSMENT_PIE_COLORS: Record<string, string> = {
  Passed: CHART_COLORS.emerald,
  Submitted: CHART_COLORS.indigo,
  'In progress': CHART_COLORS.amber,
};

function buildPieSegments(
  segments: { name: string; value: number; color: string }[],
) {
  const all = segments.map((s) => ({
    ...s,
    value: Math.max(0, s.value),
  }));
  const slices = all.filter((s) => s.value > 0);
  return { all, slices };
}

function EmptyChart({ message }: { message: string }) {
  return (
    <p className="flex h-[260px] items-center justify-center text-center text-xs text-gray-500">
      {message}
    </p>
  );
}

export default function LearnerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<LearnerDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();

    apiGet<LearnerDashboardStats>('/progress/learner/me/stats', {
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res.success && res.data) setStats(res.data);
        else setError('Failed to load dashboard');
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Failed to load dashboard');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user]);

  const lessonBarData = useMemo(() => {
    if (!stats) return [];
    const remaining = Math.max(
      stats.courses.totalLessons - stats.courses.lessonsCompleted,
      0,
    );
    return [
      { name: 'Completed', value: stats.courses.lessonsCompleted },
      { name: 'Remaining', value: remaining },
    ];
  }, [stats]);

  const videoPie = useMemo(() => {
    if (!stats) return { all: [], slices: [] };
    const remaining = Math.max(stats.videos.total - stats.videos.watched, 0);
    return buildPieSegments([
      { name: 'Watched', value: stats.videos.watched, color: VIDEO_PIE_COLORS.Watched },
      {
        name: 'Not watched',
        value: remaining,
        color: VIDEO_PIE_COLORS['Not watched'],
      },
    ]);
  }, [stats]);

  const assessmentPie = useMemo(() => {
    if (!stats) return { all: [], slices: [] };
    const submittedOnly = Math.max(
      stats.assessments.submitted - stats.assessments.passed,
      0,
    );
    return buildPieSegments([
      { name: 'Passed', value: stats.assessments.passed, color: ASSESSMENT_PIE_COLORS.Passed },
      {
        name: 'Submitted',
        value: submittedOnly,
        color: ASSESSMENT_PIE_COLORS.Submitted,
      },
      {
        name: 'In progress',
        value: stats.assessments.inProgress,
        color: ASSESSMENT_PIE_COLORS['In progress'],
      },
    ]);
  }, [stats]);

  const assessmentBarData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: 'Assigned', count: stats.assessments.assigned },
      { name: 'Submitted', count: stats.assessments.submitted },
      { name: 'Passed', count: stats.assessments.passed },
      { name: 'In progress', count: stats.assessments.inProgress },
    ];
  }, [stats]);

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
        {error ?? 'Dashboard unavailable'}
      </div>
    );
  }

  const { courses, videos, assessments } = stats;
  const hasLessonData = courses.totalLessons > 0;
  const hasVideoData = videos.total > 0;
  const hasAssessmentData = assessments.assigned > 0;

  return (
    <div className="space-y-8">
      <div>
        <p className="lms-page-subtitle">
          Your learning overview at a glance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Enrolled courses"
          value={courses.enrolled}
          subtext={`${courses.completed} completed`}
          icon={<FiBook className="h-5 w-5" />}
        />
        <KpiCard
          label="Lessons done"
          value={`${courses.lessonsCompleted}/${courses.totalLessons}`}
          subtext={`${courses.percentComplete}% complete`}
          icon={<FiCheckCircle className="h-5 w-5" />}
        />
        <KpiCard
          label="Videos watched"
          value={`${videos.watched}/${videos.total}`}
          subtext="80%+ watch threshold"
          icon={<FiPlayCircle className="h-5 w-5" />}
        />
        <KpiCard
          label="Watch time"
          value={formatWatchDuration(videos.watchTimeSeconds)}
          subtext="In-app video time"
          icon={<FiClock className="h-5 w-5" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartPanel
          title="Lesson progress"
          description="Recorded course lessons completed vs remaining"
        >
          {!hasLessonData ? (
            <EmptyChart message="Enroll in a recorded course to see lesson progress." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={lessonBarData}
                margin={{ top: 8, right: 8, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#6b7280" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#6b7280"
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 8,
                    border: '1px solid #e5e7eb',
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {lessonBarData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={
                        index === 0
                          ? CHART_COLORS.emerald
                          : CHART_COLORS.slate
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>

        <ChartPanel
          title="Video watch status"
          description="How many course videos you have fully watched"
        >
          {!hasVideoData ? (
            <EmptyChart message="No published videos in your courses yet." />
          ) : videoPie.slices.length === 0 ? (
            <EmptyChart message="Start watching to see your progress." />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={videoPie.slices}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={96}
                    paddingAngle={videoPie.slices.length > 1 ? 3 : 0}
                    dataKey="value"
                    nameKey="name"
                  >
                    {videoPie.slices.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                    <Label
                      position="center"
                      fill="#111827"
                      style={{ fontSize: 16, fontWeight: 600 }}
                    >
                      {`${videos.watched}/${videos.total}`}
                    </Label>
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => {
                      const n = Number(value) || 0;
                      return [
                        `${n} video${n === 1 ? '' : 's'}`,
                        String(name ?? ''),
                      ];
                    }}
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid #e5e7eb',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <PieLegend items={videoPie.all} />
            </>
          )}
        </ChartPanel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartPanel
          title="Assessment breakdown"
          description="Passed, submitted, and pending exams"
        >
          {!hasAssessmentData ? (
            <EmptyChart message="No assessments assigned yet." />
          ) : assessmentPie.slices.length === 0 ? (
            <EmptyChart message="Complete an assessment to see results." />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={assessmentPie.slices}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={96}
                    paddingAngle={assessmentPie.slices.length > 1 ? 3 : 0}
                    dataKey="value"
                    nameKey="name"
                  >
                    {assessmentPie.slices.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid #e5e7eb',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <PieLegend items={assessmentPie.all} />
            </>
          )}
        </ChartPanel>

        <ChartPanel
          title="Assessment activity"
          description="Counts across your assigned exams"
        >
          {!hasAssessmentData ? (
            <EmptyChart message="No assessments assigned yet." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={assessmentBarData}
                margin={{ top: 8, right: 8, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#6b7280" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#6b7280"
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 8,
                    border: '1px solid #e5e7eb',
                  }}
                />
                <Bar
                  dataKey="count"
                  fill={CHART_COLORS.indigo}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartPanel>
      </div>

      <div className="flex flex-wrap gap-4">
        <Link
          href="/learner/courses"
          className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
        >
          <FiBook className="mr-1.5 inline h-4 w-4" />
          My courses
        </Link>
        <Link
          href="/learner/assessments"
          className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
        >
          <FiClipboard className="mr-1.5 inline h-4 w-4" />
          Assessments
        </Link>
        {assessments.passed > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            <FiAward className="h-4 w-4" />
            {assessments.passed} assessment{assessments.passed === 1 ? '' : 's'}{' '}
            passed
          </span>
        ) : null}
      </div>
    </div>
  );
}
