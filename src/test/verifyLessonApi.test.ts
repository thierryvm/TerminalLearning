// @vitest-environment node
/**
 * api/verify-lesson (ADR-010, brique 2): input checks, the killable replay
 * worker, the signature migration 041 recomputes, and the handler flow with
 * Supabase mocked. The worker bundle is built once here, as `npm run build` does.
 */
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '../../api/_vercel-types';
import handler, { EXAM_IDS, LINUX_ONLY_EXAMS, parseExamInput, parseInput, REPLAY_MEMORY_MB, runReplay, signExamPass, signPass } from '~/api/verify-lesson';
import { drawFoundations, examSeed } from '@/app/data/exams/fondations';
import { seedOf } from '@/app/data/exams/exam';
import { EXAM_INDEX } from '@/app/data/exams/examIndex';
import { findExam } from '@/app/data/exams/registry';
import { foundationsSolution } from './examFoundations.fixtures';
import { SOLUTIONS, look } from './examsLevel2.fixtures';

beforeAll(() => {
  execFileSync(process.execPath, ['scripts/build-verify-worker.mjs'], { stdio: 'ignore' });
}, 60_000);

const ok = { lessonKey: 'navigation/pwd', env: 'linux', commands: ['pwd'] };

describe('parseInput', () => {
  it('accepts a well-formed transcript', () => {
    expect(parseInput(ok)).toEqual(ok);
  });

  it('accepts the name of the learner in the terminal, and only a plain one', () => {
    expect(parseInput({ ...ok, account: 'thierry' })).toEqual({ ...ok, account: 'thierry' });
    for (const account of ['', 'Thierry', '../x', 'a b', 'a.*', 'x'.repeat(17), 12, null, ['a'], { a: 1 }]) {
      expect(parseInput({ ...ok, account })).toBeNull();
    }
  });
  it.each([
    ['no body', null],
    ['an array', [ok]],
    ['a path-like lesson key', { ...ok, lessonKey: '../etc/passwd' }],
    ['an unknown environment', { ...ok, env: 'dos' }],
    ['no commands', { ...ok, commands: [] }],
    ['too many commands', { ...ok, commands: Array(201).fill('pwd') }],
    ['a command too long', { ...ok, commands: ['x'.repeat(501)] }],
    ['a non-string command', { ...ok, commands: [42] }],
  ])('rejects %s', (_label, body) => {
    expect(parseInput(body)).toBeNull();
  });
});

describe('signPass', () => {
  it('is hex(HMAC-SHA256(secret, uid|lesson|env|issuedAt)), as migration 041 recomputes it', () => {
    const expected = createHmac('sha256', 's'.repeat(40)).update('u|navigation/pwd|linux|123').digest('hex');
    expect(signPass('s'.repeat(40), 'u', 'navigation/pwd', 'linux', 123)).toBe(expected);
    expect(expected).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('runReplay (worker)', () => {
  it('passes a correct transcript', async () => {
    expect(await runReplay(ok)).toBe('passed');
  });
  it('fails a wrong one', async () => {
    expect(await runReplay({ ...ok, commands: ['ls'] })).toBe('failed');
  });
  it('fails an unknown lesson inside the worker too', async () => {
    expect(await runReplay({ ...ok, lessonKey: 'nope/nope' })).toBe('failed');
  });
  it('kills a replay that outlives its deadline (loops the terminal allows, one after the other)', async () => {
    const started = Date.now();
    const outcome = await runReplay(
      {
        lessonKey: 'lecture/grep',
        env: 'linux',
        // The terminal itself refuses `(a+)+`: only slow work it accepts can last this long.
        commands: Array.from({ length: 40 }, () => "awk 'BEGIN { while (i++ < 400000) x = i % 7 }'"),
      },
      300,
    );
    expect(outcome).toBe('timeout');
    expect(Date.now() - started).toBeLessThan(3_000);
  }, 10_000);
  it('keeps no place for a worker that could not start', async () => {
    for (let i = 0; i < 3; i++) expect(await runReplay(ok, 3_000, 'not-a-path')).toBe('busy');
    expect(await runReplay(ok)).toBe('passed');
  });
  it('ends a replay whose memory outgrows its share, well before its deadline', async () => {
    const before = process.memoryUsage.rss();
    // A worker that only fills its memory: the terminal is not what is tested here.
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'replay-')), 'fill.mjs');
    writeFileSync(file, 'const kept = []; for (;;) kept.push(Buffer.alloc(1024 * 1024, 1));');
    expect(await runReplay(ok, 3_000, file)).toBe('failed');
    expect(process.memoryUsage.rss() - before).toBeLessThan(2 * REPLAY_MEMORY_MB * 1024 * 1024);
    // The place is free again for the next learner.
    await vi.waitFor(async () => expect(await runReplay(ok)).toBe('passed'), 5_000);
  }, 10_000);
});

// ─── Handler ─────────────────────────────────────────────────────────────────
function call(init: { method?: string; headers?: Record<string, string>; body?: unknown }) {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    setHeader(k: string, v: string) { this.headers[k.toLowerCase()] = v; return this; },
    status(c: number) { this.statusCode = c; return this; },
    json(b: unknown) { this.body = b; return this; },
    end() { return this; },
  };
  const req = {
    method: init.method ?? 'POST',
    headers: { 'x-vercel-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}`, ...init.headers },
    body: init.body,
  };
  return handler(req as unknown as VercelRequest, res as unknown as VercelResponse).then(() => res);
}

describe('handler', () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
    vi.unstubAllGlobals();
  });
  const configure = () => {
    process.env.VITE_SUPABASE_URL = 'https://db.example';
    process.env.VITE_SUPABASE_ANON_KEY = 'anon';
    process.env.VERIFY_LESSON_SECRET = 'k'.repeat(40);
  };
  const auth = { authorization: 'Bearer jwt-of-alice' };
  const alice = '00000000-0000-0000-0000-0000000000c1';

  it('refuses other methods', async () => {
    expect((await call({ method: 'GET' })).statusCode).toBe(405);
  });
  it('refuses a call without a token', async () => {
    expect((await call({ body: ok })).statusCode).toBe(401);
  });
  it('refuses a malformed body before any network call', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    configure();
    expect((await call({ headers: auth, body: { ...ok, env: 'dos' } })).statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('is unavailable without its secret', async () => {
    configure();
    delete process.env.VERIFY_LESSON_SECRET;
    expect((await call({ headers: auth, body: ok })).statusCode).toBe(503);
  });
  it('refuses a token Supabase rejects', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    expect((await call({ headers: auth, body: ok })).statusCode).toBe(401);
  });

  it('records a pass with a signature bound to the caller, lesson, env and time', async () => {
    configure();
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith('/auth/v1/user')
        ? new Response(JSON.stringify({ id: alice }), { status: 200 })
        : new Response(JSON.stringify('2026-12-15T17:00:00+00:00'), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const res = await call({ headers: auth, body: ok });
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ verified: true, verifiedAt: '2026-12-15T17:00:00+00:00' });
    const [url, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(url).toBe('https://db.example/rest/v1/rpc/record_verified_pass');
    // The learner's own JWT goes to the RPC (auth.uid() binds the signature again).
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt-of-alice');
    const sent = JSON.parse(init.body as string);
    expect(sent.p_sig).toBe(signPass('k'.repeat(40), alice, 'navigation/pwd', 'linux', sent.p_issued_at));
    expect(Math.abs(Date.now() - sent.p_issued_at)).toBeLessThan(10_000);
  });

  it('records nothing when the replay does not complete the exercise, and says nothing why', async () => {
    configure();
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: alice }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await call({ headers: auth, body: { ...ok, commands: ['ls'] } });
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ verified: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('épreuves (migration 045)', () => {
  const alice = '00000000-0000-0000-0000-0000000000c1';
  const bob = '00000000-0000-0000-0000-0000000000b0';
  const exam = (userId: string, attempt = 3) => ({
    examId: 'fondations',
    attempt,
    env: 'linux',
    commands: foundationsSolution(drawFoundations(examSeed(userId, attempt)), 'linux'),
  });

  it('knows the same exams as the application', () => {
    expect([...EXAM_IDS].sort()).toEqual(EXAM_INDEX.map((e) => e.id).sort());
  });

  it('turns down a system the exam does not exist on, before any replay', () => {
    const linuxOnly = [...EXAM_IDS].filter((id) => findExam(id)?.envs.join() === 'linux');
    expect([...LINUX_ONLY_EXAMS].sort()).toEqual(linuxOnly.sort());
    for (const examId of linuxOnly) {
      expect(parseExamInput({ ...exam(alice), examId, env: 'linux' })).not.toBeNull();
      expect(parseExamInput({ ...exam(alice), examId, env: 'windows' })).toBeNull();
    }
  });

  it('replays the exam of a job, on the scenario of the caller only', async () => {
    const run = findExam('data-n2')!.open(seedOf('data-n2', alice, 3), 'linux');
    const commands = [`cd ${run.site}`, ...Object.values(SOLUTIONS['data-n2'](look(run, 'linux'), 'linux')).flat()];
    const job = { ...exam(alice), examId: 'data-n2', commands };
    expect(parseExamInput(job)).not.toBeNull();
    expect(await runReplay({ ...job, kind: 'exam', userId: alice })).toBe('passed');
    expect(await runReplay({ ...job, kind: 'exam', userId: bob })).toBe('failed');
  });

  it('parseExamInput accepts only a known exam, a whole attempt and a known env', () => {
    expect(parseExamInput(exam(alice))).not.toBeNull();
    expect(parseExamInput({ ...exam(alice), examId: 'autonome' })).toBeNull();
    expect(parseExamInput({ ...exam(alice), attempt: 1.5 })).toBeNull();
    expect(parseExamInput({ ...exam(alice), attempt: -1 })).toBeNull();
    expect(parseExamInput({ ...exam(alice), attempt: 10_000 })).toBeNull();
    expect(parseExamInput({ ...exam(alice), env: 'dos' })).toBeNull();
    expect(parseExamInput({ ...exam(alice), commands: [] })).toBeNull();
    // A lesson body is not an exam, and the reverse.
    expect(parseExamInput(ok)).toBeNull();
    expect(parseInput(exam(alice))).toBeNull();
  });

  it('signExamPass is prefixed, so a lesson signature never matches it', () => {
    const expected = createHmac('sha256', 'k'.repeat(40)).update(`exam|${alice}|fondations|linux|3|123`, 'utf8').digest('hex');
    expect(signExamPass('k'.repeat(40), alice, 'fondations', 'linux', 3, 123)).toBe(expected);
    expect(expected).not.toBe(signPass('k'.repeat(40), alice, 'fondations', 'linux', 123));
  });

  it('the worker passes the caller’s own solution and fails another learner’s', async () => {
    expect(await runReplay({ ...exam(alice), kind: 'exam', userId: alice })).toBe('passed');
    expect(await runReplay({ ...exam(bob), kind: 'exam', userId: alice })).toBe('failed');
    expect(await runReplay({ ...exam(alice), commands: ['ls'], kind: 'exam', userId: alice })).toBe('failed');
  });

  it('the handler draws the scenario from the verified caller and calls record_exam_pass', async () => {
    const env = { ...process.env };
    process.env.VITE_SUPABASE_URL = 'https://db.example';
    process.env.VITE_SUPABASE_ANON_KEY = 'anon';
    process.env.VERIFY_LESSON_SECRET = 'k'.repeat(40);
    try {
      const fetchMock = vi.fn(async (url: string) =>
        url.endsWith('/auth/v1/user')
          ? new Response(JSON.stringify({ id: alice }), { status: 200 })
          : new Response(JSON.stringify('2026-12-20T13:00:00+00:00'), { status: 200 }),
      );
      vi.stubGlobal('fetch', fetchMock);
      const res = await call({ headers: { authorization: 'Bearer jwt-of-alice' }, body: exam(alice) });
      expect(res.body).toEqual({ verified: true, verifiedAt: '2026-12-20T13:00:00+00:00' });
      const [url, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
      expect(url).toBe('https://db.example/rest/v1/rpc/record_exam_pass');
      const sent = JSON.parse(init.body as string);
      expect(sent).toMatchObject({ p_exam: 'fondations', p_env: 'linux', p_attempt: 3 });
      expect(sent.p_sig).toBe(signExamPass('k'.repeat(40), alice, 'fondations', 'linux', 3, sent.p_issued_at));

      // Bob's solution sent from Alice's account: nothing recorded.
      fetchMock.mockClear();
      const copied = await call({ headers: { authorization: 'Bearer jwt-of-alice' }, body: exam(bob) });
      expect(copied.body).toEqual({ verified: false });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      process.env = env;
      vi.unstubAllGlobals();
    }
  });
});
