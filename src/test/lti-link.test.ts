/**
 * POST /api/lti/link (phase 4, lot 2a): the endpoint only forwards a ticket
 * that is signed, unexpired and opened in the browser that got the launch,
 * with the user's own JWT, and answers fixed codes.
 */
import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

import { handleLink, type LinkDeps, type LinkRequest } from '../lib/lti/link';

const ORIGIN = 'https://terminallearning.dev';
const SECRET = 'x'.repeat(40);
const NOW = 1_800_000_000_000;
const BIND = 'B'.repeat(43);
const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1In0.c2lnbmF0dXJl';

const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64url');

/** The format of oidc.ts seal('lti-ticket', …): payload.mac, both base64url. */
function ticket(over: Record<string, unknown> = {}, secret = SECRET): string {
  const payload = b64(JSON.stringify({
    v: 1, j: 'j'.repeat(22), p: '11111111-0000-0000-0000-000000000001',
    b: createHash('sha256').update(BIND).digest('base64url'),
    i: 'https://moodle.a.be', c: 'clientA', d: '1', u: 'moodle-42', r: 'learner',
    x: 'course-7', l: 'res-1', e: NOW + 60_000, ...over,
  }));
  return `${payload}.${createHmac('sha256', secret).update(`lti-ticket|${payload}`).digest('base64url')}`;
}

function request(over: Partial<LinkRequest> = {}): LinkRequest {
  return {
    origin: ORIGIN,
    contentType: 'application/json',
    authorization: `Bearer ${JWT}`,
    cookie: `other=1; __Host-tl_lti_bind=${BIND}`,
    body: { ticket: ticket() },
    ...over,
  };
}

function deps(fetchImpl: LinkDeps['fetchImpl']): LinkDeps {
  return { origin: ORIGIN, secret: SECRET, supabaseUrl: 'https://db.example', anonKey: 'anon', fetchImpl, now: () => NOW };
}

const reply = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

const ROW = [{ platform_label: 'Moodle A', course_role: 'learner', context_id: 'course-7', already_linked: false, taken_over: false }];

describe('handleLink', () => {
  it('forwards ticket and bind value with the user JWT, and clears the bind cookie', async () => {
    const f = reply(200, ROW);
    const r = await handleLink(request(), deps(f));
    expect(r.status).toBe(200);
    expect(JSON.parse(r.body ?? '')).toEqual({ linked: true, platform: 'Moodle A', role: 'learner', alreadyLinked: false, takenOver: false });
    expect(r.headers['Set-Cookie']).toMatch(/^__Host-tl_lti_bind=; Path=\/; Max-Age=0;/);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://db.example/rest/v1/rpc/link_lti_account');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${JWT}`);
    expect(headers.apikey).toBe('anon');
    expect(JSON.parse(String(init.body))).toEqual({ p_ticket: ticket(), p_bind: BIND, p_take_over: false });
  });

  it('asks the database to move a link only when the page says so explicitly', async () => {
    for (const [takeOver, expected] of [[true, true], ['true', false], [1, false]] as const) {
      const f = reply(200, [{ ...ROW[0], taken_over: expected }]);
      await handleLink(request({ body: { ticket: ticket(), takeOver } }), deps(f));
      const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
      expect(JSON.parse(String(init.body)).p_take_over).toBe(expected);
    }
  });

  it('keeps the bind cookie after linked_elsewhere, so the owner can take the link back', async () => {
    const r = await handleLink(request(), deps(reply(400, { message: 'lti: linked_elsewhere' })));
    expect(r.status).toBe(409);
    expect(r.headers['Set-Cookie']).toBeUndefined();
  });

  it('refuses before the database: other origin, no JSON, no JWT, no ticket', async () => {
    const f = reply(200, ROW);
    expect((await handleLink(request({ origin: 'https://evil.example' }), deps(f))).status).toBe(400);
    expect((await handleLink(request({ origin: undefined }), deps(f))).status).toBe(400);
    expect((await handleLink(request({ contentType: 'text/plain' }), deps(f))).status).toBe(400);
    expect((await handleLink(request({ authorization: undefined }), deps(f))).status).toBe(401);
    expect((await handleLink(request({ authorization: 'Bearer nope' }), deps(f))).status).toBe(401);
    expect((await handleLink(request({ body: {} }), deps(f))).status).toBe(400);
    expect((await handleLink(request({ body: ['x'] }), deps(f))).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it('refuses a ticket opened in another browser (no or wrong bind cookie)', async () => {
    const f = reply(200, ROW);
    expect(JSON.parse((await handleLink(request({ cookie: undefined }), deps(f))).body ?? '').error).toBe('browser_mismatch');
    const other = await handleLink(request({ cookie: `__Host-tl_lti_bind=${'C'.repeat(43)}` }), deps(f));
    expect(other.status).toBe(403);
    expect(JSON.parse(other.body ?? '').error).toBe('browser_mismatch');
    expect(f).not.toHaveBeenCalled();
  });

  it('refuses a forged or expired ticket and clears the bind cookie', async () => {
    const f = reply(200, ROW);
    const forged = await handleLink(request({ body: { ticket: ticket({}, 'y'.repeat(40)) } }), deps(f));
    expect(forged.status).toBe(400);
    expect(forged.headers['Set-Cookie']).toMatch(/Max-Age=0/);
    expect((await handleLink(request({ body: { ticket: ticket({ e: NOW - 1 }) } }), deps(f))).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it('maps the database refusals to fixed codes', async () => {
    const cases: [number, string, number, string][] = [
      [400, 'lti: linked_elsewhere', 409, 'linked_elsewhere'],
      [400, 'lti: ticket_used', 409, 'ticket_used'],
      [400, 'lti: account_has_other_link', 409, 'account_has_other_link'],
      [403, 'lti: platform_unavailable', 403, 'platform_unavailable'],
      [401, 'JWT expired', 401, 'signed_out'],
      [400, 'something else: secret detail', 503, 'unavailable'],
    ];
    for (const [dbStatus, message, status, code] of cases) {
      const r = await handleLink(request(), deps(reply(dbStatus, { code: 'X', message })));
      expect(r.status).toBe(status);
      expect(r.body).toBe(JSON.stringify({ error: code }));
    }
  });

  it('answers 503 when the database is unreachable or answers nonsense', async () => {
    const down = vi.fn(async () => { throw new Error('ECONNRESET 10.0.0.1'); });
    expect((await handleLink(request(), deps(down))).body).toBe('{"error":"unavailable"}');
    expect((await handleLink(request(), deps(reply(200, [{ odd: true }])))).status).toBe(503);
  });

  it('refuses to run with a short secret', async () => {
    const r = await handleLink(request(), { ...deps(reply(200, ROW)), secret: 'short' });
    expect(r.status).toBe(503);
  });
});
