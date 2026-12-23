/**
 * LTI AGS (phase 4, lot 3): the tool signs a client assertion with its own
 * key, gets a token from the platform, and posts the score to the line item.
 * A key pair is generated for the test run only.
 */
import { generateKeyPairSync } from 'node:crypto';
import { createLocalJWKSet, decodeProtectedHeader, jwtVerify } from 'jose';
import { describe, expect, it, vi } from 'vitest';

import { allPublic, readToolKey, sameHostHttps, scoresUrl, sendScore, toolJwks, AGS_SCORE_SCOPE } from '@/lib/lti/ags';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const PEM = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const NOW = Date.UTC(2026, 11, 23, 12, 0, 0);
/** A documentation-free public address: the test never touches real DNS. */
const PUBLIC = async (): Promise<string[]> => ['93.184.215.14'];

const TARGET = {
  issuer: 'https://moodle.school.be',
  clientId: 'client-tl',
  tokenUrl: 'https://moodle.school.be/mod/lti/token.php',
  lineitemUrl: 'https://moodle.school.be/mod/lti/services.php/2/lineitems/7/lineitem?type_id=3',
  userId: 'moodle-42',
};

function fakeFetch(tokenStatus = 200, scoreStatus = 200) {
  return vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    if (u === TARGET.tokenUrl) return new Response(JSON.stringify({ access_token: 'tok-1', token_type: 'Bearer' }), { status: tokenStatus });
    return new Response('', { status: scoreStatus });
  });
}

describe('LTI AGS', () => {
  it('publishes one RS256 public key, never the private parts', async () => {
    const jwks = await toolJwks(PEM);
    expect(jwks?.keys).toHaveLength(1);
    const k = jwks!.keys[0];
    expect(k).toMatchObject({ kty: 'RSA', alg: 'RS256', use: 'sig' });
    expect(k.kid).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Object.keys(k).sort()).toEqual(['alg', 'e', 'kid', 'kty', 'n', 'use']);
    expect(await toolJwks('not a key')).toBeNull();
  });

  it('gets a token with a signed assertion the platform can verify, then posts the score', async () => {
    const fetchMock = fakeFetch();
    const r = await sendScore(TARGET, { given: 12, maximum: 115, completed: false }, { privateKeyPem: PEM, resolveHost: PUBLIC, fetchImpl: fetchMock, now: NOW });
    expect(r).toEqual({ ok: true });

    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(tokenUrl).toBe(TARGET.tokenUrl);
    expect(tokenInit.redirect).toBe('error');
    const form = new URLSearchParams(String(tokenInit.body));
    expect(form.get('grant_type')).toBe('client_credentials');
    expect(form.get('scope')).toBe(AGS_SCORE_SCOPE);
    const assertion = form.get('client_assertion')!;
    const jwks = await toolJwks(PEM);
    expect(decodeProtectedHeader(assertion).kid).toBe(jwks!.keys[0].kid);
    const { payload } = await jwtVerify(assertion, createLocalJWKSet(jwks!), {
      issuer: 'client-tl', audience: TARGET.tokenUrl, currentDate: new Date(NOW),
    });
    expect(payload.sub).toBe('client-tl');
    expect(payload.exp! - payload.iat!).toBe(300);

    const [scoreUrl, scoreInit] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(scoreUrl).toBe('https://moodle.school.be/mod/lti/services.php/2/lineitems/7/lineitem/scores?type_id=3');
    expect((scoreInit.headers as Record<string, string>).Authorization).toBe('Bearer tok-1');
    expect(JSON.parse(String(scoreInit.body))).toEqual({
      userId: 'moodle-42', scoreGiven: 12, scoreMaximum: 115, activityProgress: 'InProgress',
      gradingProgress: 'FullyGraded', timestamp: '2026-12-23T12:00:00.000Z',
    });
  });

  it.each([
    ['a line item on another host', { lineitemUrl: 'https://evil.example/lineitem' }],
    ['a token URL on another host', { tokenUrl: 'https://moodle.school.be.evil.example/token' }],
    ['plain http', { tokenUrl: 'http://moodle.school.be/mod/lti/token.php' }],
    ['credentials in the URL', { lineitemUrl: 'https://u:p@moodle.school.be/lineitem' }],
    ['a port', { lineitemUrl: 'https://moodle.school.be:8443/lineitem' }],
  ])('refuses %s without any request', async (_label, patch) => {
    const fetchMock = fakeFetch();
    const r = await sendScore({ ...TARGET, ...patch }, { given: 1, maximum: 2, completed: false }, { privateKeyPem: PEM, resolveHost: PUBLIC, fetchImpl: fetchMock });
    expect(r).toEqual({ ok: false, reason: 'bad_target' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an impossible score', async () => {
    const fetchMock = fakeFetch();
    for (const s of [{ given: 3, maximum: 2 }, { given: -1, maximum: 2 }, { given: 1, maximum: 0 }, { given: Number.NaN, maximum: 2 }]) {
      expect(await sendScore(TARGET, { ...s, completed: false }, { privateKeyPem: PEM, resolveHost: PUBLIC, fetchImpl: fetchMock })).toEqual({ ok: false, reason: 'bad_target' });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a refused token, a refused score and a bad key in fixed words', async () => {
    expect(await sendScore(TARGET, { given: 1, maximum: 2, completed: true }, { privateKeyPem: PEM, resolveHost: PUBLIC, fetchImpl: fakeFetch(401) })).toEqual({ ok: false, reason: 'token_refused' });
    expect(await sendScore(TARGET, { given: 1, maximum: 2, completed: true }, { privateKeyPem: PEM, resolveHost: PUBLIC, fetchImpl: fakeFetch(200, 403) })).toEqual({ ok: false, reason: 'score_refused' });
    expect(await sendScore(TARGET, { given: 1, maximum: 2, completed: true }, { privateKeyPem: 'nope', resolveHost: PUBLIC, fetchImpl: fakeFetch() })).toEqual({ ok: false, reason: 'bad_key' });
  });

  it('checks hosts and builds the scores URL', () => {
    expect(sameHostHttps('https://moodle.school.be/x', 'https://moodle.school.be')).toBe(true);
    expect(sameHostHttps('https://other.be/x', 'https://moodle.school.be')).toBe(false);
    expect(scoresUrl('https://m.be/lineitems/7/lineitem/')).toBe('https://m.be/lineitems/7/lineitem/scores');
  });

  it('accepts the key as a one-line environment value with literal \\n', async () => {
    const oneLine = PEM.replace(/\n/g, '\\n');
    expect(oneLine).not.toContain('\n');
    expect(readToolKey(oneLine)).toBe(PEM);
    expect(readToolKey(undefined)).toBeNull();
    expect(await sendScore(TARGET, { given: 1, maximum: 2, completed: true }, { privateKeyPem: oneLine, resolveHost: PUBLIC, fetchImpl: fakeFetch() })).toEqual({ ok: true });
  });

  it('refuses a key it could publish but not sign with (PKCS#1, too short)', async () => {
    const pkcs1 = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();
    expect(await toolJwks(pkcs1)).toBeNull();
    const small = generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    expect(await toolJwks(small)).toBeNull();
  });

  it('reports a network failure and a token response without a token', async () => {
    const throwing = vi.fn(async () => { throw new TypeError('fetch failed'); });
    expect(await sendScore(TARGET, { given: 1, maximum: 2, completed: true }, { privateKeyPem: PEM, resolveHost: PUBLIC, fetchImpl: throwing })).toEqual({ ok: false, reason: 'network' });
    for (const body of ['{}', 'not json', JSON.stringify({ access_token: '' })]) {
      const f = vi.fn(async () => new Response(body, { status: 200 }));
      expect(await sendScore(TARGET, { given: 1, maximum: 2, completed: true }, { privateKeyPem: PEM, resolveHost: PUBLIC, fetchImpl: f })).toEqual({ ok: false, reason: 'token_refused' });
      expect(f).toHaveBeenCalledTimes(1);
    }
  });

  it('keeps the query string when the line item ends with a slash', () => {
    expect(scoresUrl('https://m.be/lineitems/7/lineitem/?type_id=3')).toBe('https://m.be/lineitems/7/lineitem/scores?type_id=3');
  });

  it('refuses a Moodle host that resolves to a private, loopback or link-local address', async () => {
    for (const addrs of [['10.0.0.5'], ['127.0.0.1'], ['169.254.169.254'], ['93.184.215.14', '192.168.1.2'], ['::1'], ['fd00::1'], ['::ffff:10.0.0.1'], ['::ffff:a00:1'], ['::127.0.0.1'], ['2002:a00:1::1'], ['2001:0:4136:e378::1'], ['64:ff9b:1::a00:1'], []]) {
      const fetchMock = fakeFetch();
      const r = await sendScore(TARGET, { given: 1, maximum: 2, completed: false }, { privateKeyPem: PEM, resolveHost: async () => addrs, fetchImpl: fetchMock });
      expect(r).toEqual({ ok: false, reason: 'private_host' });
      expect(fetchMock).not.toHaveBeenCalled();
    }
    expect(allPublic(['93.184.215.14', '2606:4700::6810:84e5'])).toBe(true);
    const failing = vi.fn(async (): Promise<string[]> => { throw new Error('ENOTFOUND'); });
    expect(await sendScore(TARGET, { given: 1, maximum: 2, completed: false }, { privateKeyPem: PEM, resolveHost: failing, fetchImpl: fakeFetch() })).toEqual({ ok: false, reason: 'network' });
  });

  it('gives up at once when the caller budget is already spent', async () => {
    const fetchMock = fakeFetch();
    const slowDns = vi.fn(() => new Promise<string[]>(() => undefined));
    const r = await sendScore(TARGET, { given: 1, maximum: 2, completed: false }, { privateKeyPem: PEM, resolveHost: slowDns, fetchImpl: fetchMock, signal: AbortSignal.abort() });
    expect(r).toEqual({ ok: false, reason: 'network' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
