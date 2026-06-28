'use client';

import {
  FiArrowDown,
  FiArrowUp,
  FiCheckCircle,
  FiEdit2,
  FiSlash,
} from 'react-icons/fi';
import { Badge } from '@/components/ui/Badge';
import type { Lesson } from '@/types';

export interface LessonItemProps {
  lesson: Lesson;
  isSelected: boolean;
  isFirst: boolean;
  isLast: boolean;
  showAssignmentBadge: boolean;
  assignmentCount: number;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function LessonItem({
  lesson,
  isSelected,
  isFirst,
  isLast,
  showAssignmentBadge,
  assignmentCount,
  onSelect,
  onMoveUp,
  onMoveDown,
}: LessonItemProps) {
  return (
    <div
      className={[
        'group flex items-center gap-2 rounded-md py-1.5 pl-2 pr-1 transition',
        isSelected
          ? 'bg-indigo-50 text-indigo-700'
          : 'text-gray-700 hover:bg-gray-50',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex flex-1 items-center gap-2 text-left text-sm"
      >
        <FiEdit2
          className={`h-3 w-3 flex-shrink-0 ${isSelected ? 'text-indigo-600' : 'text-gray-400'}`}
        />
        <span className="truncate">{lesson.title || 'Untitled lesson'}</span>
        {lesson.isPublished ? (
          <FiCheckCircle className="h-3 w-3 flex-shrink-0 text-green-500" />
        ) : (
          <FiSlash className="h-3 w-3 flex-shrink-0 text-gray-300" />
        )}
        {showAssignmentBadge && assignmentCount > 0 ? (
          <Badge variant="indigo" className="ml-auto">
            {assignmentCount}
          </Badge>
        ) : null}
      </button>
      <div className="flex flex-shrink-0 flex-col opacity-0 transition group-hover:opacity-100">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={isFirst}
          className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Move lesson up"
        >
          <FiArrowUp className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={isLast}
          className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Move lesson down"
        >
          <FiArrowDown className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

export default LessonItem;
