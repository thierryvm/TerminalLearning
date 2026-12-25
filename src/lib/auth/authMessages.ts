import { z } from 'zod';
import type { AuthCopy } from '../../app/i18n/auth';

type Messages = AuthCopy['errors'];

/** bcrypt, which stores the password, ignores everything past 72 bytes. */
const MAX_PASSWORD_BYTES = 72;

export const emailSchema = z.string().email();
const passwordSchema = z.string().min(8);
const newPasswordSchema = passwordSchema.refine((p) => new TextEncoder().encode(p).length <= MAX_PASSWORD_BYTES);

/** Null when the password can be sent. */
export function passwordProblem(password: string, t: Messages, isNew: boolean): string | null {
  if (!passwordSchema.safeParse(password).success) return t.passwordTooShort;
  if (isNew && !newPasswordSchema.safeParse(password).success) return t.passwordTooLong;
  return null;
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
