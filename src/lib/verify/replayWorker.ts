/**
 * Worker entry for api/verify-lesson (ADR-010, brique 2).
 *
 * replayLesson is synchronous and its CPU time is not bounded (a learner's
 * regex or glob can backtrack for minutes). The endpoint therefore runs it in
 * this worker and terminates the worker at a wall-clock deadline. Bundled by
 * scripts/build-verify-worker.mjs into api/_verify/replay-worker.mjs.
 *
 * Protocol: one message in, `{ lessonKey, env, commands }`; one message out,
 * the ReplayResult. Anything that throws answers `{ ok: false, reason: 'error' }`.
 */
import { parentPort } from 'node:worker_threads';
import { replayLesson } from './replayExercise';
import type { EnvId } from '@/app/data/curriculum';

parentPort?.once('message', (input: { lessonKey: unknown; env: unknown; commands: unknown }) => {
  try {
    parentPort?.postMessage(
      replayLesson({
        lessonKey: input.lessonKey as string,
        env: input.env as EnvId,
        commands: input.commands as string[],
      }),
    );
  } catch {
    parentPort?.postMessage({ ok: false, reason: 'error', commandsRun: 0 });
  }
});
