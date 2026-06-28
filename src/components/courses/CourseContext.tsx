'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Course } from '@/types';

const CourseContext = createContext<Course | null>(null);

export function CourseProvider({
  course,
  children,
}: {
  course: Course;
  children: ReactNode;
}) {
  return (
    <CourseContext.Provider value={course}>{children}</CourseContext.Provider>
  );
}

export function useCourseContext(): Course {
  const course = useContext(CourseContext);
  if (!course) {
    throw new Error('useCourseContext must be used within CourseProvider');
  }
  return course;
}
