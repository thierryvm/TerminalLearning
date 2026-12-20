/**
 * The teacher's evaluation of a student in a class (Espace enseignement,
 * phase 3, brique 3 bis, migration 043): a level on a competency scale and an
 * optional comment. Pure helpers, covered by src/test/classEvaluations.test.ts.
 */
export const EVALUATION_LEVELS = ['acquired', 'in_progress', 'not_acquired'] as const;
export type EvaluationLevel = (typeof EVALUATION_LEVELS)[number];

export const EVALUATION_COMMENT_MAX = 500;

export interface ClassEvaluation {
  student_id: string;
  level: EvaluationLevel;
  comment: string | null;
  updated_at: string;
}

export function isEvaluationLevel(value: unknown): value is EvaluationLevel {
  return typeof value === 'string' && (EVALUATION_LEVELS as readonly string[]).includes(value);
}

// Same characters as the CHECK of migration 043 (control and text-direction).
const FORBIDDEN = /[\u0001-\u0009\u000B-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * The comment as the database accepts it: control and text-direction
 * characters removed, trimmed, cut to 500 characters; empty becomes null.
 */
export function normaliseEvaluationComment(raw: string): string | null {
  // Cut by characters, not UTF-16 units: an emoji is never split in half.
  const text = Array.from(raw.replace(FORBIDDEN, '').trim()).slice(0, EVALUATION_COMMENT_MAX).join('').trim();
  return text === '' ? null : text;
}

/** Badge colour of each level, the same for the teacher and the student. */
export const EVALUATION_BADGE: Record<EvaluationLevel, 'pill-emerald' | 'pill-amber' | 'pill-muted'> = {
  acquired: 'pill-emerald',
  in_progress: 'pill-amber',
  not_acquired: 'pill-muted',
};
