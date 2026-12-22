/**
 * Lessons that changed module. Progress, homework, certificates and links hold
 * the old `<module-id>/<lesson-id>`: read through here, a lesson passed before
 * the move stays passed, and an old link still opens it.
 *
 * vercel.json redirects the old addresses too (guarded by movedLessons.test.ts).
 */
export const MOVED_LESSONS: Readonly<Record<string, string>> = {
  // 22 December 2026: « Personnaliser son terminal » became a module.
  'variables/raccourcis': 'personnaliser/raccourcis',
  'variables/invite': 'personnaliser/invite',
  'variables/themes': 'personnaliser/themes',
};

/** Today's key of a lesson, whatever the one it was stored under. */
export const currentLessonKey = (key: string): string =>
  Object.prototype.hasOwnProperty.call(MOVED_LESSONS, key) ? MOVED_LESSONS[key] : key;

/** The old keys of the lessons that now belong to `moduleId`. */
export const oldKeysOf = (moduleId: string): string[] =>
  Object.keys(MOVED_LESSONS).filter((old) => MOVED_LESSONS[old].startsWith(`${moduleId}/`));

/**
 * The rows of an account under today's keys. A row still under an old key only
 * counts when the lesson has none under the new one. `toMove`: lessons passed,
 * to write again under the new key.
 */
export function currentRows<T extends { lesson_id: string; completed: boolean; archived_at?: string | null }>(
  rows: readonly T[],
): { rows: T[]; toMove: string[] } {
  const here = new Set(rows.filter((r) => currentLessonKey(r.lesson_id) === r.lesson_id).map((r) => r.lesson_id));
  const kept: T[] = [];
  const toMove: string[] = [];
  for (const row of rows) {
    const key = currentLessonKey(row.lesson_id);
    if (key === row.lesson_id) { kept.push(row); continue; }
    if (here.has(key)) continue;
    kept.push({ ...row, lesson_id: key });
    if (row.completed && !row.archived_at) toMove.push(key);
  }
  return { rows: kept, toMove };
}
