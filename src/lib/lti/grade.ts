/**
 * LTI grade passback, phase 4 lot 3b (ADR-011).
 *
 * Called by api/verify-lesson right after the server has recorded a verified
 * lesson. With the learner's own JWT it asks the database for the gradebook
 * lines of the learner's linked Moodle accounts and for the lessons the server
 * has verified (my_lti_grade_targets, migration 056), then sends one score per
 * line: verified lessons / all lessons of the course. Nothing comes from the
 * browser: not the score, not the Moodle identity, not the URLs.
 *
 * Bundled by scripts/build-verify-worker.mjs into api/_lti/lti-grade.mjs and
 * loaded only when LTI_ENABLED is 'true' and the tool key is set. It never
 * throws: a failure leaves the lesson verified and the Moodle grade unchanged.
 */
import { curriculum } from '@/app/data/curriculum';
import { currentLessonKey } from '@/app/data/movedLessons';

import { sendScore, type AgsResult, type ResolveHost } from './ags';

const RPC_TIMEOUT_MS = 3000;
const MAX_TARGETS = 2;

/** Every lesson key of the course, `${moduleId}/${lessonId}` (same count as the teacher's class page). */
export const LESSON_KEYS: ReadonlySet<string> = new Set(
  curriculum.flatMap((m) => m.lessons.map((l) => `${m.id}/${l.id}`)),
);

export interface GradeDeps {
  supabaseUrl: string;
  anonKey: string;
  /** The learner's Supabase JWT, already checked by the caller. */
  token: string;
  privateKeyPem: string;
  fetchImpl?: typeof fetch;
  resolveHost?: ResolveHost;
  now?: number;
  /** The caller's time budget: aborts every call still running. */
  signal?: AbortSignal;
}

interface TargetRow {
  issuer: string;
  client_id: string;
  auth_token_url: string;
  lineitem_url: string;
  lti_sub: string;
}

function isTargetRow(v: unknown): v is TargetRow {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return ['issuer', 'client_id', 'auth_token_url', 'lineitem_url', 'lti_sub'].every((k) => typeof r[k] === 'string');
}

/**
 * Verified lessons of the course among `verified` (unknown or duplicate keys do
 * not count). A lesson verified before it changed module keeps its point.
 */
export function scoreFrom(verified: readonly unknown[]): { given: number; maximum: number; completed: boolean } {
  const done = new Set(verified.filter((k): k is string => typeof k === 'string').map(currentLessonKey).filter((k) => LESSON_KEYS.has(k)));
  return { given: done.size, maximum: LESSON_KEYS.size, completed: done.size === LESSON_KEYS.size };
}

/** Sends the learner's score to each linked gradebook line. Returns one result per line tried. */
export async function sendLtiGrades(deps: GradeDeps): Promise<AgsResult[]> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  // Taken before the read: of two sends racing, the one that read fewer verified
  // lessons carries the earlier timestamp, so Moodle keeps the higher score.
  const now = deps.now ?? Date.now();
  let body: unknown;
  try {
    const res = await fetchImpl(`${deps.supabaseUrl}/rest/v1/rpc/my_lti_grade_targets`, {
      method: 'POST',
      redirect: 'error',
      signal: deps.signal ? AbortSignal.any([deps.signal, AbortSignal.timeout(RPC_TIMEOUT_MS)]) : AbortSignal.timeout(RPC_TIMEOUT_MS),
      headers: {
        apikey: deps.anonKey,
        Authorization: `Bearer ${deps.token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: '{}',
    });
    if (!res.ok) return [];
    body = await res.json();
  } catch {
    return [];
  }
  if (!body || typeof body !== 'object') return [];
  const { targets, verified } = body as { targets?: unknown; verified?: unknown };
  if (!Array.isArray(targets) || !Array.isArray(verified)) return [];

  const score = scoreFrom(verified);
  const rows = targets.filter(isTargetRow).slice(0, MAX_TARGETS);
  // One line at a time: a learner has one or two Moodle activities, and the
  // calls share the request's time budget.
  const results: AgsResult[] = [];
  for (const row of rows) {
    results.push(
      await sendScore(
        { issuer: row.issuer, clientId: row.client_id, tokenUrl: row.auth_token_url, lineitemUrl: row.lineitem_url, userId: row.lti_sub },
        score,
        { privateKeyPem: deps.privateKeyPem, fetchImpl, resolveHost: deps.resolveHost, now, signal: deps.signal },
      ),
    );
  }
  // Fixed words only: never a URL, a Moodle id or a token.
  for (const r of results) if (!r.ok) console.warn(`[lti-grade] not sent: ${r.reason}`);
  return results;
}
