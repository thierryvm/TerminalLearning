/**
 * Épreuve du niveau 1 « Fondations » (src/app/data/exams/fondations.ts) and
 * its replay (src/lib/verify/replayExam.ts): the draw is deterministic per
 * seed, a model answer passes in the three environments, in any order, and
 * an answer drawn for another learner or attempt fails.
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import {
  FOUNDATIONS_TASKS,
  FOUNDATIONS_TASK_COUNT,
  drawFoundations,
  examSeed,
  foundationsState,
  gradeFoundations,
} from '@/app/data/exams/fondations';
import { replayExam } from '@/lib/verify/replayExam';
import { foundationsSolution } from './examFoundations.fixtures';

const ENVS = ['linux', 'macos', 'windows'] as const;
const run = (seed: string, env: (typeof ENVS)[number], commands: string[]) => {
  const s = drawFoundations(seed);
  let state = foundationsState(createInitialState(env), s);
  for (const c of commands) state = processCommand(state, c, env).newState;
  return gradeFoundations(state, s, env);
};

describe('Fondations: the draw', () => {
  it('is the same for the same seed, and differs between learners and attempts', () => {
    expect(drawFoundations(examSeed('u1', 0))).toEqual(drawFoundations(examSeed('u1', 0)));
    const sites = new Set(
      ['u1', 'u2', 'u3'].flatMap((u) => [0, 1, 2].map((a) => JSON.stringify(drawFoundations(examSeed(u, a))))),
    );
    expect(sites.size).toBe(9);
  });

  it('keeps ERREUR out of every other line, in any case (Select-String ignores case)', () => {
    for (let a = 0; a < 50; a++) {
      const s = drawFoundations(examSeed('u', a));
      expect(s.journal.filter((l) => /erreur/i.test(l))).toHaveLength(s.errorCount);
      expect(s.errorCount).toBeGreaterThanOrEqual(3);
      expect(s.decoys).not.toContain(s.docsDir);
    }
  });

  it('lists as many tasks as it announces', () => {
    expect(FOUNDATIONS_TASKS).toHaveLength(FOUNDATIONS_TASK_COUNT);
  });
});

describe('Fondations: the grade', () => {
  it('a folder made with another case counts where the disk ignores case', () => {
    const { site } = drawFoundations('x');
    const done = (env: (typeof ENVS)[number]) => run('x', env, [`cd ${site}`, 'mkdir Livraison']).met.includes('livraison');
    expect([done('macos'), done('windows'), done('linux')]).toEqual([true, true, false]);
  });

  it('fails an untouched site, task by task', () => {
    const s = drawFoundations('x');
    const g = gradeFoundations(foundationsState(createInitialState(), s), s, 'linux');
    expect(g.passed).toBe(false);
    expect(g.met).toEqual([]);
  });

  for (const env of ENVS) {
    it(`passes a model answer in ${env}, for several draws`, () => {
      for (let a = 0; a < 5; a++) {
        const seed = examSeed('learner', a);
        expect(run(seed, env, foundationsSolution(drawFoundations(seed), env)).passed).toBe(true);
      }
    });
  }

  it('does not care about the order of the tasks', () => {
    const seed = examSeed('learner', 7);
    const cmds = foundationsSolution(drawFoundations(seed), 'linux');
    const [cd, mkdir, ...rest] = cmds;
    expect(run(seed, 'linux', [cd, mkdir, ...rest.reverse()]).passed).toBe(true);
  });

  it('refuses a move where a copy was asked, and a site where too much was deleted', () => {
    const seed = examSeed('learner', 1);
    const s = drawFoundations(seed);
    const moved = foundationsSolution(s, 'linux').map((c) => c.replace(/^cp docs/, 'mv docs'));
    expect(run(seed, 'linux', moved).met).not.toContain('consignes');
    const wiped = [...foundationsSolution(s, 'linux'), 'rm -r src'];
    expect(run(seed, 'linux', wiped).met).not.toContain('cache');
  });

  it('refuses a wrong count', () => {
    const seed = examSeed('learner', 2);
    const s = drawFoundations(seed);
    const wrong = foundationsSolution(s, 'linux').map((c) =>
      c.startsWith('grep') ? `echo ${s.errorCount + 1} > livraison/erreurs.txt` : c,
    );
    expect(run(seed, 'linux', wrong).met).not.toContain('erreurs');
  });
});

describe('replayExam (the server side)', () => {
  const answer = (userId: string, attempt: number, env: (typeof ENVS)[number] = 'linux') =>
    foundationsSolution(drawFoundations(examSeed(userId, attempt)), env);

  it('passes the learner’s own answer in each environment', () => {
    for (const env of ENVS) {
      expect(replayExam({ examId: 'fondations', userId: 'alice', attempt: 4, env, commands: answer('alice', 4, env) })).toEqual({ ok: true });
    }
  });

  it('fails an answer drawn for another learner or another attempt', () => {
    expect(replayExam({ examId: 'fondations', userId: 'alice', attempt: 4, env: 'linux', commands: answer('bob', 4) }).ok).toBe(false);
    expect(replayExam({ examId: 'fondations', userId: 'alice', attempt: 5, env: 'linux', commands: answer('alice', 4) }).ok).toBe(false);
  });

  it('refuses bad input before running anything', () => {
    const base = { examId: 'fondations', userId: 'alice', attempt: 4, env: 'linux' as const, commands: answer('alice', 4) };
    expect(replayExam({ ...base, examId: 'autonome' }).ok).toBe(false);
    expect(replayExam({ ...base, attempt: -1 }).ok).toBe(false);
    expect(replayExam({ ...base, commands: [] }).ok).toBe(false);
    expect(replayExam({ ...base, commands: Array(201).fill('ls') }).ok).toBe(false);
    expect(replayExam({ ...base, commands: ['x'.repeat(501)] }).ok).toBe(false);
  });
});
