/**
 * Account linking (phase 4, lot 2a, ADR-011): POST /api/lti/link.
 *
 * The page /app/lti sends the launch ticket with the signed-in user's own
 * Supabase JWT. The ticket is only half of the proof: the other half is the
 * __Host-tl_lti_bind cookie set by the launch in the same browser, HttpOnly,
 * so only this endpoint can read it. Both go to link_lti_account(), called as
 * the user (no service_role), which checks the signature again, with the Vault
 * copy of LTI_SECRET, the expiry, the registration and single use. That
 * function is safe on its own when called straight through PostgREST: keep
 * every check there, the endpoint only adds the cookie it alone can read.
 *
 * Every answer is a fixed JSON code; nothing from the database is echoed.
 */
import { BIND_COOKIE, bindHash, readCookie, readLaunchTicket, type LtiHttpResult } from './oidc';

export interface LinkDeps {
  origin: string;
  secret: string;
  supabaseUrl: string;
  anonKey: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export interface LinkRequest {
  origin: string | undefined;
  contentType: string | undefined;
  authorization: string | undefined;
  cookie: string | undefined;
  body: unknown;
}

export type LinkError =
  | 'bad_request'
  | 'signed_out'
  | 'browser_mismatch'
  | 'invalid_ticket'
  | 'expired'
  | 'ticket_used'
  | 'linked_elsewhere'
  | 'account_has_other_link'
  | 'platform_unavailable'
  | 'unavailable';

const STATUS: Record<LinkError, number> = {
  bad_request: 400,
  signed_out: 401,
  browser_mismatch: 403,
  invalid_ticket: 400,
  expired: 410,
  ticket_used: 409,
  linked_elsewhere: 409,
  account_has_other_link: 409,
  platform_unavailable: 403,
  unavailable: 503,
};

/** Codes of migration 050 passed through as is (`lti: not_configured` becomes `unavailable`). */
const DB_CODES = new Set<LinkError>([
  'signed_out', 'browser_mismatch', 'invalid_ticket', 'expired', 'ticket_used',
  'linked_elsewhere', 'account_has_other_link', 'platform_unavailable',
]);

/** Errors after which the ticket can never work: the bind cookie goes too. The page also drops
 * its copy on `browser_mismatch` (useLtiLink.ts): a relaunch is needed either way. */
const FINAL = new Set<LinkError>(['invalid_ticket', 'expired', 'ticket_used', 'platform_unavailable']);

const clearBind = `${BIND_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
const BEARER = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;
const BIND_VALUE = /^[A-Za-z0-9_-]{43}$/;

function json(status: number, data: Record<string, unknown>, clear = false): LtiHttpResult {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (clear) headers['Set-Cookie'] = clearBind;
  return { status, headers, body: JSON.stringify(data) };
}

function fail(code: LinkError): LtiHttpResult {
  return json(STATUS[code], { error: code }, FINAL.has(code));
}

interface LinkRow {
  platform_label: string;
  course_role: string;
  context_id: string | null;
  already_linked: boolean;
  taken_over: boolean;
}

function isLinkRow(v: unknown): v is LinkRow {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.platform_label === 'string' &&
    (r.course_role === 'instructor' || r.course_role === 'learner') &&
    (r.context_id === null || typeof r.context_id === 'string') &&
    typeof r.already_linked === 'boolean' &&
    typeof r.taken_over === 'boolean'
  );
}

/** `lti: <code>` from a PostgREST error body, or null. */
function dbCode(body: unknown): LinkError | null {
  if (!body || typeof body !== 'object') return null;
  const m = /^lti: ([a-z_]+)$/.exec(String((body as { message?: unknown }).message ?? ''));
  const code = m?.[1] as LinkError | undefined;
  return code && DB_CODES.has(code) ? code : null;
}

export async function handleLink(req: LinkRequest, deps: LinkDeps): Promise<LtiHttpResult> {
  if (deps.secret.length < 32) return fail('unavailable');
  // Same-origin only: the page is ours, a cross-site form never gets here.
  if (req.origin !== deps.origin) return fail('bad_request');
  if (!req.contentType || !req.contentType.toLowerCase().startsWith('application/json')) return fail('bad_request');

  const bearer = BEARER.exec(req.authorization ?? '');
  if (!bearer || bearer[1].length > 4096) return fail('signed_out');

  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? (req.body as Record<string, unknown>) : {};
  const ticket = typeof body.ticket === 'string' && body.ticket.length <= 4096 ? body.ticket : null;
  if (!ticket) return fail('bad_request');
  // Explicit only: moves a link held by another account (migration 052).
  const takeOver = body.takeOver === true;

  const bind = readCookie(req.cookie, BIND_COOKIE);
  if (!bind || !BIND_VALUE.test(bind)) return fail('browser_mismatch');

  // Cheap checks before the database (which checks everything again).
  const now = deps.now ? deps.now() : Date.now();
  const opened = readLaunchTicket(ticket, deps.secret, now);
  if (!opened) return fail('invalid_ticket');
  if (opened.bindHash !== bindHash(bind)) return fail('browser_mismatch');

  const fetchImpl = deps.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await fetchImpl(`${deps.supabaseUrl}/rest/v1/rpc/link_lti_account`, {
      method: 'POST',
      headers: {
        apikey: deps.anonKey,
        Authorization: `Bearer ${bearer[1]}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_ticket: ticket, p_bind: bind, p_take_over: takeOver }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    return fail('unavailable');
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401) return fail('signed_out');
    return fail(dbCode(data) ?? 'unavailable');
  }
  const row: unknown = Array.isArray(data) ? data[0] : data;
  if (!isLinkRow(row)) return fail('unavailable');
  return json(
    200,
    { linked: true, platform: row.platform_label, role: row.course_role, alreadyLinked: row.already_linked, takenOver: row.taken_over },
    true,
  );
}
