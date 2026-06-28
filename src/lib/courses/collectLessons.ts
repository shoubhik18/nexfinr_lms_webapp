import type { Course } from '@/types';

/** Flatten all lessons from a course detail payload (recorded or ongoing). */
export function collectCourseLessons(
  course: Course,
): Array<{ id: string; title: string }> {
  if (course.type === 'ongoing') {
    return (course.lessons ?? []).map((l) => ({ id: l.id, title: l.title }));
  }

  const out: Array<{ id: string; title: string }> = [];
  for (const m of course.modules ?? []) {
    for (const l of m.lessons ?? []) {
      out.push({ id: l.id, title: l.title });
    }
  }
  return out;
}
