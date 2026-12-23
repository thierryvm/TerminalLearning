/**
 * Hands an épreuve to the server (api/verify-lesson.ts, exam branch). The
 * server draws the same scenario from the caller's id and the attempt number,
 * replays the commands, and records the pass in career_exam_results
 * (migration 045). The browser's own grade never validates a level.
 */
import { VERIFY_LIMITS } from './requestVerifiedPass';

export type ExamPassOutcome = 'verified' | 'not-verified' | 'unavailable';

export interface ExamPassRequest {
  examId: string;
  attempt: number;
  env: string;
  commands: readonly string[];
  /** The learner's name in the terminal: the commands may name `/home/<account>`. */
  account?: string;
}

export async function requestExamPass(
  accessToken: string,
  { examId, attempt, env, commands, account }: ExamPassRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<ExamPassOutcome> {
  // Only the last commands fit: the grade reads the final state, so a
  // transcript cut at the front would replay another state. Refuse instead.
  if (commands.length === 0 || commands.length > VERIFY_LIMITS.maxCommands) return 'not-verified';
  if (commands.some((c) => c.length > VERIFY_LIMITS.maxCommandLength)) return 'not-verified';
  try {
    const res = await fetchImpl('/api/verify-lesson', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ examId, attempt, env, commands, account }),
    });
    // A refused body (400, 413) will be refused again: retrying is pointless.
    if (res.status === 400 || res.status === 413) return 'not-verified';
    if (!res.ok) return 'unavailable';
    const body = (await res.json()) as { verified?: unknown };
    return body.verified === true ? 'verified' : 'not-verified';
  } catch {
    return 'unavailable';
  }
}
