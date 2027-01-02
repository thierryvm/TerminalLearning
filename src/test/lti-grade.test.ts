/**
 * LTI grade passback (phase 4, lot 3b): the score comes from the server's list
 * of verified lessons, the targets from the database, never from the browser.
 * A key pair is generated for the test run only; DNS is never touched.
 */
import { generateKeyPairSync } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { curriculum } from '@/app/data/curriculum';
import { MOVED_LESSONS } from '@/app/data/movedLessons';
import { LESSON_KEYS, scoreFrom, sendLtiGrades } from '@/lib/lti/grade';
import { summarizeClassProgress } from '@/lib/teacher/classProgress';
import { maybeSendLtiGrade } from '~/api/verify-lesson';

const PEM = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const PUBLIC = async (): Promise<string[]> => ['93.184.215.14'];
const FIRST = `${curriculum[0].id}/${curriculum[0].lessons[0].id}`;
const SECOND = `${curriculum[0].id}/${curriculum[0].lessons[1].id}`;

function target(n: number) {
  return {
    issuer: 'https://moodle.school.be',
    client_id: 'client-tl',
    auth_token_url: 'https://moodle.school.be/mod/lti/token.php',
    lineitem_url: `https://moodle.school.be/mod/lti/services.php/2/lineitems/${n}/lineitem?type_id=3`,
    lti_sub: `moodle-${n}`,
  };
}

function platform(rpcBody: unknown, rpcStatus = 200) {
  const scores: Array<{ url: string; body: Record<string, unknown> }> = [];
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    calls.push({ url: u, init });
    if (u.endsWith('/rest/v1/rpc/my_lti_grade_targets')) return new Response(JSON.stringify(rpcBody), { status: rpcStatus });
    if (u.endsWith('/token.php')) return new Response(JSON.stringify({ access_token: 'tok' }), { status: 200 });
    scores.push({ url: u, body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    return new Response('', { status: 200 });
  });
  return { fetchImpl, scores, calls };
}

const deps = (fetchImpl: typeof fetch) => ({
  supabaseUrl: 'https://db.example.co', anonKey: 'anon', token: 'learner-jwt', privateKeyPem: PEM, fetchImpl, resolveHost: PUBLIC,
});

describe('LTI grade passback', () => {
  it('counts the whole course and only known, distinct verified lessons', () => {
    expect(LESSON_KEYS.size).toBe(curriculum.reduce((n, m) => n + m.lessons.length, 0));
    expect(scoreFrom([FIRST, FIRST, SECOND, 'nope/x', 42])).toEqual({ given: 2, maximum: LESSON_KEYS.size, completed: false });
    expect(scoreFrom([...LESSON_KEYS]).completed).toBe(true);
  });

  it('keeps the point of a lesson that changed module, once', () => {
    for (const [old, now] of Object.entries(MOVED_LESSONS)) {
      expect(scoreFrom([old]).given, old).toBe(1);
      expect(scoreFrom([old, now]).given, old).toBe(1);
    }
  });

  it('asks the database with the learner token, then posts the server-computed score', async () => {
    const p = platform({ targets: [target(7)], verified: [FIRST, SECOND] });
    const results = await sendLtiGrades(deps(p.fetchImpl));
    expect(results).toEqual([{ ok: true }]);
    const rpc = p.calls[0];
    expect(rpc.url).toBe('https://db.example.co/rest/v1/rpc/my_lti_grade_targets');
    expect((rpc.init?.headers as Record<string, string>).Authorization).toBe('Bearer learner-jwt');
    expect(rpc.init?.body).toBe('{}');
    expect(p.scores).toHaveLength(1);
    expect(p.scores[0].url).toBe('https://moodle.school.be/mod/lti/services.php/2/lineitems/7/lineitem/scores?type_id=3');
    expect(p.scores[0].body).toMatchObject({ userId: 'moodle-7', scoreGiven: 2, scoreMaximum: LESSON_KEYS.size, activityProgress: 'InProgress' });
  });

  it('dates the score from before the database read', async () => {
    const p = platform({ targets: [target(7)], verified: [FIRST] });
    await sendLtiGrades({ ...deps(p.fetchImpl), now: Date.UTC(2026, 11, 23, 17, 0, 0) });
    expect(p.scores[0].body.timestamp).toBe('2026-12-23T17:00:00.000Z');
  });

  it('uses the same lesson total as the teacher class page', () => {
    expect(summarizeClassProgress([], curriculum, new Date()).totalLessons).toBe(LESSON_KEYS.size);
  });

  it('sends to two lines at most and skips malformed rows', async () => {
    const p = platform({ targets: [target(1), { issuer: 1 }, target(2), target(3)], verified: [] });
    expect(await sendLtiGrades(deps(p.fetchImpl))).toHaveLength(2);
    expect(p.scores.map((s) => s.body.userId)).toEqual(['moodle-1', 'moodle-2']);
  });

  it('sends nothing when the database refuses or answers oddly', async () => {
    for (const [body, status] of [[{}, 401], [null, 200], [{ targets: 'x', verified: [] }, 200], [{ targets: [target(1)] }, 200]] as const) {
      const p = platform(body, status);
      expect(await sendLtiGrades(deps(p.fetchImpl))).toEqual([]);
      expect(p.scores).toHaveLength(0);
    }
  });
});

describe('verify-lesson → Moodle grade', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('does nothing while LTI is off or without the tool key', async () => {
    const load = vi.fn();
    vi.stubEnv('LTI_ENABLED', 'false');
    vi.stubEnv('LTI_TOOL_PRIVATE_KEY', PEM);
    await maybeSendLtiGrade('u', 'a', 't', Date.now(), load);
    vi.stubEnv('LTI_ENABLED', 'true');
    vi.stubEnv('LTI_TOOL_PRIVATE_KEY', '');
    await maybeSendLtiGrade('u', 'a', 't', Date.now(), load);
    expect(load).not.toHaveBeenCalled();
  });

  it('skips when the request has no time left, and never throws', async () => {
    vi.stubEnv('LTI_ENABLED', 'true');
    vi.stubEnv('LTI_TOOL_PRIVATE_KEY', PEM);
    const load = vi.fn(async () => ({ sendLtiGrades: vi.fn(async () => { throw new Error('boom'); }) }));
    await maybeSendLtiGrade('u', 'a', 't', Date.now() - 13_000, load);
    expect(load).not.toHaveBeenCalled();
    await expect(maybeSendLtiGrade('u', 'a', 't', Date.now(), load)).resolves.toBeUndefined();
    expect(load).toHaveBeenCalledTimes(1);
    await expect(maybeSendLtiGrade('u', 'a', 't', Date.now(), async () => { throw new Error('missing bundle'); })).resolves.toBeUndefined();
  });

  it('stops waiting at the budget', async () => {
    vi.useFakeTimers();
    vi.stubEnv('LTI_ENABLED', 'true');
    vi.stubEnv('LTI_TOOL_PRIVATE_KEY', PEM);
    const never = new Promise<unknown>(() => undefined);
    const p = maybeSendLtiGrade('u', 'a', 't', Date.now(), async () => ({ sendLtiGrades: () => never }));
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(p).resolves.toBeUndefined();
  });

  it('aborts the calls still running when the budget is spent, a slow bundle load included', async () => {
    vi.useFakeTimers();
    vi.stubEnv('LTI_ENABLED', 'true');
    vi.stubEnv('LTI_TOOL_PRIVATE_KEY', PEM);
    let seen: AbortSignal | undefined;
    const sendLtiGrades = vi.fn(async (d: { signal: AbortSignal }) => { seen = d.signal; await new Promise(() => undefined); });
    const p = maybeSendLtiGrade('u', 'a', 't', Date.now(), async () => ({ sendLtiGrades }));
    await vi.advanceTimersByTimeAsync(0);
    expect(seen?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(5_000);
    await p;
    expect(seen?.aborted).toBe(true);

    const slowLoad = vi.fn(() => new Promise<{ sendLtiGrades: typeof sendLtiGrades }>((resolve) => setTimeout(() => resolve({ sendLtiGrades }), 6_000)));
    sendLtiGrades.mockClear();
    const q = maybeSendLtiGrade('u', 'a', 't', Date.now(), slowLoad);
    await vi.advanceTimersByTimeAsync(5_000);
    await q;
    await vi.advanceTimersByTimeAsync(2_000);
    expect(sendLtiGrades).not.toHaveBeenCalled();
  });

  it('passes the learner token and the server URL to the grade module', async () => {
    vi.stubEnv('LTI_ENABLED', 'true');
    vi.stubEnv('LTI_TOOL_PRIVATE_KEY', PEM);
    const sendLtiGrades = vi.fn(async () => []);
    await maybeSendLtiGrade('https://db.example.co', 'anon', 'learner-jwt', Date.now(), async () => ({ sendLtiGrades }));
    expect(sendLtiGrades).toHaveBeenCalledWith(expect.objectContaining({ supabaseUrl: 'https://db.example.co', anonKey: 'anon', token: 'learner-jwt', privateKeyPem: PEM }));
  });
});
