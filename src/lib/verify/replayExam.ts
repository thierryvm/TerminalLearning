/**
 * Replay an épreuve of a career path (niveau 1 « Fondations ») from the
 * commands typed in its terminal, on the scenario drawn from its seed.
 *
 * Same contract as replayExercise (replayExercise.ts): pure, synchronous,
 * bounded input, state size budget, no reason given on failure. CPU time is
 * NOT bounded: the server runs it in the killable worker (replayWorker.ts).
 * The grade reads the final state only, so the tasks can be done in any order.
 */
import type { EnvId } from '@/app/data/curriculum';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import {
  FOUNDATIONS_EXAM_ID,
  drawFoundations,
  examSeed,
  foundationsState,
  gradeFoundations,
  type FoundationsScenario,
} from '@/app/data/exams/fondations';
import { REPLAY_ENVS, REPLAY_LIMITS } from './replayExercise';

export const EXAM_IDS = [FOUNDATIONS_EXAM_ID] as const;
export type ExamId = (typeof EXAM_IDS)[number];
export const MAX_ATTEMPT = 9999;

/** The terminal input sanitiser (TerminalEmulator): no control characters but tab. */
const sanitise = (raw: string) => raw.replace(/[\x00-\x08\x0A-\x1F\x7F]/g, '');

export interface ExamReplayInput {
  examId: string;
  userId: string;
  attempt: number;
  env: EnvId;
  commands: readonly string[];
}

export function replayExam(input: ExamReplayInput): { ok: boolean } {
  const { examId, userId, attempt, env, commands } = input;
  if (examId !== FOUNDATIONS_EXAM_ID) return { ok: false };
  if (typeof userId !== 'string' || !userId) return { ok: false };
  if (!Number.isInteger(attempt) || attempt < 0 || attempt > MAX_ATTEMPT) return { ok: false };
  if (!REPLAY_ENVS.includes(env)) return { ok: false };
  if (!Array.isArray(commands) || commands.length === 0 || commands.length > REPLAY_LIMITS.maxCommands) return { ok: false };
  if (!commands.every((c) => typeof c === 'string' && c.length <= REPLAY_LIMITS.maxCommandLength)) return { ok: false };

  const scenario = drawFoundations(examSeed(userId, attempt));
  const state = replayFoundations(scenario, env, commands);
  return { ok: !!state && gradeFoundations(state, scenario, env).passed };
}

/**
 * The state the épreuve terminal reaches after `commands`, or null when it
 * grows past the replay budget. The page grades with it too, so its grade is
 * by construction the server's (a `… && clear` line still counts).
 */
export function replayFoundations(
  scenario: FoundationsScenario,
  env: EnvId,
  commands: readonly string[],
): TerminalState | null {
  let state: TerminalState = foundationsState(createInitialState(env), scenario);
  for (const raw of commands) {
    const typed = sanitise(raw.trim());
    if (!typed) continue;
    state = processCommand(state, typed, env).newState;
    if (JSON.stringify(state).length > REPLAY_LIMITS.maxStateChars) return null;
  }
  return state;
}
