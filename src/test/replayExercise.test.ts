/**
 * Server replay of an exercise (phase 3). The pass a teacher will see as
 * « vérifiée » rests on this function: every lesson solution must pass in
 * every environment, and nothing short of completing the exercise may pass.
 */
import { describe, expect, it } from 'vitest';

import { curriculum, type EnvId } from '@/app/data/curriculum';
import { exerciseSteps } from '@/app/data/exerciseSteps';
import { REPLAY_LIMITS, findExercise, replayLesson } from '@/lib/verify/replayExercise';
import { LESSON_SOLUTIONS } from './lessonSolutions';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
const solutionOf = (key: string, env: EnvId) => LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];

const cases = curriculum.flatMap((m) =>
  m.lessons.filter((l) => l.exercise).flatMap((l) => ENVS.map((env) => ({ key: `${m.id}/${l.id}`, env }))),
);

describe('replayLesson — every lesson solution is verified', () => {
  it.each(cases)('$key [$env]', ({ key, env }) => {
    const commands = solutionOf(key, env);
    const result = replayLesson({ lessonKey: key, env, commands });
    expect(result).toEqual({ ok: true, completedAt: commands.length - 1, commandsRun: commands.length });
  });

  // zsh (macOS) does not treat `#` as a comment at an interactive prompt: neither does the page.
  it.each(cases.filter((c) => c.env !== 'macos'))('$key [$env] — with a comment after the last command', ({ key, env }) => {
    const commands = solutionOf(key, env);
    const withNote = [...commands.slice(0, -1), `${commands[commands.length - 1]} # fini`];
    expect(replayLesson({ lessonKey: key, env, commands: withNote }).ok).toBe(true);
  });

  it('runs as the learner: their username is on the terminal state', () => {
    // Without a username the default account `user` owns the lesson files and chmod works;
    // as `alice` the same command is refused, exactly as on the page for a signed-in learner.
    // That refusal is a known product bug (lesson files stay owned by `user`), fixed separately:
    // when it is, the second expectation flips to true.
    const chmod = ['chmod +x projets/script.sh'];
    expect(replayLesson({ lessonKey: 'permissions/chmod', env: 'linux', commands: chmod }).ok).toBe(true);
    expect(replayLesson({ lessonKey: 'permissions/chmod', env: 'linux', commands: chmod, username: 'alice' }).ok).toBe(false);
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
    expect(result).toMatchObject({ ok: false, reason: 'too-large' });
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it('replays the longest allowed transcript quickly', () => {
    const commands = Array.from({ length: REPLAY_LIMITS.maxCommands }, (_, i) => `echo ligne${i} >> notes.txt`);
    const started = performance.now();
    replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands });
    expect(performance.now() - started).toBeLessThan(5000);
  });
});
