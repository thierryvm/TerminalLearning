/**
 * Worker entry for api/verify-lesson (ADR-010, brique 2).
 *
 * replayLesson and replayExam are synchronous and their CPU time is not
 * bounded (a learner's regex or glob can backtrack for minutes). The endpoint
 * therefore runs them in this worker and terminates the worker at a wall-clock
 * deadline. Bundled by scripts/build-verify-worker.mjs into
 * api/_verify/replay-worker.mjs.
 *
 * Protocol: one message in, either `{ lessonKey, env, commands }` (a lesson)
 * or `{ kind: 'exam', examId, userId, attempt, env, commands }` (an épreuve);
 * `account`, optional, is the learner's name in the terminal. One message out, `{ ok }`. Anything that throws answers `{ ok: false }`.
 */
import { parentPort } from 'node:worker_threads';
import { replayLesson } from './replayExercise';
import { replayExam } from './replayExam';
import { boundTextTools } from './textBounds';
import type { EnvId } from '@/app/data/curriculum';

interface WorkerInput {
  kind?: unknown;
  lessonKey?: unknown;
  examId?: unknown;
  userId?: unknown;
  attempt?: unknown;
  env: unknown;
  commands: unknown;
  account?: unknown;
}

boundTextTools();

parentPort?.once('message', (input: WorkerInput) => {
  try {
    if (input.kind === 'exam') {
      parentPort?.postMessage(
        replayExam({
          examId: input.examId as string,
          userId: input.userId as string,
          attempt: input.attempt as number,
          env: input.env as EnvId,
          commands: input.commands as string[],
          account: input.account as string | undefined,
        }),
      );
      return;
    }
    parentPort?.postMessage(
      replayLesson({
        lessonKey: input.lessonKey as string,
        env: input.env as EnvId,
        commands: input.commands as string[],
        account: input.account as string | undefined,
      }),
    );
  } catch {
    parentPort?.postMessage({ ok: false, reason: 'error', commandsRun: 0 });
  }
});
