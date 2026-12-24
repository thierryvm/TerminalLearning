/**
 * Server replay of an exercise (phase 3). The pass a teacher will see as
 * « vérifiée » rests on this function: every lesson solution must pass in
 * every environment, and nothing short of completing the exercise may pass.
 */
import { describe, expect, it } from 'vitest';

import { curriculum, type EnvId } from '@/app/data/curriculum';
import { exerciseSteps } from '@/app/data/exerciseSteps';
import { REPLAY_LIMITS, findExercise, replayLesson } from '@/lib/verify/replayExercise';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import { LESSON_SOLUTIONS } from '../app/data/lessonSolutions';
import { replayInBrowser } from './pythonRuns';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
const solutionOf = (key: string, env: EnvId) => LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];

const cases = curriculum.flatMap((m) =>
  m.lessons.filter((l) => l.exercise).flatMap((l) => ENVS.map((env) => ({ key: `${m.id}/${l.id}`, env }))),
);

describe('replayLesson — every lesson solution is verified', () => {
  it.each(cases)('$key [$env]', ({ key, env }) => {
    const commands = solutionOf(key, env);
    const result = replayInBrowser({ lessonKey: key, env, commands });
    expect(result).toEqual({ ok: true, completedAt: commands.length - 1, commandsRun: commands.length });
  });

  // zsh (macOS) does not treat `#` as a comment at an interactive prompt: neither does the page.
  it.each(cases.filter((c) => c.env !== 'macos'))('$key [$env] — with a comment after the last command', ({ key, env }) => {
    const commands = solutionOf(key, env);
    const withNote = [...commands.slice(0, -1), `${commands[commands.length - 1]} # fini`];
    expect(replayInBrowser({ lessonKey: key, env, commands: withNote }).ok).toBe(true);
  });

  it('never verifies a lesson that needs Python: the server does not have it', () => {
    expect(replayLesson({ lessonKey: 'donnees/python', env: 'linux', commands: solutionOf('donnees/python', 'linux') })).toEqual({ ok: false, reason: 'no-exercise', commandsRun: 0 });
  });

  it('runs as the lesson account, so chmod works as on the page', () => {
    // Regression guard: the page used to put the signed-in learner's name on the state,
    // and chmod was refused on files owned by `user` (bug found by this replay).
    const chmod = ['chmod +x projets/script.sh'];
    expect(replayLesson({ lessonKey: 'permissions/chmod', env: 'linux', commands: chmod }).ok).toBe(true);
  });

  it('ignores blank lines and control characters, as the terminal input does', () => {
    const commands = ['', '   ', ...solutionOf('fichiers/mkdir', 'linux').map((c) => `\u0007${c}`)];
    expect(replayLesson({ lessonKey: 'fichiers/mkdir', env: 'linux', commands }).ok).toBe(true);
  });

  it('still verifies when the learner explores before and after', () => {
    const commands = ['ls', 'help', ...solutionOf('fichiers/mkdir', 'linux'), 'pwd'];
    expect(replayLesson({ lessonKey: 'fichiers/mkdir', env: 'linux', commands }).ok).toBe(true);
  });
});

describe('replayLesson — nothing short of the exercise passes', () => {
  it('rejects an empty transcript', () => {
    expect(replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands: [] })).toMatchObject({ ok: false, reason: 'not-completed' });
  });

  it.each(['linux', 'windows'] as const)('rejects a solution hidden behind a comment [%s]', (env) => {
    // `echo # ls | tee ma-liste.txt` runs `echo` only in bash and PowerShell: the page refuses
    // it, so must the replay. (In zsh the `#` is a plain word and the pipe really runs.)
    expect(replayLesson({ lessonKey: 'redirection/tee', env, commands: ['echo # ls | tee ma-liste.txt'] }).ok).toBe(false);
  });

  it('rejects commands that do not solve the exercise', () => {
    expect(replayLesson({ lessonKey: 'fichiers/mkdir', env: 'linux', commands: ['ls', 'pwd', 'echo mkdir'] })).toMatchObject({
      ok: false,
      reason: 'not-completed',
    });
  });

  it('rejects a multi-step exercise stopped before its last step', () => {
    const multi = cases.find(({ key }) => {
      const ex = findExercise(key);
      return typeof ex !== 'string' && exerciseSteps(ex).length > 2;
    })!;
    const commands = solutionOf(multi.key, multi.env).slice(0, -1);
    expect(replayLesson({ lessonKey: multi.key, env: multi.env, commands })).toMatchObject({ ok: false, reason: 'not-completed' });
  });
});

describe('replayLesson — bad input is refused before anything runs', () => {
  it.each([
    ['', 'unknown-lesson'],
    ['navigation', 'unknown-lesson'],
    ['navigation/nope', 'unknown-lesson'],
    ['../navigation/pwd', 'unknown-lesson'],
    ['navigation/pwd/extra', 'unknown-lesson'],
  ])('lesson key %j', (lessonKey, reason) => {
    expect(replayLesson({ lessonKey, env: 'linux', commands: ['pwd'] })).toMatchObject({ ok: false, reason, commandsRun: 0 });
  });

  it('refuses an unknown environment', () => {
    expect(replayLesson({ lessonKey: 'navigation/pwd', env: 'dos' as EnvId, commands: ['pwd'] })).toMatchObject({ reason: 'bad-env' });
  });

  it('refuses too many commands', () => {
    const commands = Array.from({ length: REPLAY_LIMITS.maxCommands + 1 }, () => 'pwd');
    expect(replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands })).toMatchObject({ reason: 'too-many-commands', commandsRun: 0 });
  });

  it('refuses an over-long command and a non-string one', () => {
    const long = 'echo ' + 'a'.repeat(REPLAY_LIMITS.maxCommandLength);
    expect(replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands: [long] })).toMatchObject({ reason: 'command-too-long' });
    expect(replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands: [42 as unknown as string] })).toMatchObject({
      reason: 'command-too-long',
    });
  });
});

describe('replayLesson — bounded work', () => {
  it('stops a transcript that blows files up', () => {
    const grow = 'cat big big big big big big big big big big > big2 && mv big2 big';
    const commands = ['echo ' + 'x'.repeat(400) + ' > big', ...Array.from({ length: 20 }, () => grow)];
    const started = performance.now();
    const result = replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands });
    expect(result.ok).toBe(false);
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it('stops when many files add up past the state budget', () => {
    const commands = [
      'echo ' + 'x'.repeat(400) + ' > a',
      'cat a a a a a a a a a a > b',
      'cat b b b b b b b b b b > c',
      ...Array.from({ length: 20 }, (_, i) => `cat c > f${i}`),
    ];
    expect(replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands })).toMatchObject({ ok: false, reason: 'too-large' });
  });

  // 21 December 2026 audit: one 477-character line took about 1 GB in the replay worker.
  it.each(['cat', 'sort', 'grep a', 'tail -n +1'])('stops INSIDE a line that multiplies files with %s', (tool) => {
    const parts = [`echo ${'a'.repeat(60)}>a`];
    for (let i = 0; i < 15; i++) {
      const [from, to] = i % 2 ? ['b', 'a'] : ['a', 'b'];
      parts.push(`${tool} ${Array(8).fill(from).join(' ')}>${to}`);
    }
    const start = createInitialState();
    const out = processCommand(start, parts.join(';'));
    expect(out.lines).toEqual([expect.objectContaining({ type: 'error', text: expect.stringContaining('trop de texte') })]);
    // The whole line is undone, and the next one starts with a fresh budget.
    expect(out.newState.root).toBe(start.root);
    expect(processCommand(out.newState, 'cat Documents/notes.txt').lines.length).toBeGreaterThan(1);
  });

  it('replays the longest allowed transcript quickly', () => {
    const commands = Array.from({ length: REPLAY_LIMITS.maxCommands }, (_, i) => `echo ligne${i} >> notes.txt`);
    const started = performance.now();
    replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands });
    expect(performance.now() - started).toBeLessThan(5000);
  });
});
