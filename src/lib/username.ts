import { accountName } from '@/lib/accountName';
import type { User } from '@supabase/supabase-js';
import { MAX_ACCOUNT_LENGTH, isAccountName, isTakenName } from '@/app/data/commands/account';

/** Key of the terminal nickname in the account's `user_metadata` (writable by its owner only). */
export const TERMINAL_NAME_KEY = 'terminal_name';

/**
 * A name as a Unix account writes it: lower case, no accent, letters, digits
 * and hyphens, a letter first, 16 characters at most. Undefined when nothing
 * usable is left (`王`, `!!!`). A name the simulated machine already uses
 * (`alice`, `root`) gets a `1`, as an administrator would do.
 */
export function toAccountName(raw: string): string | undefined {
  // An email address, even typed by mistake, never becomes a name on screen.
  if (raw.includes('@')) return undefined;
  const name = raw
    .slice(0, 200)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .slice(0, MAX_ACCOUNT_LENGTH)
    .replace(/-+$/, '');
  // `user` is the name everyone starts with, not someone else's.
  if (!name || name === 'user') return undefined;
  const free = isTakenName(name) ? `${name.slice(0, MAX_ACCOUNT_LENGTH - 1)}1` : name;
  return isAccountName(free) ? free : undefined;
}

/** The nickname the learner chose on their profile, as they typed it. */
export function chosenTerminalName(user: User | null): string {
  const value: unknown = user?.user_metadata?.[TERMINAL_NAME_KEY];
  return typeof value === 'string' ? value : '';
}

/**
 * The name the terminal takes when the learner chose none: the first word of
 * the profile name, else the GitHub login. Never the email address, which must
 * not end up on a shared screen or a screenshot.
 */
export function defaultTerminalName(user: User | null): string | undefined {
  const meta = user?.user_metadata ?? {};
  for (const value of [accountName(user), meta.user_name, meta.preferred_username] as unknown[]) {
    if (typeof value !== 'string') continue;
    const name = toAccountName(value.trim().split(/\s+/)[0] ?? '');
    if (name) return name;
  }
  return undefined;
}

/** The learner's account name in the terminal; undefined for a guest, who stays `user`. */
export function terminalAccount(user: User | null): string | undefined {
  if (!user) return undefined;
  return toAccountName(chosenTerminalName(user)) ?? defaultTerminalName(user);
}
