/**
 * Lesson fidelity — P1 of the check-up (23 September 2026).
 *
 * For every lesson × environment, typing what the lesson tells the learner to
 * type must (1) complete the exercise AND (2) print no error. Before this test,
 * 46 of 198 combinations validated while the terminal showed a red error line:
 * the validator only reads the command string, never the engine output
 * (TerminalEmulator → onCommand(command, state)).
 *
 * The terminal state each case starts from is the one LessonPage builds:
 * createInitialState(), then the exercise's optional `setup`. The solution is
 * replayed through progressExercise, as LessonPage does: a multi-step exercise
 * must reach its last step with the last command, each step checked on the
 * terminal state.
 *
 * KNOWN_DESYNCS is a ratchet, not an allowlist: each entry runs as `it.fails`,
 * so fixing one turns this suite red until the entry is removed. It may only
 * shrink.
 */
import { describe, it, expect } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '../app/data/curriculum';
import { createInitialState, processCommand, type TerminalState } from '../app/data/terminalEngine';
import { exerciseSteps, exerciseTexts, progressExercise } from '../app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from './lessonSolutions';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];

/**
 * Cases still broken in the engine — each one names the P1 cluster that fixes it.
 * Empty since the shell layer (redirections, THI-353): keep it empty. A new entry
 * is only acceptable for a gap found by this test, with the fix already planned.
 */
const KNOWN_DESYNCS = new Set<string>([]);

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Types the solution in a fresh lesson terminal: the errors it printed and when the exercise was done. */
function replay(exercise: Exercise, env: EnvId, solution: string[]) {
  let state: TerminalState = createInitialState();
  if (exercise.setup) state = exercise.setup.apply(state, env);
  const errors: string[] = [];
  let step = 0;
  let doneAt = -1;
  solution.forEach((cmd, i) => {
    const out = processCommand(state, cmd, env);
    for (const line of out.lines) if (line.type === 'error') errors.push(`${cmd} → ${line.text}`);
    const progress = progressExercise(exercise, step, { command: cmd, env, state: out.newState, prevState: state, lines: out.lines });
    if (progress.completed) doneAt = i;
    step = progress.index;
    state = out.newState;
  });
  return { errors, step, doneAt };
}

const cases = curriculum.flatMap((m) =>
  m.lessons
    .filter((l) => l.exercise)
    .flatMap((l) => ENVS.map((env) => ({ key: `${m.id}/${l.id}`, env, exercise: l.exercise! }))),
);

/** The theory of every lesson before `key`, in curriculum order, as `env` shows it. */
function theoryBefore(key: string, env: EnvId): string {
  const texts: string[] = [];
  for (const m of curriculum) {
    for (const l of m.lessons) {
      if (`${m.id}/${l.id}` === key) return texts.join('\n');
      texts.push(...l.blocks.map((b) => b.contentByEnv?.[env] ?? b.content));
    }
  }
  return texts.join('\n');
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('lesson solutions table', () => {
  it('covers every lesson that has an exercise, and nothing else', () => {
    const keys = [...new Set(cases.map((c) => c.key))].sort();
    expect(Object.keys(LESSON_SOLUTIONS).sort()).toEqual(keys);
  });

  it.each(cases.filter((c) => !c.exercise.mission))('$key [$env] — every solution command is written in the lesson', ({ key, env, exercise }) => {
    const solution = LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all;
    expect(solution, `no solution for ${key} [${env}]`).toBeDefined();
    const shown = norm(exerciseTexts(exercise, env).join(' '));
    for (const cmd of solution!) expect(shown).toContain(norm(cmd));
  });

  // A mission gives goals, not commands: none of its solution is written in it,
  // and each program it needs was shown in the theory of an earlier lesson.
  it.each(cases.filter((c) => c.exercise.mission))('$key [$env] — the mission hides its commands, all taught before', ({ key, env, exercise }) => {
    const solution = LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];
    expect(solution.length).toBeGreaterThan(0);
    const shown = norm(exerciseTexts(exercise, env).join(' '));
    const theory = theoryBefore(key, env);
    for (const cmd of solution) {
      expect(shown).not.toContain(norm(cmd));
      const program = cmd.split(/\s+/)[0];
      expect(theory, `${program} is never shown before ${key} [${env}]`).toMatch(new RegExp(`(?:^|\\$|PS>|\`)\\s*${escapeRegExp(program)}\\b`, 'mi'));
    }
  });

  it.each(cases.filter((c) => c.exercise.steps))('$key [$env] — one solution command per step', ({ key, env, exercise }) => {
    const solution = LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];
    expect(solution).toHaveLength(exerciseSteps(exercise).length);
  });

  it('only lists known desyncs that exist', () => {
    const all = new Set(cases.map((c) => `${c.key} [${c.env}]`));
    for (const k of KNOWN_DESYNCS) expect(all.has(k), k).toBe(true);
  });
});

describe('lesson fidelity — the lesson command validates and prints no error', () => {
  for (const { key, env, exercise } of cases) {
    const id = `${key} [${env}]`;
    const run = KNOWN_DESYNCS.has(id) ? it.fails : it;
    run(id, () => {
      const solution = LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];
      const { errors, step, doneAt } = replay(exercise, env, solution);
      expect(errors).toEqual([]);
      expect(step).toBe(exerciseSteps(exercise).length);
      expect(doneAt).toBe(solution.length - 1);
    });
  }
});

/**
 * `documents/notes.txt` → `documents\notes.txt`; URLs and options are left alone.
 * Git commands too: `feature/ma-feature` is a branch name, not a path, and real
 * Git on Windows does not accept `feature\ma-feature` for it either. The switches
 * of icacls (`/remove:g`) are not paths.
 */
const withBackslashes = (cmd: string) =>
  /^git\s/.test(cmd)
    ? cmd
    : cmd.split(' ').map((t) => (t.includes('://') || t.startsWith('-') || /^\/remove\b/.test(t) ? t : t.replace(/\//g, '\\'))).join(' ');

describe('lesson fidelity — Windows paths written with backslashes', () => {
  const windowsCases = cases.filter(({ key, env }) => {
    if (env !== 'windows') return false;
    const solution = LESSON_SOLUTIONS[key].windows ?? LESSON_SOLUTIONS[key].all ?? [];
    return solution.some((cmd) => withBackslashes(cmd) !== cmd);
  });

  it('covers the Windows exercises that take a path', () => {
    // Floor = today's count (cp, mv, rm, cat, head-tail, grep, wc, permissions ×2, scp).
    expect(windowsCases.length).toBeGreaterThanOrEqual(10);
  });

  for (const { key, env, exercise } of windowsCases) {
    it(`${key} [${env}] — same result with \\ as separator`, () => {
      const solution = (LESSON_SOLUTIONS[key].windows ?? LESSON_SOLUTIONS[key].all ?? []).map(withBackslashes);
      const { errors, doneAt } = replay(exercise, env, solution);
      expect(errors).toEqual([]);
      expect(doneAt).toBe(solution.length - 1);
    });
  }
});
