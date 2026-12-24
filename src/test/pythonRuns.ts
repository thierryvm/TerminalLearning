/** Runs of the real Python that the lessons need, recorded by python.test.ts (`npx vitest run src/test/python.test.ts -u`). */
import { createHash } from 'node:crypto';
import type { PythonRequest, PythonRun } from '@/lib/python/types';
import { findExercise, replayExercise, replayLesson, type ReplayResult } from '@/lib/verify/replayExercise';
import runs from './fixtures/python-runs.json';

/** The home folder of a signed-in learner has their name: same run, other path. */
const renamed = <T>(value: T, from: string, to: string): T =>
  JSON.parse(JSON.stringify(value).replace(new RegExp(`((?:/home|/Users|C:\\\\\\\\Users)(?:/|\\\\\\\\))${from}(?=[/"\\\\])`, 'g'), `$1${to}`)) as T;
const nameIn = (request: PythonRequest): string => /^\/(?:home|Users)\/([^/]+)/.exec(request.cwd)?.[1] ?? 'user';

export const runKey = (request: PythonRequest): string =>
  createHash('sha256').update(JSON.stringify(renamed(request, nameIn(request), 'user'))).digest('hex').slice(0, 16);

export function recordedRun(request: PythonRequest): PythonRun {
  const found = (runs as Record<string, unknown>)[runKey(request)];
  const run = found && renamed(found, 'user', nameIn(request));
  if (!run) throw new Error(`No recorded run of Python for ${request.shown} (${request.argv.join(' ')}): replay it in src/test/python.test.ts, then run that file with -u.`);
  return run as PythonRun;
}

/** replayLesson, with the recorded Python the server does not have: it refuses the lessons that need it. */
export function replayInBrowser(input: Parameters<typeof replayLesson>[0]): ReplayResult {
  const exercise = findExercise(input.lessonKey);
  if (typeof exercise === 'string' || !exercise.browserOnly) return replayLesson(input);
  return replayExercise({ ...exercise, browserOnly: undefined }, input.env, input.commands, input.account);
}
