/**
 * What an API key has spent, and what is left under its own limit.
 *
 * Only OpenRouter tells this to an ordinary key (`GET /api/v1/key`). The
 * balance of the whole OpenRouter account needs a management key, and Anthropic
 * asks for an admin key: a learner must never paste either of those here, so
 * the page links to the provider's own billing page instead.
 *
 * Security invariants, same as the provider modules:
 *  - the key only appears in the Authorization header;
 *  - `credentials: 'omit'`, nothing stored, nothing logged;
 *  - errors carry a code, never the key nor the provider's message.
 */
import type { Provider } from './keyManager';

export const OPENROUTER_KEY_URL = 'https://openrouter.ai/api/v1/key';

/** Page of the provider where the owner of the account sees the balance. */
export const BILLING_URLS: Readonly<Partial<Record<Provider, string>>> = {
  openrouter: 'https://openrouter.ai/settings/credits',
  anthropic: 'https://platform.claude.com/spending/billing',
};

export type BudgetReset = 'daily' | 'weekly' | 'monthly';

export interface KeyBudget {
  /** US dollars spent with this key since it was created. */
  used: number;
  /** Spending limit of the key in US dollars; `null` when it has none. */
  limit: number | null;
  /** US dollars left under that limit, never negative; `null` without a limit. */
  remaining: number | null;
  /** How often the limit starts again; `null` when it never does. */
  reset: BudgetReset | null;
}

export type KeyBudgetErrorCode = 'invalid_key' | 'rate_limited' | 'network' | 'unavailable';

export class KeyBudgetError extends Error {
  readonly code: KeyBudgetErrorCode;
  constructor(code: KeyBudgetErrorCode) {
    super(`Key budget unavailable: ${code}`);
    this.name = 'KeyBudgetError';
    this.code = code;
  }
}

const RESETS: readonly BudgetReset[] = ['daily', 'weekly', 'monthly'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Reads the provider's answer; throws rather than showing a made-up amount. */
export function parseOpenRouterKey(payload: unknown): KeyBudget {
  const data = isRecord(payload) ? payload.data : undefined;
  if (!isRecord(data) || !isAmount(data.usage)) throw new KeyBudgetError('unavailable');

  const used = Math.max(0, data.usage);
  if (data.limit === null) return { used, limit: null, remaining: null, reset: null };
  if (!isAmount(data.limit) || !isAmount(data.limit_remaining)) {
    throw new KeyBudgetError('unavailable');
  }
  return {
    used,
    limit: data.limit,
    remaining: Math.max(0, data.limit_remaining),
    reset: RESETS.find((r) => r === data.limit_reset) ?? null,
  };
}

/** Asks OpenRouter about the key. The browser calls it directly, without our servers. */
export async function fetchOpenRouterBudget(
  apiKey: string,
  signal?: AbortSignal,
): Promise<KeyBudget> {
  let res: Response;
  try {
    res = await fetch(OPENROUTER_KEY_URL, {
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      signal,
      headers: { Authorization: `Bearer ${apiKey}` },
    });
  } catch {
    throw new KeyBudgetError('network');
  }
  // Not 403: at OpenRouter it can also mean a spending limit, on a valid key.
  if (res.status === 401) throw new KeyBudgetError('invalid_key');
  if (res.status === 429) throw new KeyBudgetError('rate_limited');
  if (!res.ok) throw new KeyBudgetError('unavailable');

  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    throw new KeyBudgetError('unavailable');
  }
  return parseOpenRouterKey(payload);
}
