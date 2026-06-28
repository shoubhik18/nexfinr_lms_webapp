'use client';

import { useState } from 'react';
import {
  FiArrowDown,
  FiArrowUp,
  FiChevronDown,
  FiChevronRight,
  FiPlus,
} from 'react-icons/fi';
import { Badge } from '@/components/ui/Badge';
import { LessonItem } from './LessonItem';
import type { CourseModule, CourseType, Lesson } from '@/types';

export interface ModuleItemProps {
  module: CourseModule;
  isSelected: boolean;
  isFirst: boolean;
  isLast: boolean;
  selectedLessonId: string | null;
  courseType: CourseType;
  onSelectModule: () => void;
  onSelectLesson: (lessonId: string) => void;
  onMoveModuleUp: () => void;
  onMoveModuleDown: () => void;
  onMoveLessonUp: (lesson: Lesson) => void;
  onMoveLessonDown: (lesson: Lesson) => void;
  onAddLesson: () => void;
}

export function ModuleItem({
  module,
  isSelected,
  isFirst,
  isLast,
  selectedLessonId,
  courseType,
  onSelectModule,
  onSelectLesson,
  onMoveModuleUp,
  onMoveModuleDown,
  onMoveLessonUp,
  onMoveLessonDown,
  onAddLesson,
}: ModuleItemProps) {
  const [open, setOpen] = useState(true);
  const lessons = module.lessons ?? [];

  return (
    <div className="rounded-lg border border-gray-100 bg-white shadow-sm">
      <div
        className={`flex items-center gap-1 px-2 py-2 transition ${
          isSelected ? 'bg-indigo-50' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="rounded p-1 text-gray-500 hover:bg-gray-100"
          aria-label={open ? 'Collapse module' : 'Expand module'}
        >
          {open ? (
            <FiChevronDown className="h-3.5 w-3.5" />
          ) : (
            <FiChevronRight className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onSelectModule}
          className={`flex flex-1 items-center gap-2 truncate text-left text-sm font-medium ${
            isSelected ? 'text-indigo-700' : 'text-gray-900'
          }`}
        >
          <span className="truncate">{module.title || 'Untitled module'}</span>
          <Badge variant="default">{lessons.length}</Badge>
        </button>
        <div className="flex flex-shrink-0 flex-col">
          <button
            type="button"
            onClick={onMoveModuleUp}
            disabled={isFirst}
            className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Move module up"
          >
            <FiArrowUp className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onMoveModuleDown}
            disabled={isLast}
            className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Move module down"
          >
            <FiArrowDown className="h-3 w-3" />
          </button>
        </div>
      </div>

      {open ? (
        <div className="space-y-1 border-t border-gray-100 px-2 py-2">
          {lessons.map((lesson, i) => (
            <LessonItem
              key={lesson.id}
              lesson={lesson}
              isSelected={selectedLessonId === lesson.id}
              isFirst={i === 0}
              isLast={i === lessons.length - 1}
              showAssignmentBadge={courseType === 'recorded'}
              assignmentCount={lesson.assignments?.length ?? 0}
              onSelect={() => onSelectLesson(lesson.id)}
              onMoveUp={() => onMoveLessonUp(lesson)}
              onMoveDown={() => onMoveLessonDown(lesson)}
            />
          ))}
          <button
            type="button"
            onClick={onAddLesson}
            className="flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-gray-300 py-1.5 text-xs font-medium text-gray-500 transition hover:border-indigo-400 hover:text-indigo-600"
          >
            <FiPlus className="h-3 w-3" />
            Add lesson
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default ModuleItem;
