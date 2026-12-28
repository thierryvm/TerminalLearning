/**
 * Replay an épreuve of a career path (src/app/data/exams/registry.ts) from the
 * commands typed in its terminal, on the scenario drawn from its seed.
 *
 * Same contract as replayExercise (replayExercise.ts): pure, synchronous,
 * bounded input, state size budget, no reason given on failure. CPU time is
 * NOT bounded: the server runs it in the killable worker (replayWorker.ts).
 * The grade reads the final state only, so the tasks can be done in any order.
 */
import type { EnvId } from '@/app/data/curriculum';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import { withAccount } from '@/app/data/commands/account';
import { seedOf, type ExamRun } from '@/app/data/exams/exam';
import { findExam } from '@/app/data/exams/registry';
import { pressEnter, REPLAY_ENVS, REPLAY_LIMITS } from './replayExercise';

export const MAX_ATTEMPT = 9999;

/** The terminal input sanitiser (TerminalEmulator): no control characters but tab. */
const sanitise = (raw: string) => raw.replace(/[\x00-\x08\x0A-\x1F\x7F]/g, '');

export interface ExamReplayInput {
  examId: string;
  userId: string;
  attempt: number;
  env: EnvId;
  commands: readonly string[];
  /** The learner's name in the terminal; ignored when it is not a valid one. */
  account?: string;
}

export function replayExam(input: ExamReplayInput): { ok: boolean } {
  const { examId, userId, attempt, env, commands, account } = input;
  const exam = findExam(examId);
  if (!exam) return { ok: false };
  if (typeof userId !== 'string' || !userId) return { ok: false };
  if (!Number.isInteger(attempt) || attempt < 0 || attempt > MAX_ATTEMPT) return { ok: false };
  if (!REPLAY_ENVS.includes(env) || !exam.envs.includes(env)) return { ok: false };
  if (!Array.isArray(commands) || commands.length === 0 || commands.length > REPLAY_LIMITS.maxCommands) return { ok: false };
  if (!commands.every((c) => typeof c === 'string' && c.length <= REPLAY_LIMITS.maxCommandLength)) return { ok: false };

  const run = exam.open(seedOf(exam.id, userId, attempt), env);
  const state = replayRun(run, env, commands, account);
  return { ok: !!state && run.grade(state).passed };
}

/** The terminal of an attempt before its first command. */
export const startOf = (run: ExamRun, env: EnvId, account?: string): TerminalState => withAccount(run.start(createInitialState(env)), account);

/**
 * The state the épreuve terminal reaches after `commands`, or null when it
 * grows past the replay budget. The page grades with it too, so its grade is
 * by construction the server's (a `… && clear` line still counts).
 */
export function replayRun(run: ExamRun, env: EnvId, commands: readonly string[], account?: string): TerminalState | null {
  let state = startOf(run, env, account);
  for (const raw of commands) {
    const typed = sanitise(raw.trim());
    if (!typed) {
      state = pressEnter(state, env);
      continue;
    }
    try {
      state = processCommand(state, typed, env).newState;
    } catch {
      // A fault of the simulator refuses the attempt; it must not take the page or the server down.
      return null;
    }
    if (JSON.stringify(state).length > REPLAY_LIMITS.maxStateChars) return null;
  }
  return state;
}
