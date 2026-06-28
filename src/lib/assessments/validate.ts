import type { AssessmentFormPayload } from '@/types';

export function validateAssessmentPayload(
  payload: AssessmentFormPayload,
): string | null {
  if (!payload.title.trim()) return 'Title is required';
  if (payload.timeLimitMinutes < 1) {
    return 'Time limit must be at least 1 minute';
  }
  if (payload.questions.length === 0) return 'Add at least one question';

  for (const [i, q] of payload.questions.entries()) {
    if (!q.text.trim()) return `Question ${i + 1} needs text`;

    const options = q.options.map((o) => o.trim()).filter(Boolean);
    if (options.length < 4 || options.length > 5) {
      return `Question ${i + 1} must have 4 or 5 options`;
    }

    if (
      q.correctOptionIndex < 0 ||
      q.correctOptionIndex >= options.length ||
      !options[q.correctOptionIndex]
    ) {
      return `Question ${i + 1} needs a valid correct answer`;
    }
  }

  return null;
}

export function buildAssessmentApiBody(payload: AssessmentFormPayload) {
  return {
    title: payload.title.trim(),
    description: payload.description?.trim() || undefined,
    timeLimitMinutes: payload.timeLimitMinutes,
    allowRetake: payload.allowRetake,
    learnerIds: payload.learnerIds,
    questions: payload.questions.map((q) => {
      const options = q.options.map((o) => o.trim()).filter(Boolean);
      const correctText = q.options[q.correctOptionIndex]?.trim() ?? '';
      const correctOptionIndex = options.findIndex((o) => o === correctText);
      return {
        text: q.text.trim(),
        options,
        correctOptionIndex: correctOptionIndex >= 0 ? correctOptionIndex : 0,
      };
    }),
  };
}
