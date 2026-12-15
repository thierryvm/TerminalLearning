/**
 * Replay an exercise from the commands a learner typed (Espace enseignement,
 * phase 3 — « rejeu serveur »).
 *
 * Today a lesson counts as passed because the learner's browser says so: any
 * signed-in user can write `progress` rows through the API. This module is the
 * building block that lets the server check instead. It starts the lesson
 * terminal exactly as LessonPage does (createInitialState, then the exercise's
 * `setup`), types every command through the real engine (processCommand), and
 * advances the exercise with progressExercise, the same function LessonPage
 * calls. The exercise is passed only if that replay completes it.
 *
 * It is pure and synchronous: no network, no database, no clock in the result.
 * The API endpoint that records a verified pass, and the « épreuves » of the
 * career paths, both call it. Interface, for those callers:
 *
 *   replayLesson({ lessonKey: 'navigation/pwd', env: 'linux', commands: ['pwd'] })
 *     → { ok: true, completedAt: 0, commandsRun: 1 }
 *     → { ok: false, reason: 'not-completed', commandsRun: 1 }
 *   replayExercise(exercise, env, commands)   // any Exercise, e.g. an épreuve
 *
 * Guards: the input is bounded (REPLAY_LIMITS) and so is the work, because
 * commands can grow files (`cat a a a > b`): the replay stops as soon as the
 * terminal state exceeds a size budget. A rejected replay never says why the
 * exercise failed, only that it did: it must not become an oracle that grades
 * guesses for free.
 *
 * Known limit: git commit hashes depend on the clock and on Math.random, so a
 * command that types a hash the learner saw on screen (`git checkout 3f2a1b9`)
 * names another commit on replay. Lessons do not need one (`HEAD~1`, branch
 * names); such a pass stays « declared », never « verified ».
 */
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

export const REPLAY_LIMITS = {
  /** Commands in one transcript: a lesson takes a handful, an épreuve a few dozen. */
  maxCommands: 200,
  /** Characters in one command line. */
  maxCommandLength: 500,
  /** Size of the terminal state, serialised, beyond which the replay stops. */
  maxStateChars: 512 * 1024,
} as const;

export const REPLAY_ENVS: readonly EnvId[] = ['linux', 'macos', 'windows'];

export type ReplayFailure =
  | 'unknown-lesson'
  | 'no-exercise'
  | 'bad-env'
  | 'too-many-commands'
  | 'command-too-long'
  | 'too-large'
  | 'not-completed';

export type ReplayResult =
  | { ok: true; completedAt: number; commandsRun: number }
  | { ok: false; reason: ReplayFailure; commandsRun: number };

const fail = (reason: ReplayFailure, commandsRun = 0): ReplayResult => ({ ok: false, reason, commandsRun });

/** Checks the shape of a transcript before any command runs. */
function checkInput(env: unknown, commands: unknown): ReplayResult | null {
  if (typeof env !== 'string' || !REPLAY_ENVS.includes(env as EnvId)) return fail('bad-env');
  if (!Array.isArray(commands) || commands.length === 0) return fail('not-completed');
  if (commands.length > REPLAY_LIMITS.maxCommands) return fail('too-many-commands');
  for (const c of commands) {
    if (typeof c !== 'string' || c.length > REPLAY_LIMITS.maxCommandLength) return fail('command-too-long');
  }
  return null;
}

/**
 * Types `commands` in a fresh terminal for `exercise` and reports whether the
 * exercise was completed. Commands after the completing one still run (the
 * learner may keep typing), but they cannot undo the pass, as on the page.
 */
export function replayExercise(exercise: Exercise, env: EnvId, commands: readonly string[]): ReplayResult {
  const invalid = checkInput(env, commands);
  if (invalid) return invalid;

  let state: TerminalState = createInitialState();
  if (exercise.setup) state = exercise.setup.apply(state, env);
  let step = 0;
  let completedAt = -1;

  for (let i = 0; i < commands.length; i++) {
    const command = commands[i];
    const out = processCommand(state, command, env);
    if (JSON.stringify(out.newState).length > REPLAY_LIMITS.maxStateChars) {
      return fail('too-large', i + 1);
    }
    if (completedAt < 0) {
      const progress = progressExercise(exercise, step, {
        command,
        env,
        state: out.newState,
        prevState: state,
        lines: out.lines,
      });
      if (progress.completed) completedAt = i;
      step = progress.index;
    }
    state = out.newState;
  }

  return completedAt >= 0
    ? { ok: true, completedAt, commandsRun: commands.length }
    : fail('not-completed', commands.length);
}

/** The exercise of `module/lesson`, or why there is none. */
export function findExercise(lessonKey: string): Exercise | 'unknown-lesson' | 'no-exercise' {
  const [moduleId, lessonId, extra] = lessonKey.split('/');
  if (!moduleId || !lessonId || extra !== undefined) return 'unknown-lesson';
  const lesson = curriculum.find((m) => m.id === moduleId)?.lessons.find((l) => l.id === lessonId);
  if (!lesson) return 'unknown-lesson';
  return lesson.exercise ?? 'no-exercise';
}

/** Replays a curriculum lesson by its `module/lesson` key (the `progress.lesson_id` format). */
export function replayLesson(input: { lessonKey: string; env: EnvId; commands: readonly string[] }): ReplayResult {
  if (typeof input.lessonKey !== 'string') return fail('unknown-lesson');
  const exercise = findExercise(input.lessonKey);
  if (typeof exercise === 'string') return fail(exercise);
  return replayExercise(exercise, input.env, input.commands);
}
