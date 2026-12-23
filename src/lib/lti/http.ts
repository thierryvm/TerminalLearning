/**
 * HTTP glue of the LTI endpoints (phase 4, ADR-011), bundled with the OIDC
 * flow and jose into api/_lti/lti-core.mjs by scripts/build-verify-worker.mjs.
 * api/lti/login.ts, launch.ts and link.ts only gate on LTI_ENABLED and load
 * this file (Vercel's Node bundler does not follow cross-file .ts imports).
 *
 * Environment (server only): LTI_SECRET (≥ 32 characters, never logged),
 * VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (public, as in verify-lesson).
 * No service_role key.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

import { readToolKey, toolJwks } from './ags';
import { handleLink } from './link';
import { handleLaunch, handleLogin, platformFinder, type LtiDeps, type LtiHttpResult } from './oidc';

const ORIGIN = 'https://terminallearning.dev';

// Per-IP sliding window, same policy as before (THI-135): 50 requests a minute.
const RATE = { max: 50, windowMs: 60_000 };
const hits = new Map<string, number[]>();
let lastSweep = Date.now();

function rateLimited(ip: string, now: number): boolean {
  if (now - lastSweep > 5 * RATE.windowMs) {
    lastSweep = now;
    for (const [k, v] of hits) if (v.every((t) => now - t >= RATE.windowMs)) hits.delete(k);
  }
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE.windowMs);
  const limited = recent.length >= RATE.max;
  if (!limited) recent.push(now);
  hits.set(ip, recent);
  return limited;
}

function clientIp(req: IncomingMessage): string {
  const v = req.headers['x-vercel-forwarded-for'];
  const first = Array.isArray(v) ? v[0] : v;
  return first ? first.split(',')[0].trim() : 'unknown';
}

type Req = IncomingMessage & { query?: Record<string, string | string[]>; body?: unknown };
type Res = ServerResponse;

function send(res: Res, r: LtiHttpResult): void {
  for (const [k, v] of Object.entries(r.headers)) res.setHeader(k, v);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.statusCode = r.status;
  res.end(r.body ?? '');
}

/** One value per key: a repeated parameter is refused downstream (not a string). */
function fields(source: unknown): Record<string, unknown> {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  return source as Record<string, unknown>;
}

function deps(): LtiDeps | null {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const secret = process.env.LTI_SECRET;
  if (!supabaseUrl || !anonKey || !secret) return null;
  return { origin: ORIGIN, secret, findPlatform: platformFinder(supabaseUrl, anonKey) };
}

const UNAVAILABLE: LtiHttpResult = {
  status: 503,
  headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  body: 'LTI indisponible. / LTI unavailable.',
};

/** Any unexpected failure answers a fixed 503, never a stack trace. */
async function settle(run: () => Promise<LtiHttpResult>): Promise<LtiHttpResult> {
  try {
    return await run();
  } catch {
    return UNAVAILABLE;
  }
}

function guard(req: Req, res: Res, methods: readonly string[]): boolean {
  if (rateLimited(clientIp(req), Date.now())) {
    send(res, { status: 429, headers: { 'Retry-After': '60', 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, body: 'Too Many Requests' });
    return false;
  }
  if (!methods.includes(req.method ?? '')) {
    res.setHeader('Allow', methods.join(', '));
    send(res, { status: 405, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, body: 'Method Not Allowed' });
    return false;
  }
  return true;
}

const BAD_BODY: LtiHttpResult = {
  status: 400,
  headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  body: 'Requête invalide. / Bad request.',
};

/** Vercel parses the body lazily and throws on malformed JSON: that is the caller's error (400), not an outage. */
function readBody(req: Req): { ok: true; body: unknown } | { ok: false } {
  try {
    return { ok: true, body: req.body };
  } catch {
    return { ok: false };
  }
}

/** OIDC login initiation: GET (query) or POST (form), per LTI 1.3. */
export async function serveLogin(req: Req, res: Res): Promise<void> {
  if (!guard(req, res, ['GET', 'POST'])) return;
  const d = deps();
  if (!d) return send(res, UNAVAILABLE);
  let input: unknown = req.query;
  if (req.method === 'POST') {
    const read = readBody(req);
    if (!read.ok) return send(res, BAD_BODY);
    input = read.body;
  }
  send(res, await settle(() => handleLogin(fields(input), d)));
}

/** Launch: the platform form-posts id_token + state. */
export async function serveLaunch(req: Req, res: Res): Promise<void> {
  if (!guard(req, res, ['POST'])) return;
  const d = deps();
  if (!d) return send(res, UNAVAILABLE);
  const read = readBody(req);
  if (!read.ok) return send(res, BAD_BODY);
  const cookie = req.headers.cookie;
  send(res, await settle(() => handleLaunch(fields(read.body), typeof cookie === 'string' ? cookie : undefined, d)));
}

const header = (v: string | string[] | undefined): string | undefined => (typeof v === 'string' ? v : undefined);

/** Account linking: the page /app/lti posts the ticket with the user's JWT. */
export async function serveLink(req: Req, res: Res): Promise<void> {
  if (!guard(req, res, ['POST'])) return;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const secret = process.env.LTI_SECRET;
  if (!supabaseUrl || !anonKey || !secret) return send(res, UNAVAILABLE);
  const read = readBody(req);
  if (!read.ok) return send(res, BAD_BODY);
  send(
    res,
    await settle(() =>
      handleLink(
        {
          origin: header(req.headers.origin),
          contentType: header(req.headers['content-type']),
          authorization: header(req.headers.authorization),
          cookie: header(req.headers.cookie),
          body: read.body,
        },
        { origin: ORIGIN, secret, supabaseUrl, anonKey },
      ),
    ),
  );
}

/** The tool's public key set (GET /api/lti/jwks): Moodle reads it to verify the grade-service assertion. */
export async function serveJwks(req: Req, res: Res): Promise<void> {
  if (!guard(req, res, ['GET'])) return;
  const pem = readToolKey(process.env.LTI_TOOL_PRIVATE_KEY);
  const jwks = pem ? await toolJwks(pem) : null;
  if (!jwks) return send(res, UNAVAILABLE);
  send(res, {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
    body: JSON.stringify(jwks),
  });
}
