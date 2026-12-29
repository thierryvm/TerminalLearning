/**
 * Lesson fidelity — P1 of the check-up (23 September 2026).
 *
 * For every lesson × environment, typing the solution of lessonSolutions.ts must (1) complete the exercise AND (2) print no error. Before this test,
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
import { exerciseSteps, progressExercise } from '../app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '../app/data/lessonSolutions';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];

/**
 * Cases still broken in the engine — each one names the P1 cluster that fixes it.
 * Empty since the shell layer (redirections, THI-353): keep it empty. A new entry
 * is only acceptable for a gap found by this test, with the fix already planned.
 */
const KNOWN_DESYNCS = new Set<string>([]);

/** The lesson is about reading these errors: the last line of each run that stops. */
const MEANT_ERRORS: Record<string, string[]> = {
  'donnees/python': ["KeyError: 'montant'", "TypeError: unsupported operand type(s) for +: 'int' and 'str'"],
};

/** The first push of this lesson is refused on purpose: the learner reads that refusal, and no other command may fail. */
const MEANT_REFUSALS: Record<string, string[]> = {
  'github-collaboration/envoi-refuse': [
    'git push →  ! [rejected]        main -> main (fetch first)',
    "git push → error: failed to push some refs to 'https://github.com/user/mon-projet.git'",
    'git push → hint: Updates were rejected because the remote contains work that you do not',
    'git push → hint: have locally. This is usually caused by another repository pushing to',
    'git push → hint: the same ref. If you want to integrate the remote changes, use',
    "git push → hint: 'git pull' before pushing again.",
    "git push → hint: See the 'Note about fast-forwards' in 'git push --help' for details.",
  ],
};

/** Types the solution in a fresh lesson terminal: the errors it printed and when the exercise was done. */
function replay(exercise: Exercise, env: EnvId, solution: string[]) {
  let state: TerminalState = createInitialState(env);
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

describe('lesson solutions table', () => {
  it('covers every lesson that has an exercise, and nothing else', () => {
    const keys = [...new Set(cases.map((c) => c.key))].sort();
    expect(Object.keys(LESSON_SOLUTIONS).sort()).toEqual(keys);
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
      const meant = MEANT_ERRORS[key];
      if (meant) expect(errors.map((e) => e.slice(e.indexOf(' → ') + 3)).filter((e) => /^\w*Error/.test(e))).toEqual(meant);
      else expect(errors).toEqual(MEANT_REFUSALS[key] ?? []);
      expect(step).toBe(exerciseSteps(exercise).length);
      expect(doneAt).toBe(solution.length - 1);
    });
  }
});

/**
 * `Documents/notes.txt` → `Documents\notes.txt`; URLs and options are left alone.
 * Git commands too: `feature/ma-feature` is a branch name, not a path, and real
 * Git on Windows does not accept `feature\ma-feature` for it either. The switches
 * of icacls and takeown (`/remove:g`, `/grant`, `/f`) and a division (`/ 1MB`)
 * are not paths, and `user@serveur:/var/www` is one on a Linux server.
 */
const withBackslashes = (cmd: string) =>
  /^git\s/.test(cmd) || cmd.includes(' ⌨') // keys typed in an editor: `:%s/a/b/` is not a path
    ? cmd
    : cmd.split(' ').map((t) => (t === '/' || t.includes('://') || t.startsWith('-') || t.includes('@') || /^\/(?:remove|grant|inheritance|f)\b/.test(t) ? t : t.replace(/\//g, '\\'))).join(' ');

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
