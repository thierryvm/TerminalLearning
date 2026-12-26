import { z } from 'zod';
import type { AuthCopy } from '../../app/i18n/auth';

type Messages = AuthCopy['errors'];

/** bcrypt, which stores the password, ignores everything past 72 bytes. */
const MAX_PASSWORD_BYTES = 72;

export const emailSchema = z.string().email();

/** Same number as Supabase → Authentication → Email → Minimum password length. */
export const MIN_PASSWORD_LENGTH = 16;

/** What the first lists of an attacker hold, from the longest. */
const COMMON_PIECES = [
  'terminallearning', 'motdepasse', 'azertyuiop', 'qwertyuiop', 'qsdfghjklm', 'asdfghjkl', 'password', 'zxcvbnm', 'azerty', 'qwerty', 'wxcvbn',
];

/** Fewer than this left without the pieces above: nothing of its own. */
const MIN_OWN_CHARS = 8;

/** Long but guessed at once: `aaaa…`, `motdepasse123456`, `abcdefghijklmnop`, the address of the account. */
function isTrivial(password: string, email: string): boolean {
  const lower = password.toLowerCase();
  const chars = [...lower];
  if (new Set(chars).size < 5) return true;
  for (let period = 1; period <= Math.min(10, chars.length - 1); period += 1) {
    if (chars.every((char, i) => char === chars[i % period])) return true;
  }
  const steps = chars.slice(1).map((char, i) => (char.codePointAt(0) ?? 0) - (chars[i].codePointAt(0) ?? 0));
  if (steps.every((step) => step === steps[0])) return true;

  const without = (text: string, piece: string) => text.split(piece).join('');
  const squeeze = (text: string) => text.toLowerCase().replace(/[\s.@_-]/g, '');
  const name = squeeze(email.split('@')[0].split('+')[0]);
  let own = without(squeeze(password), squeeze(email) || ' ');
  if (name.length >= 4) own = without(own, name);
  for (const piece of COMMON_PIECES) own = without(own, piece);
  return [...own.replace(/\d{3,}/g, '')].length < MIN_OWN_CHARS;
}

/**
 * Null when the password can be sent. An account opened before the rule keeps
 * its shorter password: the length is only asked of a new one.
 */
export function passwordProblem(password: string, t: Messages, isNew: boolean, email = ''): string | null {
  if (!password) return t.passwordMissing;
  if (!isNew) return null;
  if (password.length < MIN_PASSWORD_LENGTH) return t.passwordTooShort;
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return t.passwordTooLong;
  return isTrivial(password, email) ? t.weakPassword : null;
}

/** Codes of the sign-in service that call for a different action from the visitor. */
const BY_CODE = new Map<string | undefined, keyof Messages>(Object.entries({
  invalid_credentials: 'wrongCredentials',
  email_not_confirmed: 'notConfirmed',
  weak_password: 'weakPassword',
  same_password: 'samePassword',
  over_request_rate_limit: 'tooMany',
  over_email_send_rate_limit: 'tooMany',
  session_expired: 'sessionOver',
  session_not_found: 'sessionOver',
  reauthentication_needed: 'sessionOver',
} satisfies Record<string, keyof Messages>));

type Failure = { code?: string; name?: string; status?: number };

/** No answer at all. The SDK gives the same name to a failure of the service (5xx), which has a status. */
export const isOffline = (error: Failure): boolean => error.name === 'AuthRetryableFetchError' && !error.status;

/**
 * What to tell the visitor. The service answers in technical English: its own
 * text is never shown.
 */
export function authMessage(error: Failure, t: Messages): string {
  if (error.name === 'AuthSessionMissingError') return t.sessionOver;
  if (isOffline(error)) return t.offline;
  const known = BY_CODE.get(error.code);
  if (known) return t[known];
  return error.status === 429 ? t.tooMany : t.generic;
}
