import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '../../app/types/database';
import type { Locale } from '../../app/i18n/locale';
import { peekReturnTo, setReturnTo } from './returnToStorage';

/**
 * Getting back in with a link received by email.
 *
 * The link opens /auth/callback signed in, like the return from GitHub or
 * Google. Only the SDK's PASSWORD_RECOVERY event tells the two apart, so it is
 * written down here for AuthCallback, which then asks for a new password.
 */
const USER_KEY = 'auth_recovery_user';
const LANGUAGE_KEY = 'auth_recovery_lang';
const DESTINATION_KEY = 'auth_recovery_to';
const SIGN_UP_KEY = 'auth_signup_link';
const CALLBACK_PATH = '/auth/callback';
/** Past this, a page left open signs out and asks for a new link. */
const RECOVERY_MS = 15 * 60 * 1000;

function write(storage: () => Storage, key: string, value: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {
    // Storage refused (private browsing): the page falls back to its defaults.
  }
}

function read(storage: () => Storage, key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

const tab = () => window.sessionStorage;
const device = () => window.localStorage;

/** `<account id> <end time>`, kept outside storage too, for browsers that refuse it. */
let recovering: string | null = null;

function setRecoveringUser(id: string | null): void {
  recovering = id && `${id} ${Date.now() + RECOVERY_MS}`;
  write(tab, USER_KEY, recovering);
}

/**
 * Listen from the moment the client exists: the event is sent once, as soon as
 * the code of the link is exchanged, possibly before React has mounted. The SDK
 * also repeats it to the other open tabs, which must not change page.
 */
export function watchPasswordRecovery(client: SupabaseClient<Database>): void {
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') setRecoveringUser(null);
    if (event === 'PASSWORD_RECOVERY' && session && window.location.pathname === CALLBACK_PATH) {
      setRecoveringUser(session.user.id);
    }
  });
}

/**
 * Milliseconds left to this account to choose the password it asked for, zero or
 * less once the time is over. Null when it did not come here for that.
 */
export function recoveryTimeLeft(userId: string): number | null {
  const [id, until] = (recovering ?? read(tab, USER_KEY) ?? '').split(' ');
  return id === userId ? Number(until) - Date.now() : null;
}

export function endRecovery(): void {
  setRecoveringUser(null);
}

/**
 * - `spent`: already used, or expired.
 * - `elsewhere`: opened in another browser than the one that asked for it.
 * - `over`: it did work, but the page was left too long, or the account signed out.
 */
export type LinkFailure = 'spent' | 'elsewhere' | 'over';

/**
 * Why a link brought the visitor here without letting them in, or null when none
 * did: giving up on the GitHub or Google page is not a failed link. The service
 * says `otp_expired` for a spent link; the SDK leaves `code` in the address when
 * this browser cannot use it.
 */
export function failedLink(location: Pick<Location, 'search' | 'hash'>): LinkFailure | null {
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.replace(/^#/, ''));
  if ([query, fragment].some((p) => p.get('error_code') === 'otp_expired')) return 'spent';
  return query.has('code') ? 'elsewhere' : null;
}

/**
 * The link opens in a new tab: the language, and the page the visitor was trying
 * to reach (a class invitation), are kept for the device, not the tab. Each
 * request replaces what the previous one left.
 */
export function rememberRecovery(locale: Locale): void {
  write(device, LANGUAGE_KEY, locale);
  write(device, DESTINATION_KEY, peekReturnTo());
}

/**
 * The link that confirms a new account comes back to the same page. Nothing in
 * the answer tells it from GitHub or Google, so the request leaves a note, which
 * a departure to GitHub or Google takes away.
 */
export function rememberSignUp(locale: Locale): void {
  rememberRecovery(locale);
  write(device, SIGN_UP_KEY, '1');
}

export function forgetSignUp(): void {
  write(device, SIGN_UP_KEY, null);
}

/** True, once, when this browser is waiting for the link of a new account. */
export function takeSignUp(): boolean {
  const waiting = read(device, SIGN_UP_KEY) !== null;
  forgetSignUp();
  return waiting;
}

/** Gives that page to this tab, once. It is validated when read (returnToStorage). */
export function takeRecoveryDestination(): void {
  const destination = read(device, DESTINATION_KEY);
  write(device, DESTINATION_KEY, null);
  if (destination) setReturnTo(destination);
}

/** Language of the page asked from; on another device, the browser's own. */
export function recoveryLanguage(): Locale {
  const stored = read(device, LANGUAGE_KEY);
  if (stored === 'fr' || stored === 'en') return stored;
  if (typeof navigator === 'undefined') return 'fr';
  return /^fr\b/i.test(navigator.language || 'fr') ? 'fr' : 'en';
}

/** GitHub and Google accounts have no password here, and must not gain one. */
export function hasPassword(user: Pick<User, 'identities' | 'app_metadata'>): boolean {
  const fromIdentities = user.identities?.map((identity) => identity.provider);
  const providers: unknown = fromIdentities?.length ? fromIdentities : user.app_metadata?.providers;
  return Array.isArray(providers) && providers.includes('email');
}
