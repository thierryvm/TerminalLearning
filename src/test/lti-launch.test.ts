// @vitest-environment node
/**
 * LTI endpoints: the LTI_ENABLED gate (THI-133) and the HTTP glue of
 * src/lib/lti/http.ts (methods, missing configuration, rate limit, how a
 * result is written). The OIDC flow itself: lti-oidc.test.ts.
 */
import { describe, it, expect, afterEach } from 'vitest';
import type { VercelRequest, VercelResponse } from '../../api/_vercel-types';

import login from '../../api/lti/login';
import launch from '../../api/lti/launch';
import jwks from '../../api/lti/jwks';
import link from '../../api/lti/link';
import { serveJwks, serveLaunch, serveLink, serveLogin } from '../lib/lti/http';
import { generateKeyPairSync } from 'node:crypto';

interface MockRes {
  statusCode: number;
  headers: Record<string, unknown>;
  body: unknown;
  status: (c: number) => MockRes;
  setHeader: (k: string, v: unknown) => MockRes;
  send: (b: unknown) => MockRes;
  end: (b?: unknown) => MockRes;
}

function createRes(): MockRes {
  const res: MockRes = {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(c) { res.statusCode = c; return res; },
    setHeader(k, v) { res.headers[k.toLowerCase()] = v; return res; },
    send(b) { res.body = b; return res; },
    end(b) { res.body = b; return res; },
  };
  return res;
}

function req(method: string, extra: Record<string, unknown> = {}): VercelRequest {
  return { method, headers: {}, query: {}, cookies: {}, body: undefined, ...extra } as unknown as VercelRequest;
}

const ENV_KEYS = ['LTI_ENABLED', 'LTI_SECRET', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'LTI_TOOL_PRIVATE_KEY'] as const;
const saved = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe.each([
  ['login', login],
  ['launch', launch],
  ['link', link],
  ['jwks', jwks],
])('api/lti/%s gate', (_name, handler) => {
  it.each([undefined, 'false', 'TRUE'])('answers 503 when LTI_ENABLED is %s', async (flag) => {
    if (flag === undefined) delete process.env.LTI_ENABLED;
    else process.env.LTI_ENABLED = flag;
    const res = createRes();
    await handler(req('POST'), res as unknown as VercelResponse);
    expect(res.statusCode).toBe(503);
    expect(res.body).toBe('LTI endpoint not available');
    expect(res.headers['cache-control']).toBe('no-store');
  });
});

describe('HTTP glue', () => {
  it('jwks: publishes the public key only, GET only, 503 without a key', async () => {
    const r0 = createRes();
    delete process.env.LTI_TOOL_PRIVATE_KEY;
    await serveJwks(req('GET'), r0 as unknown as VercelResponse);
    expect(r0.statusCode).toBe(503);

    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    // As stored in an environment variable: one line, with literal \n.
    process.env.LTI_TOOL_PRIVATE_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString().replace(/\n/g, '\\n');
    const r1 = createRes();
    await serveJwks(req('GET'), r1 as unknown as VercelResponse);
    expect(r1.statusCode).toBe(200);
    const body = JSON.parse(String(r1.body)) as { keys: Array<Record<string, unknown>> };
    expect(body.keys).toHaveLength(1);
    expect(body.keys[0]).not.toHaveProperty('d');
    expect(body.keys[0]).not.toHaveProperty('p');

    const r2 = createRes();
    await serveJwks(req('POST'), r2 as unknown as VercelResponse);
    expect(r2.statusCode).toBe(405);
  });

  it('refuses other methods', async () => {
    const r1 = createRes();
    await serveLaunch(req('GET'), r1 as unknown as VercelResponse);
    expect(r1.statusCode).toBe(405);
    expect(r1.headers.allow).toBe('POST');
    expect(r1.headers['cache-control']).toBe('no-store');
    const r2 = createRes();
    await serveLogin(req('DELETE'), r2 as unknown as VercelResponse);
    expect(r2.statusCode).toBe(405);
    expect(r2.headers.allow).toBe('GET, POST');
    const r3 = createRes();
    await serveLink(req('GET'), r3 as unknown as VercelResponse);
    expect(r3.statusCode).toBe(405);
  });

  it('link: refuses a cross-site call with a fixed JSON code', async () => {
    process.env.LTI_SECRET = 's'.repeat(40);
    process.env.VITE_SUPABASE_URL = 'https://sb.example';
    process.env.VITE_SUPABASE_ANON_KEY = 'anon';
    const res = createRes();
    await serveLink(
      req('POST', { headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: { ticket: 'a.b' } }),
      res as unknown as VercelResponse,
    );
    expect(res.statusCode).toBe(400);
    expect(res.body).toBe('{"error":"bad_request"}');
  });

  it('answers 503 when the secret or Supabase settings are missing', async () => {
    delete process.env.LTI_SECRET;
    process.env.VITE_SUPABASE_URL = 'https://sb.example';
    process.env.VITE_SUPABASE_ANON_KEY = 'anon';
    const res = createRes();
    await serveLogin(req('GET', { query: { iss: 'https://moodle.a.be' } }), res as unknown as VercelResponse);
    expect(res.statusCode).toBe(503);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('refuses a bad login without calling anything, with a fixed message', async () => {
    process.env.LTI_SECRET = 's'.repeat(40);
    process.env.VITE_SUPABASE_URL = 'https://sb.example';
    process.env.VITE_SUPABASE_ANON_KEY = 'anon';
    const res = createRes();
    await serveLogin(
      req('GET', { query: { iss: 'https://moodle.a.be', login_hint: '1', target_link_uri: 'https://evil.example/<script>' } }),
      res as unknown as VercelResponse,
    );
    expect(res.statusCode).toBe(400);
    expect(String(res.body)).not.toContain('evil');
  });

  it('answers 400, not 503, when the body cannot be parsed', async () => {
    process.env.LTI_SECRET = 's'.repeat(40);
    process.env.VITE_SUPABASE_URL = 'https://sb.example';
    process.env.VITE_SUPABASE_ANON_KEY = 'anon';
    // Vercel parses the body lazily and throws on malformed JSON.
    const broken = (): VercelRequest => {
      const r = req('POST', { headers: { 'content-type': 'application/json' } });
      Object.defineProperty(r, 'body', { get() { throw new SyntaxError('Unexpected token'); } });
      return r;
    };
    for (const serve of [serveLaunch, serveLogin, serveLink]) {
      const res = createRes();
      await serve(broken(), res as unknown as VercelResponse);
      expect(res.statusCode).toBe(400);
      expect(res.headers['cache-control']).toBe('no-store');
    }
  });

  it('rate-limits one address at 50 requests a minute', async () => {
    const ip = { 'x-vercel-forwarded-for': '203.0.113.9' };
    let last = createRes();
    for (let i = 0; i < 51; i++) {
      last = createRes();
      await serveLaunch(req('GET', { headers: ip }), last as unknown as VercelResponse);
    }
    expect(last.statusCode).toBe(429);
    expect(last.headers['retry-after']).toBe('60');
    expect(last.headers['cache-control']).toBe('no-store');
  });
});
