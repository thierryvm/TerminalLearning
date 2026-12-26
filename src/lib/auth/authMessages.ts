import { z } from 'zod';
import type { AuthCopy } from '../../app/i18n/auth';

type Messages = AuthCopy['errors'];

/** bcrypt, which stores the password, ignores everything past 72 bytes. */
const MAX_PASSWORD_BYTES = 72;

export const emailSchema = z.string().email();

/** Same number as Supabase → Authentication → Email → Minimum password length. */
export const MIN_PASSWORD_LENGTH = 16;

/** Long but guessed at once: `aaaa…`, `motdepassemotdepasse`, `1234567890123456`, `abcdefghijklmnop`. */
function isTrivial(password: string): boolean {
  const chars = [...password.toLowerCase()];
  if (new Set(chars).size < 5) return true;
  const half = Math.floor(chars.length / 2);
  for (let period = 1; period <= Math.max(half, 10); period += 1) {
    if (chars.every((char, i) => char === chars[i % period])) return true;
  }
  const steps = chars.slice(1).map((char, i) => (char.codePointAt(0) ?? 0) - (chars[i].codePointAt(0) ?? 0));
  return steps.every((step) => step === steps[0]);
}

/**
 * Null when the password can be sent. An account opened before the rule keeps
 * its shorter password: the length is only asked of a new one.
 */
export function passwordProblem(password: string, t: Messages, isNew: boolean): string | null {
  if (!password) return t.passwordMissing;
  if (!isNew) return null;
  if (password.length < MIN_PASSWORD_LENGTH) return t.passwordTooShort;
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return t.passwordTooLong;
  return isTrivial(password) ? t.weakPassword : null;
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
