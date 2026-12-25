import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  fetchOpenRouterBudget,
  KeyBudgetError,
  OPENROUTER_KEY_URL,
  parseOpenRouterKey,
} from '@/lib/ai/keyBudget';

const FAKE_KEY = 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE_0123456789';
/** Fields documented for GET /api/v1/key, reduced to the ones that matter. */
const answer = (data: Record<string, unknown>) => ({ data: { label: 'sk-or-v1-fak...789', ...data } });

afterEach(() => vi.restoreAllMocks());

describe('parseOpenRouterKey', () => {
  it('reads what was spent and what is left under the limit', () => {
    expect(
      parseOpenRouterKey(answer({ usage: 2.9843, limit: 5, limit_remaining: 2.0157, limit_reset: null })),
    ).toEqual({ used: 2.9843, limit: 5, remaining: 2.0157, reset: null });
  });

  it('uses the remaining amount of the provider, not limit minus usage, when the limit resets', () => {
    expect(
      parseOpenRouterKey(answer({ usage: 40, limit: 10, limit_remaining: 7, limit_reset: 'monthly' })),
    ).toEqual({ used: 40, limit: 10, remaining: 7, reset: 'monthly' });
  });

  it('knows a key without a limit, and never shows a negative amount', () => {
    expect(parseOpenRouterKey(answer({ usage: 1, limit: null, limit_remaining: null }))).toEqual({
      used: 1, limit: null, remaining: null, reset: null,
    });
    expect(parseOpenRouterKey(answer({ usage: 6, limit: 5, limit_remaining: -1 })).remaining).toBe(0);
  });

  it.each([
    ['nothing', undefined],
    ['no data', {}],
    ['a text amount', answer({ usage: '2.98', limit: null })],
    ['a limit without what is left', answer({ usage: 1, limit: 5, limit_remaining: null })],
    ['no limit field', answer({ usage: 1 })],
  ])('refuses %s instead of inventing an amount', (_name, payload) => {
    expect(() => parseOpenRouterKey(payload)).toThrow(KeyBudgetError);
  });
});

describe('fetchOpenRouterBudget', () => {
  it('sends the key in the Authorization header only, without cookies', async () => {
    const spy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json(answer({ usage: 1, limit: 5, limit_remaining: 4 })));
    await fetchOpenRouterBudget(FAKE_KEY);
    const [url, init] = spy.mock.calls[0];
    expect(url).toBe(OPENROUTER_KEY_URL);
    expect(init?.credentials).toBe('omit');
    expect(init?.headers).toEqual({ Authorization: `Bearer ${FAKE_KEY}` });
    expect(init?.body).toBeUndefined();
  });

  it.each([
    [401, 'invalid_key'],
    [403, 'unavailable'],
    [429, 'rate_limited'],
    [500, 'unavailable'],
  ])('turns HTTP %i into %s without leaking the key', async (status, code) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(`bad key ${FAKE_KEY}`, { status }));
    const err: unknown = await fetchOpenRouterBudget(FAKE_KEY).catch((e: unknown) => e);
    expect(err).toMatchObject({ code });
    expect(String(err)).not.toContain(FAKE_KEY);
  });

  it('handles a failed request and an answer that is not JSON', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(fetchOpenRouterBudget(FAKE_KEY)).rejects.toMatchObject({ code: 'network' });
    spy.mockResolvedValueOnce(new Response('<html>'));
    await expect(fetchOpenRouterBudget(FAKE_KEY)).rejects.toMatchObject({ code: 'unavailable' });
  });
});
