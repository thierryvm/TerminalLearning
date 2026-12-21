import type { Database } from '../types/database';

export type RemoteLesson = Database['public']['Tables']['progress']['Row'];

/** Minimal shape used by merge/delta — only the columns we actually fetch. */
export type RemoteLessonPartial = Pick<RemoteLesson, 'lesson_id' | 'completed'> &
  Partial<Pick<RemoteLesson, 'archived_at'>>;

type LessonFlags = Record<string, boolean>;

export interface ProgressState {
  /** Lessons done in the current run: what the learner sees as done. */
  completedLessons: LessonFlags;
  /**
   * Lessons done before « Recommencer à zéro » and not done again since. They
   * show as to do, and still open every module they had opened.
   */
  archivedLessons?: LessonFlags;
  /** Done here, not yet confirmed by the account: wins over a restart made elsewhere. */
  pendingLessons?: LessonFlags;
  /** The restart has not reached the account yet. */
  restartPending?: boolean;
}

/** Everything done at least once: the current run and what a restart archived. */
export function earnedLessons(state: ProgressState): LessonFlags {
  return { ...state.archivedLessons, ...state.completedLessons };
}

/** The state after « Recommencer à zéro »: nothing done, nothing locked again. */
export function restartState(state: ProgressState, signedIn: boolean): ProgressState {
  return {
    completedLessons: {},
    archivedLessons: earnedLessons(state),
    ...(signedIn && { restartPending: true }),
  };
}

/** The state once `key` is done in the current run. */
export function completeState(state: ProgressState, key: string): ProgressState {
  const archivedLessons = { ...state.archivedLessons };
  delete archivedLessons[key];
  return {
    ...state,
    completedLessons: { ...state.completedLessons, [key]: true },
    archivedLessons,
    pendingLessons: { ...state.pendingLessons, [key]: true },
  };
}

/** Drops from `pendingLessons` the ones the account now has. */
export function settleLessons(state: ProgressState, keys: string[]): ProgressState {
  const pendingLessons = { ...state.pendingLessons };
  for (const key of keys) delete pendingLessons[key];
  return { ...state, pendingLessons };
}

/**
 * Merge the local state with the account's rows.
 * - A lesson done on either side is never lost: it is done, or archived.
 * - Archived in the account: archived here too, unless it was done again here
 *   and the account does not know yet (`pendingLessons`).
 * - A restart not sent yet (`restartPending`): the account's rows are all from
 *   before it, so none of them marks a lesson as done.
 */
export function mergeProgress(state: ProgressState, remote: RemoteLessonPartial[]): ProgressState {
  const completedLessons: LessonFlags = {};
  const archivedLessons: LessonFlags = {};
  const rows = new Map(remote.filter((r) => r.completed).map((r) => [r.lesson_id, r]));

  for (const key of Object.keys(earnedLessons(state))) {
    const row = rows.get(key);
    const doneHere = state.completedLessons[key] === true;
    const done = !row || state.restartPending || state.pendingLessons?.[key] ? doneHere : !row.archived_at;
    (done ? completedLessons : archivedLessons)[key] = true;
  }
  for (const [key, row] of rows) {
    if (completedLessons[key] || archivedLessons[key]) continue;
    (row.archived_at || state.restartPending ? archivedLessons : completedLessons)[key] = true;
  }
  return { ...state, completedLessons, archivedLessons };
}

/**
 * Lesson IDs the account must be told about: done here and unknown there, or
 * done again here since a restart. Archived lessons are not sent: on a shared
 * computer they may be a guest's, restarted, that nothing on screen reveals.
 */
export function getDelta(state: ProgressState, remote: RemoteLessonPartial[]): string[] {
  const rows = new Map(remote.filter((r) => r.completed).map((r) => [r.lesson_id, r]));
  return Object.entries(state.completedLessons)
    .filter(([key, done]) => {
      if (!done) return false;
      const row = rows.get(key);
      return !row || (!!row.archived_at && !!state.pendingLessons?.[key]);
    })
    .map(([key]) => key);
}
