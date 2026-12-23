/** Plays lines on one task of an épreuve, for the tests of right and wrong answers. */
import { describe, expect, it } from 'vitest';
import { seedOf } from '@/app/data/exams/exam';
import { findExam } from '@/app/data/exams/registry';
import { replayRun } from '@/lib/verify/replayExam';
import { look, type Seen } from './examsLevel2.fixtures';

type Env = 'linux' | 'macos' | 'windows';

/** Whether `task` is met once these lines are typed in the work folder. */
export function meets(id: string, env: Env, task: string, lines: (s: Seen) => string[], attempt = 0): boolean {
  const run = findExam(id)?.open(seedOf(id, 'reviewer', attempt), env);
  if (!run) throw new Error(id);
  const state = replayRun(run, env, [`cd ${run.site}`, ...lines(look(run, env))]);
  return !!state && run.grade(state).met.includes(task);
}

type Case = [task: string, env: Env, lines: string[] | ((s: Seen) => string[])];
const typed = (lines: Case[2]) => (typeof lines === 'function' ? lines : () => lines);
export const both = (id: string, right: Case[], wrong: Case[]) => describe(id, () => {
  it.each(right)('%s on %s: %j is a right answer', (task, env, lines) => expect(meets(id, env, task, typed(lines))).toBe(true));
  it.each(wrong)('%s on %s: %j is not', (task, env, lines) => expect(meets(id, env, task, typed(lines))).toBe(false));
});
