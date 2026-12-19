import { describe, it, expect, vi } from 'vitest';
import { requestVerifiedPass, VERIFY_LIMITS } from '@/lib/verify/requestVerifiedPass';
import { VERIFIED_PASS_COPY } from '@/app/i18n/verifiedPass';

const ok = (body: unknown, status = 200) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
const req = { lessonKey: 'navigation/pwd', env: 'linux', commands: ['pwd'] };

describe('requestVerifiedPass', () => {
  it('maps the server answers', async () => {
    expect(await requestVerifiedPass('t', req, ok({ verified: true }))).toBe('verified');
    expect(await requestVerifiedPass('t', req, ok({ verified: false }))).toBe('not-verified');
    expect(await requestVerifiedPass('t', req, ok({ error: 'x' }, 503))).toBe('unavailable');
    expect(await requestVerifiedPass('t', req, vi.fn().mockRejectedValue(new Error('offline')))).toBe('unavailable');
  });

  it('does not call the server for what it would refuse', async () => {
    const f = ok({ verified: true });
    expect(await requestVerifiedPass('t', { ...req, env: 'wsl' }, f)).toBe('skipped');
    expect(await requestVerifiedPass('t', { ...req, commands: [] }, f)).toBe('skipped');
    expect(await requestVerifiedPass('t', { ...req, commands: Array(VERIFY_LIMITS.maxCommands + 1).fill('ls') }, f)).toBe('skipped');
    expect(await requestVerifiedPass('t', { ...req, commands: ['x'.repeat(VERIFY_LIMITS.maxCommandLength + 1)] }, f)).toBe('skipped');
    expect(f).not.toHaveBeenCalled();
  });
});

describe('VERIFIED_PASS_COPY', () => {
  it('has the same statuses in both languages, translated', () => {
    expect(Object.keys(VERIFIED_PASS_COPY.en).sort()).toEqual(Object.keys(VERIFIED_PASS_COPY.fr).sort());
    for (const key of Object.keys(VERIFIED_PASS_COPY.fr) as (keyof typeof VERIFIED_PASS_COPY.fr)[]) {
      expect(VERIFIED_PASS_COPY.en[key]).not.toBe(VERIFIED_PASS_COPY.fr[key]);
      expect(VERIFIED_PASS_COPY.en[key]).not.toMatch(/[éèàùç’]/);
    }
  });
});
