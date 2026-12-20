/**
 * The exam in progress survives a page reload (bug reported by @thierry,
 * 20/12/2026: a refresh lost the site and every command typed).
 *
 * Kept in sessionStorage, for this tab only: the attempt, the system, the
 * commands typed, the failed hand-ins and when the visit started (the help
 * unlocks on time). The terminal is rebuilt by replaying the commands, the
 * same replay the server runs, so nothing here can make a pass easier.
 */
import { REPLAY_LIMITS } from '@/lib/verify/replayExercise';

export interface ExamSession {
  attempt: number;
  env: string;
  commands: string[];
  failures: number;
  startedAt: number;
}

const KEY = 'tl-exam-session';

function storageKey(examId: string, owner: string): string {
  return `${KEY}:${examId}:${owner}`;
}

export function readExamSession(examId: string, owner: string): ExamSession | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey(examId, owner));
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== 'object') return null;
    const o = v as Record<string, unknown>;
    const commands = Array.isArray(o.commands)
      ? o.commands.filter((c): c is string => typeof c === 'string' && c.length <= REPLAY_LIMITS.maxCommandLength)
      : [];
    if (
      !Number.isInteger(o.attempt) ||
      typeof o.env !== 'string' ||
      !Number.isInteger(o.failures) ||
      typeof o.startedAt !== 'number' ||
      commands.length > REPLAY_LIMITS.maxCommands
    ) {
      return null;
    }
    return {
      attempt: o.attempt as number,
      env: o.env,
      commands,
      failures: Math.max(0, o.failures as number),
      startedAt: o.startedAt,
    };
  } catch {
    return null;
  }
}

export function writeExamSession(examId: string, owner: string, session: ExamSession): void {
  try {
    window.sessionStorage.setItem(storageKey(examId, owner), JSON.stringify(session));
  } catch {
    // Private browsing or full storage: the exam simply does not survive a reload.
  }
}
