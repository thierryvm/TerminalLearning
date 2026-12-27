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
  /** Restarts the account does not have yet. */
  restartPending?: Restart[];
}

/** One click on a restart button. */
export interface Restart {
  /** A module id, or `EVERY_MODULE`. */
  scope: string;
  /** Time of the click, unique and growing: a later restart is never taken for this one. */
  id: number;
}

/** The scope of « Recommencer à zéro », next to module ids. */
export const EVERY_MODULE = '*';

/** Does one of these restarts put `key` (`<module-id>/<lesson-id>`) back to do? */
export function isRestarted(restarts: Restart[] | undefined, key: string): boolean {
  return !!restarts?.some(({ scope }) => scope === EVERY_MODULE || key.startsWith(`${scope}/`));
}

/** Everything done at least once: the current run and what a restart archived. */
export function earnedLessons(state: ProgressState): LessonFlags {
  return { ...state.archivedLessons, ...state.completedLessons };
}

/**
 * Does this module open the ones that ask for it? Every lesson done at least
 * once, except those added later: a learner who had finished the module could
 * not do them, and what was open must stay open (@thierry, 21 December 2026).
 */
export function isModuleEarned(
  module: { id: string; lessons: readonly { id: string; addedLater?: true }[] },
  earned: LessonFlags,
): boolean {
  return module.lessons.every((l) => l.addedLater || earned[`${module.id}/${l.id}`]);
}

/** The state after a restart: its lessons are to do again, nothing locks again. */
export function restartState(state: ProgressState, signedIn: boolean, restart: Restart): ProgressState {
  const keep = (flags: LessonFlags = {}) =>
    Object.fromEntries(Object.entries(flags).filter(([key]) => !isRestarted([restart], key)));
  const completedLessons = keep(state.completedLessons);
  const pendingLessons = keep(state.pendingLessons);
  const archivedLessons = earnedLessons(state);
  for (const key of Object.keys(completedLessons)) delete archivedLessons[key];
  return {
    ...state,
    completedLessons,
    archivedLessons,
    pendingLessons: Object.keys(pendingLessons).length > 0 ? pendingLessons : undefined,
    ...(signedIn && { restartPending: [...(state.restartPending ?? []), restart] }),
  };
}

/**
 * The account now has these restarts, and with them the earlier ones they
 * cover: sent again later, those would undo lessons done since.
 */
export function settleRestarts(state: ProgressState, sent: Restart[]): ProgressState {
  const left = (state.restartPending ?? []).filter(
    (r) => !sent.some((s) => r.id <= s.id && (s.scope === EVERY_MODULE || s.scope === r.scope)),
  );
  return { ...state, restartPending: left.length > 0 ? left : undefined };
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
 * - A restart not sent yet (`restartPending`): the account's rows for its
 *   lessons are from before it, so none of them marks a lesson as done.
 */
export function mergeProgress(state: ProgressState, remote: RemoteLessonPartial[]): ProgressState {
  const completedLessons: LessonFlags = {};
  const archivedLessons: LessonFlags = {};
  const rows = new Map(remote.filter((r) => r.completed).map((r) => [r.lesson_id, r]));

  for (const key of Object.keys(earnedLessons(state))) {
    const row = rows.get(key);
    const doneHere = state.completedLessons[key] === true;
    const done = !row || isRestarted(state.restartPending, key) || state.pendingLessons?.[key] ? doneHere : !row.archived_at;
    (done ? completedLessons : archivedLessons)[key] = true;
  }
  for (const [key, row] of rows) {
    if (completedLessons[key] || archivedLessons[key]) continue;
    (row.archived_at || isRestarted(state.restartPending, key) ? archivedLessons : completedLessons)[key] = true;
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
