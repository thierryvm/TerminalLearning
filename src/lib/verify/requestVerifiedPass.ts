/**
 * Asks the server to certify a lesson the learner just passed (ADR-010, brique 2b).
 *
 * The server replays the transcript of ONE terminal session in a fresh
 * simulator (api/verify-lesson.ts) and, if the exercise completes, marks the
 * lesson verified in the learner's progress. The lesson itself is already
 * validated on the client: this only adds the server's proof, so every
 * failure here is silent for the learning flow.
 */
export type VerifiedPassOutcome = 'verified' | 'not-verified' | 'unavailable' | 'skipped';

export interface VerifiedPassRequest {
  lessonKey: string;
  env: string;
  commands: readonly string[];
  /** The learner's name in the terminal: the commands may name `/home/<account>`. */
  account?: string;
}

/** Same bounds as api/verify-lesson.ts: anything larger would be refused anyway. */
export const VERIFY_LIMITS = { maxCommands: 200, maxCommandLength: 500 } as const;

const SERVER_ENVS = new Set(['linux', 'macos', 'windows']);

export async function requestVerifiedPass(
  accessToken: string,
  { lessonKey, env, commands, account }: VerifiedPassRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<VerifiedPassOutcome> {
  if (
    !SERVER_ENVS.has(env) ||
    commands.length === 0 ||
    commands.length > VERIFY_LIMITS.maxCommands ||
    commands.some((c) => c.length > VERIFY_LIMITS.maxCommandLength)
  ) {
    return 'skipped';
  }
  try {
    const res = await fetchImpl('/api/verify-lesson', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ lessonKey, env, commands, account }),
    });
    if (!res.ok) return 'unavailable';
    const body = (await res.json()) as { verified?: unknown };
    return body.verified === true ? 'verified' : 'not-verified';
  } catch {
    return 'unavailable';
  }
}
