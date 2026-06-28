'use client';

import Image from 'next/image';
import {
  FiBook,
  FiEdit,
  FiEye,
  FiEyeOff,
  FiLayers,
  FiTrash2,
} from 'react-icons/fi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Course } from '@/types';

export interface CourseCardProps {
  course: Course;
  /** Show admin/staff actions row at the bottom. */
  showActions?: boolean;
  onEdit?: (course: Course) => void;
  onDelete?: (course: Course) => void;
  onBuilder?: (course: Course) => void;
  onTogglePublish?: (course: Course) => void;
  /** When provided, render a progress bar at the bottom of the card. */
  progress?: {
    completedLessons: number;
    totalLessons: number;
    percentComplete: number;
  };
  /** "Continue learning" / "Open" CTA for learners. */
  onOpen?: (course: Course) => void;
  className?: string;
}

export function CourseCard({
  course,
  showActions = false,
  onEdit,
  onDelete,
  onBuilder,
  onTogglePublish,
  progress,
  onOpen,
  className = '',
}: CourseCardProps) {
  return (
    <Card
      padding="none"
      hoverable
      className={`flex flex-col overflow-hidden ${className}`}
    >
      <div className="relative aspect-video w-full bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800">
        {course.thumbnailUrl ? (
          <Image
            src={course.thumbnailUrl}
            alt={course.title}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/80">
            <FiBook className="h-10 w-10" />
          </div>
        )}
        <div className="absolute right-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant={course.type === 'recorded' ? 'indigo' : 'success'}>
            {course.type === 'recorded' ? 'Recorded' : 'Ongoing'}
          </Badge>
          {showActions ? (
            <Badge variant={course.isPublished ? 'success' : 'default'}>
              {course.isPublished ? 'Published' : 'Draft'}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-semibold text-slate-900">
          {course.title}
        </h3>
        {course.description ? (
          <p className="mt-1 line-clamp-2 text-sm text-slate-600">
            {course.description}
          </p>
        ) : null}

        <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <FiLayers className="h-3.5 w-3.5" />
            {course.moduleCount ?? 0} modules
          </span>
          <span className="inline-flex items-center gap-1">
            <FiBook className="h-3.5 w-3.5" />
            {course.lessonCount ?? 0} lessons
          </span>
        </div>

        {progress ? (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {progress.completedLessons}/{progress.totalLessons} lessons
              </span>
              <span className="font-medium text-slate-700">
                {progress.percentComplete}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all"
                style={{ width: `${progress.percentComplete}%` }}
              />
            </div>
          </div>
        ) : null}

        {(showActions || onOpen) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {onOpen ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onOpen(course)}
              >
                {progress && progress.completedLessons > 0
                  ? 'Continue Learning'
                  : course.type === 'ongoing'
                    ? 'Browse Videos'
                    : 'Start Learning'}
              </Button>
            ) : null}
            {showActions && onBuilder ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onBuilder(course)}
              >
                <FiLayers className="h-3.5 w-3.5" />
                Builder
              </Button>
            ) : null}
            {showActions && onEdit ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(course)}
              >
                <FiEdit className="h-3.5 w-3.5" />
                Edit
              </Button>
            ) : null}
            {showActions && onTogglePublish ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onTogglePublish(course)}
              >
                {course.isPublished ? (
                  <FiEyeOff className="h-3.5 w-3.5" />
                ) : (
                  <FiEye className="h-3.5 w-3.5" />
                )}
                {course.isPublished ? 'Unpublish' : 'Publish'}
              </Button>
            ) : null}
            {showActions && onDelete ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(course)}
                className="!text-red-600 hover:!bg-red-50"
              >
                <FiTrash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}

export default CourseCard;
