'use client';

import { CourseBuilder } from '@/components/builder/CourseBuilder';
import { useCourseContext } from '@/components/courses/CourseContext';

export default function CourseBuilderTabPage() {
  const course = useCourseContext();

  return (
    <div className="-mx-6 -mb-6 flex h-[calc(100vh-14rem)] min-h-[480px] flex-col overflow-hidden border-t border-gray-100 bg-white">
      <CourseBuilder courseId={course.id} courseType={course.type} />
    </div>
  );
}
