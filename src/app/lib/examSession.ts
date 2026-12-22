/**
 * The exam in progress survives a page reload and a return days later (bug
 * and request from @thierry, 20/12/2026: a refresh lost the site; coming back
 * after a break, you want to find your site and where you stood).
 *
 * Kept in localStorage, per account, for 30 days after the last command: the
 * attempt, the system, the commands typed, the failed hand-ins and when the
 * visit started (the help unlocks on time). Listed in /privacy §5. The terminal is rebuilt by replaying the commands, the
 * same replay the server runs, so nothing here can make a pass easier.
 */
import { isAccountName } from '@/app/data/commands/account';
import { REPLAY_LIMITS } from '@/lib/verify/replayExercise';

export interface ExamSession {
  attempt: number;
  env: string;
  commands: string[];
  /** The name the commands were typed under (`/home/<account>`); absent: `user`. */
  account?: string;
  failures: number;
  startedAt: number;
  /** Last save, to forget an exam left alone for too long. */
  savedAt?: number;
}

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const KEY = 'tl-exam-session';

function storageKey(examId: string, owner: string): string {
  return `${KEY}:${examId}:${owner}`;
}

export function readExamSession(examId: string, owner: string): ExamSession | null {
  try {
    const raw = window.localStorage.getItem(storageKey(examId, owner));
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
      commands.length > REPLAY_LIMITS.maxCommands ||
      (typeof o.savedAt === 'number' && Date.now() - o.savedAt > MAX_AGE_MS)
    ) {
      return null;
    }
    return {
      attempt: o.attempt as number,
      env: o.env,
      commands,
      ...(isAccountName(o.account) && { account: o.account }),
      failures: Math.max(0, o.failures as number),
      startedAt: o.startedAt,
      savedAt: typeof o.savedAt === 'number' ? o.savedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function writeExamSession(examId: string, owner: string, session: ExamSession): void {
  try {
    window.localStorage.setItem(storageKey(examId, owner), JSON.stringify({ ...session, savedAt: Date.now() }));
  } catch {
    // Private browsing or full storage: the exam simply does not survive a reload.
  }
}
