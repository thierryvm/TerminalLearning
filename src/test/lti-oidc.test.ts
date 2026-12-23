// @vitest-environment node
/**
 * LTI 1.3 OIDC flow against a fake Moodle (phase 4, lot 1 — ADR-011).
 * A real RSA key pair plays the platform; no network.
 */
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { SignJWT, exportJWK, generateKeyPair, createLocalJWKSet, type JWK } from 'jose';

import {
  handleLogin,
  handleLaunch,
  readLaunchTicket,
  bindHash,
  platformFinder,
  stateCookieName,
  courseRole,
  type LtiDeps,
  type LtiHttpResult,
} from '../lib/lti/oidc';
import { createNonceStore } from '../lib/lti/nonceStore';
import type { LtiPlatform } from '../lib/lti/verifyJwt';

const ORIGIN = 'https://terminallearning.dev';
const SECRET = 'x'.repeat(40);
const ISS = 'https://moodle.ecole-a.be';
const PLATFORM: LtiPlatform = {
  id: 'platform-uuid-a',
  issuer: ISS,
  clientId: 'clientA',
  authLoginUrl: 'https://moodle.ecole-a.be/mod/lti/auth.php?keep=1',
  jwksUrl: 'https://moodle.ecole-a.be/mod/lti/certs.php',
  deploymentIds: ['1'],
};
const LOGIN = {
  iss: ISS,
  login_hint: '42',
  target_link_uri: `${ORIGIN}/api/lti/launch`,
  lti_message_hint: 'hint-7',
  client_id: 'clientA',
  lti_deployment_id: '1',
};
const C = 'https://purl.imsglobal.org/spec/lti/claim/';

let privateKey: CryptoKey;
let jwks: ReturnType<typeof createLocalJWKSet>;
let clock: number;
let deps: LtiDeps;
let registry: LtiPlatform[];

beforeAll(async () => {
  const kp = await generateKeyPair('RS256', { extractable: true });
  privateKey = kp.privateKey;
  const pub: JWK = { ...(await exportJWK(kp.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
  jwks = createLocalJWKSet({ keys: [pub] });
});

beforeEach(() => {
  clock = Date.now();
  registry = [PLATFORM];
  deps = {
    origin: ORIGIN,
    secret: SECRET,
    findPlatform: async (iss, cid) =>
      registry.find((p) => p.issuer === iss && (cid === null || p.clientId === cid)) ?? null,
    now: () => clock,
    jwksResolver: jwks,
    nonceStore: createNonceStore(),
  };
});

function header(r: LtiHttpResult, name: string): string {
  const v = r.headers[name];
  return Array.isArray(v) ? v.join(', ') : (v ?? '');
}

/** Runs the login step; returns what Moodle and the browser get back. */
async function login(params: Record<string, unknown> = LOGIN) {
  const r = await handleLogin(params, deps);
  expect(r.status).toBe(302);
  const to = new URL(header(r, 'Location'));
  const setCookie = header(r, 'Set-Cookie');
  const cookie = setCookie.split(';')[0];
  return { r, to, cookie, setCookie, state: to.searchParams.get('state')!, nonce: to.searchParams.get('nonce')! };
}

async function idToken(nonce: string, over: Record<string, unknown> = {}): Promise<string> {
  return new SignJWT({
    nonce,
    [`${C}message_type`]: 'LtiResourceLinkRequest',
    [`${C}version`]: '1.3.0',
    [`${C}deployment_id`]: '1',
    [`${C}target_link_uri`]: `${ORIGIN}/api/lti/launch`,
    [`${C}roles`]: ['http://purl.imsglobal.org/vocab/lis/v2/membership#Learner'],
    [`${C}context`]: { id: 'course-3', title: 'Bash 101' },
    [`${C}resource_link`]: { id: 'link-7' },
    'https://purl.imsglobal.org/spec/lti-ags/claim/endpoint': {
      scope: ['https://purl.imsglobal.org/spec/lti-ags/scope/lineitem', 'https://purl.imsglobal.org/spec/lti-ags/scope/score'],
      lineitem: 'https://moodle.ecole-a.be/mod/lti/services.php/3/lineitems/9/lineitem?type_id=1',
    },
    name: 'Alice Martin',
    email: 'alice@ecole-a.be',
    ...over,
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(ISS)
    .setAudience('clientA')
    .setSubject('moodle-user-42')
    .setJti(`jti-${Math.random()}`)
    .setIssuedAt(Math.floor(clock / 1000))
    .setExpirationTime(Math.floor(clock / 1000) + 300)
    .sign(privateKey);
}

describe('login initiation', () => {
  it('redirects to the registered auth URL with the OIDC parameters and a signed state cookie', async () => {
    const { to, setCookie, state, nonce } = await login();
    expect(to.origin + to.pathname).toBe('https://moodle.ecole-a.be/mod/lti/auth.php');
    expect(to.searchParams.get('keep')).toBe('1');
    expect(to.searchParams.get('scope')).toBe('openid');
    expect(to.searchParams.get('response_type')).toBe('id_token');
    expect(to.searchParams.get('response_mode')).toBe('form_post');
    expect(to.searchParams.get('prompt')).toBe('none');
    expect(to.searchParams.get('client_id')).toBe('clientA');
    expect(to.searchParams.get('redirect_uri')).toBe(`${ORIGIN}/api/lti/launch`);
    expect(to.searchParams.get('login_hint')).toBe('42');
    expect(to.searchParams.get('lti_message_hint')).toBe('hint-7');
    expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(nonce).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(nonce).not.toBe(state);
    expect(setCookie.startsWith(`${stateCookieName(state)}=`)).toBe(true);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Secure');
    expect(setCookie).toContain('SameSite=None');
    expect(setCookie).toContain('Partitioned');
    expect(setCookie).toContain('Max-Age=600');
  });

  it('finds the platform without client_id when the registry allows it', async () => {
    const noClient: Record<string, unknown> = { ...LOGIN };
    delete noClient.client_id;
    const { to } = await login(noClient);
    expect(to.searchParams.get('client_id')).toBe('clientA');
  });

  it.each([
    ['an unknown issuer', { ...LOGIN, iss: 'https://evil.example' }],
    ['an unknown client', { ...LOGIN, client_id: 'other' }],
    ['an unregistered deployment', { ...LOGIN, lti_deployment_id: '9' }],
    ['a target on another site', { ...LOGIN, target_link_uri: 'https://evil.example/api/lti/launch' }],
    ['a missing login_hint', { ...LOGIN, login_hint: undefined }],
    ['a non-string issuer', { ...LOGIN, iss: ['https://moodle.ecole-a.be'] }],
    ['an oversized hint', { ...LOGIN, lti_message_hint: 'h'.repeat(5000) }],
  ])('refuses %s without echoing it', async (_label, params) => {
    const r = await handleLogin(params, deps);
    expect(r.status).toBe(400);
    expect(r.headers.Location).toBeUndefined();
    expect(r.body).not.toContain('evil');
  });

  it('answers 503 without a usable secret', async () => {
    expect((await handleLogin(LOGIN, { ...deps, secret: 'short' })).status).toBe(503);
  });
});

describe('launch', () => {
  it('accepts the id_token of this login and hands over a signed ticket in the fragment', async () => {
    const { cookie, state, nonce } = await login();
    const r = await handleLaunch({ id_token: await idToken(nonce), state }, cookie, deps);
    expect(r.status).toBe(303);
    const location = header(r, 'Location');
    expect(location.startsWith(`${ORIGIN}/app/lti#ticket=`)).toBe(true);
    const cookies = r.headers['Set-Cookie'] as string[];
    expect(cookies[0]).toContain('Max-Age=0');
    expect(header(r, 'Referrer-Policy')).toBe('no-referrer');
    // Browser binding: a first-party HttpOnly cookie whose hash is in the ticket.
    expect(cookies[1]).toMatch(/^__Host-tl_lti_bind=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
    const bind = cookies[1].split(';')[0].split('=')[1];

    const ticket = readLaunchTicket(location.split('#ticket=')[1], SECRET, clock);
    expect(ticket?.bindHash).toBe(bindHash(bind));
    expect(ticket?.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(ticket).toMatchObject({
      platformId: 'platform-uuid-a',
      iss: ISS,
      clientId: 'clientA',
      deploymentId: '1',
      sub: 'moodle-user-42',
      role: 'learner',
      contextId: 'course-3',
      resourceLinkId: 'link-7',
      agsLineitem: 'https://moodle.ecole-a.be/mod/lti/services.php/3/lineitems/9/lineitem?type_id=1',
    });
    // No personal data in the URL: no email, no name, no course title.
    const inside = Buffer.from(location.split('#ticket=')[1].split('.')[0], 'base64url').toString();
    expect(inside).not.toContain('@');
    expect(inside).not.toContain('Alice');
    expect(inside).not.toContain('Bash 101');
  });

  it('drops the gradebook line rather than make the ticket too long to link', async () => {
    const { cookie, state, nonce } = await login();
    const longLine = `https://moodle.ecole-a.be/${'l'.repeat(990)}`;
    const token = await idToken(nonce, {
      [`${C}context`]: { id: 'c'.repeat(1600) },
      [`${C}resource_link`]: { id: 'r'.repeat(250) },
      'https://purl.imsglobal.org/spec/lti-ags/claim/endpoint': { scope: ['https://purl.imsglobal.org/spec/lti-ags/scope/score'], lineitem: longLine },
    });
    const r = await handleLaunch({ id_token: token, state }, cookie, deps);
    expect(r.status).toBe(303);
    const raw = header(r, 'Location').split('#ticket=')[1];
    expect(raw.length).toBeLessThanOrEqual(4096);
    const ticket = readLaunchTicket(raw, SECRET, clock);
    expect(ticket?.resourceLinkId).toBe('r'.repeat(250));
    expect(ticket?.agsLineitem).toBeNull();
  });

  it('refuses an id_token replayed in another browser (no state cookie)', async () => {
    const { state, nonce } = await login();
    const r = await handleLaunch({ id_token: await idToken(nonce), state }, undefined, deps);
    expect(r.status).toBe(400);
  });

  it('refuses an id_token whose nonce belongs to another login', async () => {
    const a = await login();
    const b = await login();
    const r = await handleLaunch({ id_token: await idToken(b.nonce), state: a.state }, a.cookie, deps);
    expect(r.status).toBe(400);
  });

  it('refuses a state that does not match the cookie, a forged cookie, an expired one', async () => {
    const { cookie, state, nonce } = await login();
    const token = await idToken(nonce);
    const other = await login();
    expect((await handleLaunch({ id_token: token, state: other.state }, cookie, deps)).status).toBe(400);
    // Same cookie moved under the other state's name: the state inside it must match too.
    const moved = `${stateCookieName(other.state)}=${cookie.split('=').slice(1).join('=')}`;
    expect((await handleLaunch({ id_token: token, state: other.state }, moved, deps)).status).toBe(400);

    const [name, value] = cookie.split('=');
    const [payload] = value.split('.');
    const forged = `${name}=${payload}.${'A'.repeat(43)}`;
    expect((await handleLaunch({ id_token: token, state }, forged, deps)).status).toBe(400);

    clock += 11 * 60_000;
    expect((await handleLaunch({ id_token: token, state }, cookie, deps)).status).toBe(400);
  });

  it('refuses a launch once the platform is disabled between login and launch', async () => {
    const { cookie, state, nonce } = await login();
    registry = [];
    expect((await handleLaunch({ id_token: await idToken(nonce), state }, cookie, deps)).status).toBe(400);
  });

  it('refuses a token signed for another deployment, or by another key', async () => {
    const { cookie, state, nonce } = await login();
    const r1 = await handleLaunch({ id_token: await idToken(nonce, { [`${C}deployment_id`]: '2' }), state }, cookie, deps);
    expect(r1.status).toBe(400);

    const other = await generateKeyPair('RS256');
    const l2 = await login();
    const forged = await new SignJWT({ nonce: l2.nonce })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer(ISS).setAudience('clientA').setSubject('x').setJti('j').setIssuedAt().setExpirationTime('5m')
      .sign(other.privateKey);
    expect((await handleLaunch({ id_token: forged, state: l2.state }, l2.cookie, deps)).status).toBe(400);
  });

  it('refuses a state that /api/lti/login could not have issued (cookie attribute injection)', async () => {
    const { nonce } = await login();
    const r = await handleLaunch({ id_token: await idToken(nonce), state: 'a=b; Path=/; Domain=evil' }, undefined, deps);
    expect(r.status).toBe(400);
    expect(header(r, 'Set-Cookie')).toBe('');
  });

  it('refuses a missing id_token or state', async () => {
    expect((await handleLaunch({ state: 'x' }, undefined, deps)).status).toBe(400);
    expect((await handleLaunch({ id_token: 'a.b.c' }, undefined, deps)).status).toBe(400);
  });
});

describe('launch ticket', () => {
  it('is refused when forged, expired or signed with another secret', async () => {
    const { cookie, state, nonce } = await login();
    const r = await handleLaunch({ id_token: await idToken(nonce), state }, cookie, deps);
    const ticket = header(r, 'Location').split('#ticket=')[1];
    expect(readLaunchTicket(ticket, 'y'.repeat(40), clock)).toBeNull();
    expect(readLaunchTicket(ticket, SECRET, clock + 11 * 60_000)).toBeNull();
    const [payload, mac] = ticket.split('.');
    const tampered = Buffer.from(payload, 'base64url').toString().replace('learner', 'instructor');
    expect(readLaunchTicket(`${Buffer.from(tampered).toString('base64url')}.${mac}`, SECRET, clock)).toBeNull();
  });

  it('maps course roles', () => {
    expect(courseRole(['http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor'])).toBe('instructor');
    expect(courseRole(['http://purl.imsglobal.org/vocab/lis/v2/membership/Instructor#TeachingAssistant'])).toBe('instructor');
    expect(courseRole(['http://purl.imsglobal.org/vocab/lis/v2/membership#Learner'])).toBe('learner');
    expect(courseRole(['http://purl.imsglobal.org/vocab/lis/v2/system/person#Administrator'])).toBe('learner');
    // A school-wide teacher role does not make you the teacher of this course.
    expect(courseRole([
      'http://purl.imsglobal.org/vocab/lis/v2/institution/person#Instructor',
      'http://purl.imsglobal.org/vocab/lis/v2/membership#Learner',
    ])).toBe('learner');
    expect(courseRole([])).toBe('learner');
  });
});

describe('registry lookup', () => {
  it('reads one row from the RPC and refuses anything else', async () => {
    const calls: { url: string; body: string }[] = [];
    const reply = (body: unknown, ok = true) =>
      (async (url: string, init?: RequestInit) => {
        calls.push({ url, body: String(init?.body) });
        return new Response(JSON.stringify(body), { status: ok ? 200 : 500 });
      }) as unknown as typeof fetch;
    const row = {
      id: 'platform-uuid-a', issuer: ISS, client_id: 'clientA', auth_login_url: PLATFORM.authLoginUrl,
      jwks_url: PLATFORM.jwksUrl, deployment_ids: ['1'],
    };
    expect(await platformFinder('https://sb.example', 'anon', reply([row]))(ISS, null)).toMatchObject({ clientId: 'clientA' });
    expect(calls[0].url).toBe('https://sb.example/rest/v1/rpc/lti_platform_config');
    expect(JSON.parse(calls[0].body)).toEqual({ p_issuer: ISS, p_client_id: null });
    expect(await platformFinder('https://sb.example', 'anon', reply([]))(ISS, null)).toBeNull();
    expect(await platformFinder('https://sb.example', 'anon', reply([row, row]))(ISS, null)).toBeNull();
    expect(await platformFinder('https://sb.example', 'anon', reply([{ ...row, deployment_ids: [1] }]))(ISS, null)).toBeNull();
    expect(await platformFinder('https://sb.example', 'anon', reply([row], false))(ISS, null)).toBeNull();
  });
});
