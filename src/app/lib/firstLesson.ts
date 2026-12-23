import { earnedLessons, type ProgressState } from './progressSync';

/** Where a newcomer starts (the first lesson of the curriculum, see firstLesson.test.ts). */
export const FIRST_LESSON_PATH = '/app/learn/navigation/orientation';

/**
 * True when this device keeps a Supabase session (`sb-<project>-auth-token`). The session itself is
 * read a moment after the page shows: until then, a signed-in learner must not pass for a newcomer.
 */
export function hasStoredSession(): boolean {
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      if (/^sb-.+-auth-token$/.test(window.localStorage.key(i) ?? '')) return true;
    }
  } catch {
    // no storage (build, blocked by the browser): no session kept either
  }
  return false;
}

/** True once a lesson has been done on this device, even before a restart from zero. */
export function hasAnyProgress(progress: ProgressState): boolean {
  return Object.values(earnedLessons(progress)).some(Boolean);
}
