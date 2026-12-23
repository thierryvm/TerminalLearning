/**
 * LTI 1.3 OIDC flow (Espace enseignement, phase 4, lot 1 — ADR-011).
 *
 *   Moodle ──(1) login initiation──▶ /api/lti/login
 *          ◀─(2) 302 to the platform's auth URL, with state + nonce,
 *                and a signed, short-lived state cookie
 *   Moodle ──(3) form_post id_token + state──▶ /api/lti/launch
 *          ◀─(4) 303 to /app/lti#ticket=… (signed launch ticket)
 *
 * Everything here is pure (no env, no network): the endpoints pass the secret,
 * the platform lookup and the clock in, so the whole flow is tested against a
 * fake platform (src/test/lti-oidc.test.ts).
 *
 * Security:
 * - The platform (issuer, client_id, auth URL, JWKS URL, deployments) always
 *   comes from the registry (migration 046), never from the request.
 * - State cookie: HMAC-SHA256 with LTI_SECRET, 10 minutes, HttpOnly, Secure,
 *   SameSite=None (the launch is a cross-site form post), Partitioned (works
 *   inside a Moodle iframe once third-party cookies are gone). Its name carries
 *   the state, so two launches in two tabs do not overwrite each other. It is
 *   cleared at launch: one state, one launch.
 * - The id_token nonce must be the one in that cookie (verifyJwt): a token
 *   stolen from one browser is refused in any other.
 * - Nothing from the request is echoed in an error; errors are fixed strings.
 * - The launch ticket goes in the URL fragment (never sent to a server, never
 *   in logs or Referer). It lives 10 minutes (time to sign in), carries no name, email or course
 *   title, has a random id (single use is enforced by the linking RPC, lot 2)
 *   and is bound to this browser: the 303 sets an HttpOnly first-party cookie
 *   whose hash is in the ticket, so a ticket link sent to someone else cannot
 *   link the sender's Moodle account to the victim's account (forced linking).
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { verifyJwt, type LtiPlatform } from './verifyJwt';
import { LtiVerifyException } from './types';
import type { NonceStore } from './nonceStore';

type JwksResolver = NonNullable<Parameters<typeof verifyJwt>[1]['jwksResolver']>;

/** How long a login may take before its launch comes back (state cookie, ticket). */
export const STATE_TTL_MS = 10 * 60_000;
/** Long enough to sign in to Terminal Learning before linking (single use in base). */
export const TICKET_TTL_MS = 10 * 60_000;
export const BIND_COOKIE = '__Host-tl_lti_bind';
export const LAUNCH_PATH = '/api/lti/launch';
export const TICKET_PAGE_PATH = '/app/lti';
const COOKIE_PREFIX = '__Secure-tl_lti_';
const MIN_SECRET_LENGTH = 32;

const MAX = { iss: 255, clientId: 255, loginHint: 2048, messageHint: 4096, deploymentId: 255, target: 2048, idToken: 16_384, state: 64 };

export interface LtiHttpResult {
  status: number;
  headers: Record<string, string | string[]>;
  body?: string;
}

export interface LtiDeps {
  /** Origin of Terminal Learning, e.g. https://terminallearning.dev */
  origin: string;
  /** LTI_SECRET (≥ 32 characters). */
  secret: string;
  /** Reads one enabled platform from the registry (RPC lti_platform_config). */
  findPlatform: (issuer: string, clientId: string | null) => Promise<LtiPlatform | null>;
  now?: () => number;
  random?: (bytes: number) => Buffer;
  /** Tests only. */
  jwksResolver?: JwksResolver;
  nonceStore?: NonceStore;
}

// ─── Small helpers ───────────────────────────────────────────────────────────

const b64url = (buf: Buffer | string): string => Buffer.from(buf).toString('base64url');

function sign(kind: string, payload: string, secret: string): string {
  return createHmac('sha256', secret).update(`${kind}|${payload}`).digest('base64url');
}

function sameMac(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Reads `<payload>.<mac>` signed for `kind`; null when anything is off. */
function openSigned(kind: string, value: string, secret: string): Record<string, unknown> | null {
  const dot = value.indexOf('.');
  if (dot <= 0 || dot !== value.lastIndexOf('.')) return null;
  const payload = value.slice(0, dot);
  if (!sameMac(value.slice(dot + 1), sign(kind, payload, secret))) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function seal(kind: string, data: Record<string, unknown>, secret: string): string {
  const payload = b64url(JSON.stringify(data));
  return `${payload}.${sign(kind, payload, secret)}`;
}

const str = (v: unknown, max: number): string | null =>
  typeof v === 'string' && v.length > 0 && v.length <= max ? v : null;

function refused(status: number, text: string, extra: Record<string, string | string[]> = {}): LtiHttpResult {
  return {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
    body: text,
  };
}

const LOGIN_REFUSED = 'Lancement LTI refusé. / LTI launch refused.';
const LAUNCH_REFUSED =
  'Lancement LTI refusé : relancez l’activité depuis Moodle. / LTI launch refused: start the activity again from Moodle.';

function secretUsable(secret: string): boolean {
  return typeof secret === 'string' && secret.length >= MIN_SECRET_LENGTH;
}

const STATE_FORMAT = /^[A-Za-z0-9_-]{43}$/;

export function stateCookieName(state: string): string {
  return `${COOKIE_PREFIX}${state.slice(0, 22)}`;
}

function cookie(name: string, value: string, maxAgeSec: number): string {
  return `${name}=${value}; Path=${LAUNCH_PATH}; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

function sameOrigin(url: string, origin: string): boolean {
  try {
    return new URL(url).origin === origin;
  } catch {
    return false;
  }
}

// ─── (1)→(2) Login initiation ────────────────────────────────────────────────

export async function handleLogin(
  params: Record<string, unknown>,
  deps: LtiDeps,
): Promise<LtiHttpResult> {
  if (!secretUsable(deps.secret)) return refused(503, 'LTI indisponible. / LTI unavailable.');

  const iss = str(params.iss, MAX.iss);
  const loginHint = str(params.login_hint, MAX.loginHint);
  const target = str(params.target_link_uri, MAX.target);
  const clientIdParam = params.client_id === undefined ? null : str(params.client_id, MAX.clientId);
  const messageHint = params.lti_message_hint === undefined ? null : str(params.lti_message_hint, MAX.messageHint);
  const deploymentParam =
    params.lti_deployment_id === undefined ? null : str(params.lti_deployment_id, MAX.deploymentId);

  if (
    !iss || !loginHint || !target ||
    (params.client_id !== undefined && !clientIdParam) ||
    (params.lti_message_hint !== undefined && !messageHint) ||
    (params.lti_deployment_id !== undefined && !deploymentParam) ||
    !sameOrigin(target, deps.origin)
  ) {
    return refused(400, LOGIN_REFUSED);
  }

  const platform = await deps.findPlatform(iss, clientIdParam);
  if (!platform || (deploymentParam !== null && !platform.deploymentIds.includes(deploymentParam))) {
    return refused(400, LOGIN_REFUSED);
  }

  let authUrl: URL;
  try {
    authUrl = new URL(platform.authLoginUrl);
  } catch {
    return refused(400, LOGIN_REFUSED);
  }
  if (authUrl.protocol !== 'https:') return refused(400, LOGIN_REFUSED);

  const random = deps.random ?? randomBytes;
  const now = (deps.now ?? Date.now)();
  const state = b64url(random(32));
  const nonce = b64url(random(32));

  const q = authUrl.searchParams;
  q.set('scope', 'openid');
  q.set('response_type', 'id_token');
  q.set('response_mode', 'form_post');
  q.set('prompt', 'none');
  q.set('client_id', platform.clientId);
  q.set('redirect_uri', `${deps.origin}${LAUNCH_PATH}`);
  q.set('login_hint', loginHint);
  q.set('state', state);
  q.set('nonce', nonce);
  if (messageHint) q.set('lti_message_hint', messageHint);

  const value = seal('lti-state', { s: state, n: nonce, i: platform.issuer, c: platform.clientId, e: now + STATE_TTL_MS }, deps.secret);

  return {
    status: 302,
    headers: {
      Location: authUrl.toString(),
      'Cache-Control': 'no-store',
      'Set-Cookie': cookie(stateCookieName(state), value, STATE_TTL_MS / 1000),
    },
  };
}

// ─── (3)→(4) Launch ──────────────────────────────────────────────────────────

export type LtiCourseRole = 'instructor' | 'learner';

/**
 * Instructor of THIS course (context membership role) or learner. A school-wide
 * role (institution/person#Instructor) does not make someone the teacher of a
 * course they only attend, nor of a colleague's.
 */
export function courseRole(roles: readonly string[]): LtiCourseRole {
  const instructor = roles.some(
    (r) =>
      r === 'http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor' ||
      r.startsWith('http://purl.imsglobal.org/vocab/lis/v2/membership/Instructor#'),
  );
  return instructor ? 'instructor' : 'learner';
}

export interface LtiLaunchTicket {
  /** Random ticket id, consumed once by the linking RPC (lot 2). */
  id: string;
  platformId: string;
  /** sha256 (base64url) of the browser-binding cookie value. */
  bindHash: string;
  iss: string;
  clientId: string;
  deploymentId: string;
  sub: string;
  role: LtiCourseRole;
  contextId: string | null;
  resourceLinkId: string | null;
  agsLineitem: string | null;
  expiresAt: number;
}

export function bindHash(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

export async function handleLaunch(
  form: Record<string, unknown>,
  cookieHeader: string | undefined,
  deps: LtiDeps,
): Promise<LtiHttpResult> {
  if (!secretUsable(deps.secret)) return refused(503, 'LTI indisponible. / LTI unavailable.');

  const idToken = str(form.id_token, MAX.idToken);
  const state = str(form.state, MAX.state);
  // The state names the cookie: only what /api/lti/login could have issued.
  if (!idToken || !state || !STATE_FORMAT.test(state)) return refused(400, LAUNCH_REFUSED);

  const name = stateCookieName(state);
  const clear = cookie(name, '', 0);
  const raw = readCookie(cookieHeader, name);
  const now = (deps.now ?? Date.now)();
  const saved = raw ? openSigned('lti-state', raw, deps.secret) : null;
  if (
    !saved ||
    typeof saved.s !== 'string' || !sameMac(saved.s, state) ||
    typeof saved.n !== 'string' || typeof saved.i !== 'string' || typeof saved.c !== 'string' ||
    typeof saved.e !== 'number' || saved.e < now
  ) {
    return refused(400, LAUNCH_REFUSED, { 'Set-Cookie': clear });
  }

  const platform = await deps.findPlatform(saved.i, saved.c);
  if (!platform) return refused(400, LAUNCH_REFUSED, { 'Set-Cookie': clear });

  let launch;
  try {
    launch = await verifyJwt(idToken, {
      platform,
      expectedNonce: saved.n,
      allowedOrigin: deps.origin,
      jwksResolver: deps.jwksResolver,
      nonceStore: deps.nonceStore,
      now,
    });
  } catch (err) {
    if (err instanceof LtiVerifyException) return refused(400, LAUNCH_REFUSED, { 'Set-Cookie': clear });
    throw err;
  }

  const random = deps.random ?? randomBytes;
  const bind = b64url(random(32));
  const fields = (withGrades: boolean) => seal(
    'lti-ticket',
    {
      v: 1,
      j: b64url(random(16)),
      p: platform.id,
      b: bindHash(bind),
      i: launch.iss,
      c: platform.clientId,
      d: launch.deploymentId,
      u: launch.sub,
      r: courseRole(launch.roles),
      x: launch.contextId,
      l: launch.resourceLinkId,
      g: withGrades ? launch.agsLineitem : null,
      e: now + TICKET_TTL_MS,
    },
    deps.secret,
  );
  // The gradebook line is optional: drop it rather than make the ticket too long to link.
  const full = fields(true);
  const ticket = full.length <= 4096 ? full : fields(false);

  return {
    status: 303,
    headers: {
      Location: `${deps.origin}${TICKET_PAGE_PATH}#ticket=${ticket}`,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': [
        clear,
        `${BIND_COOKIE}=${bind}; Path=/; Max-Age=${TICKET_TTL_MS / 1000}; HttpOnly; Secure; SameSite=Lax`,
      ],
    },
  };
}

/** Opens a launch ticket (lot 2: account linking). Null when forged or expired. */
export function readLaunchTicket(ticket: string, secret: string, now: number = Date.now()): LtiLaunchTicket | null {
  if (!secretUsable(secret) || typeof ticket !== 'string' || ticket.length > 8192) return null;
  const t = openSigned('lti-ticket', ticket, secret);
  if (!t || t.v !== 1 || typeof t.e !== 'number' || t.e < now) return null;
  const s = (v: unknown): string | null => (typeof v === 'string' ? v : null);
  const id = s(t.j), platformId = s(t.p), hash = s(t.b);
  const iss = s(t.i), clientId = s(t.c), deploymentId = s(t.d), sub = s(t.u);
  if (!id || !platformId || !hash || !iss || !clientId || !deploymentId || !sub) return null;
  if (t.r !== 'instructor' && t.r !== 'learner') return null;
  return {
    id, platformId, bindHash: hash,
    iss, clientId, deploymentId, sub,
    role: t.r,
    contextId: s(t.x),
    resourceLinkId: s(t.l),
    agsLineitem: s(t.g),
    expiresAt: t.e,
  };
}

// ─── Registry lookup (RPC lti_platform_config, anon key) ─────────────────────

export function platformFinder(
  supabaseUrl: string,
  anonKey: string,
  fetchImpl: typeof fetch = fetch,
): LtiDeps['findPlatform'] {
  return async (issuer, clientId) => {
    let res: Response;
    try {
      res = await fetchImpl(`${supabaseUrl}/rest/v1/rpc/lti_platform_config`, {
        method: 'POST',
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_issuer: issuer, p_client_id: clientId }),
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      return null;
    }
    if (!res.ok) return null;
    const rows: unknown = await res.json().catch(() => null);
    const row = Array.isArray(rows) && rows.length === 1 ? (rows[0] as Record<string, unknown>) : null;
    if (
      !row ||
      typeof row.id !== 'string' || typeof row.issuer !== 'string' || typeof row.client_id !== 'string' ||
      typeof row.auth_login_url !== 'string' || typeof row.jwks_url !== 'string' ||
      !Array.isArray(row.deployment_ids) || !row.deployment_ids.every((d) => typeof d === 'string')
    ) {
      return null;
    }
    return {
      id: row.id,
      issuer: row.issuer,
      clientId: row.client_id,
      authLoginUrl: row.auth_login_url,
      jwksUrl: row.jwks_url,
      deploymentIds: row.deployment_ids as string[],
    };
  };
}
