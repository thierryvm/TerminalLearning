import { describe, it, expect } from 'vitest';
import {
  completeState, getDelta, mergeProgress, restartState, settleLessons, settleRestarts,
  type ProgressState, type RemoteLesson,
} from '../app/lib/progressSync';

function remote(lessons: Array<{ id: string; completed: boolean; archived?: boolean }>): RemoteLesson[] {
  return lessons.map(({ id, completed, archived }) => ({
    user_id: 'user-1',
    lesson_id: id,
    completed,
    completed_at: completed ? new Date().toISOString() : null,
    score: null,
    archived_at: archived ? new Date().toISOString() : null,
  }));
}

const done = (lessons: Record<string, boolean>): ProgressState => ({ completedLessons: lessons });

describe('mergeProgress', () => {
  it('local wins when local=true, remote=false', () => {
    const local = { 'nav/pwd': true };
    const result = mergeProgress(done(local), remote([{ id: 'nav/pwd', completed: false }]));
    expect(result.completedLessons['nav/pwd']).toBe(true);
  });

  it('remote wins when remote=true, local=false', () => {
    const local = { 'nav/pwd': false };
    const result = mergeProgress(done(local), remote([{ id: 'nav/pwd', completed: true }]));
    expect(result.completedLessons['nav/pwd']).toBe(true);
  });

  it('no change when both equal (both true)', () => {
    const local = { 'nav/pwd': true };
    const result = mergeProgress(done(local), remote([{ id: 'nav/pwd', completed: true }]));
    expect(result.completedLessons['nav/pwd']).toBe(true);
  });

  it('preserves local lessons absent from remote', () => {
    const local = { 'nav/pwd': true, 'nav/ls': true };
    const result = mergeProgress(done(local), remote([{ id: 'nav/pwd', completed: true }]));
    expect(result.completedLessons['nav/ls']).toBe(true);
  });

  it('empty remote returns local unchanged', () => {
    const local = { 'nav/pwd': true };
    const result = mergeProgress(done(local), []);
    expect(result.completedLessons).toEqual(local);
  });
});

describe('getDelta', () => {
  it('returns lessons completed locally but absent from remote', () => {
    const local = { 'nav/pwd': true, 'nav/ls': true };
    const delta = getDelta(done(local), remote([{ id: 'nav/pwd', completed: true }]));
    expect(delta).toEqual(['nav/ls']);
  });

  it('returns empty array when all local lessons are synced', () => {
    const local = { 'nav/pwd': true };
    const delta = getDelta(done(local), remote([{ id: 'nav/pwd', completed: true }]));
    expect(delta).toEqual([]);
  });

  it('returns all lessons when remote is empty', () => {
    const local = { 'nav/pwd': true, 'nav/ls': true };
    const delta = getDelta(done(local), []);
    expect(delta.sort()).toEqual(['nav/ls', 'nav/pwd']);
  });

  it('ignores locally false lessons', () => {
    const local = { 'nav/pwd': false };
    const delta = getDelta(done(local), []);
    expect(delta).toEqual([]);
  });

  it('ignores remote lessons that are not completed', () => {
    const local = { 'nav/pwd': true };
    const delta = getDelta(done(local), remote([{ id: 'nav/pwd', completed: false }]));
    expect(delta).toEqual(['nav/pwd']);
  });
});

describe('restart (« Recommencer à zéro »)', () => {
  const before = done({ 'nav/pwd': true, 'nav/ls': true });

  it('archives everything done, and a second restart loses nothing', () => {
    const again = completeState(restartState(before, false, { scope: '*', id: 1 }), 'nav/pwd');
    expect(again.completedLessons).toEqual({ 'nav/pwd': true });
    expect(again.archivedLessons).toEqual({ 'nav/ls': true });
    expect(restartState(again, false, { scope: '*', id: 1 })).toEqual({
      completedLessons: {},
      archivedLessons: { 'nav/pwd': true, 'nav/ls': true },
    });
  });

  it('a restart made on another device reaches this one', () => {
    const merged = mergeProgress(before, remote([
      { id: 'nav/pwd', completed: true, archived: true },
      { id: 'nav/ls', completed: true },
    ]));
    expect(merged.completedLessons).toEqual({ 'nav/ls': true });
    expect(merged.archivedLessons).toEqual({ 'nav/pwd': true });
  });

  it('a lesson done again on another device is done here too', () => {
    const merged = mergeProgress(restartState(before, false, { scope: '*', id: 1 }), remote([{ id: 'nav/pwd', completed: true }]));
    expect(merged.completedLessons).toEqual({ 'nav/pwd': true });
    expect(merged.archivedLessons).toEqual({ 'nav/ls': true });
  });

  it('a lesson done again here and not sent yet wins over the archive, and is sent', () => {
    const state = completeState(restartState(before, false, { scope: '*', id: 1 }), 'nav/pwd');
    const rows = remote([
      { id: 'nav/pwd', completed: true, archived: true },
      { id: 'nav/ls', completed: true, archived: true },
    ]);
    expect(getDelta(state, rows)).toEqual(['nav/pwd']);
    expect(mergeProgress(state, rows).completedLessons).toEqual({ 'nav/pwd': true });
    expect(getDelta(settleLessons(state, ['nav/pwd']), rows)).toEqual([]);
  });

  it('a restart not sent yet is not undone by the rows from before it', () => {
    const merged = mergeProgress(restartState(before, true, { scope: '*', id: 1 }), remote([
      { id: 'nav/pwd', completed: true },
      { id: 'nav/cd', completed: true },
    ]));
    expect(merged.completedLessons).toEqual({});
    expect(merged.archivedLessons).toEqual({ 'nav/pwd': true, 'nav/ls': true, 'nav/cd': true });
  });

  it('an answer settles its restart and the earlier ones it covers, never a later one', () => {
    const state = { completedLessons: {}, restartPending: [
      { scope: 'nav', id: 1 }, { scope: 'git', id: 2 }, { scope: 'nav', id: 3 }, { scope: 'nav', id: 5 },
    ] };
    expect(settleRestarts(state, [{ scope: 'nav', id: 3 }]).restartPending).toEqual([{ scope: 'git', id: 2 }, { scope: 'nav', id: 5 }]);
    expect(settleRestarts(state, [{ scope: '*', id: 4 }]).restartPending).toEqual([{ scope: 'nav', id: 5 }]);
  });
});
