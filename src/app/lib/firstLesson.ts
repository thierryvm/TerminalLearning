import { earnedLessons, type ProgressState } from './progressSync';

/** Where a newcomer starts (the first lesson of the curriculum, see firstLesson.test.ts). */
export const FIRST_LESSON_PATH = '/app/learn/navigation/orientation';

/** True once a lesson has been done on this device, even before a restart from zero. */
export function hasAnyProgress(progress: ProgressState): boolean {
  return Object.values(earnedLessons(progress)).some(Boolean);
}
