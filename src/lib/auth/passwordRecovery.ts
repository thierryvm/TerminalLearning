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

/** The visitor is signed in and has a password to choose, within the time limit. */
export function startRecovery(userId: string): void {
  setRecoveringUser(userId);
}

export function endRecovery(): void {
  setRecoveringUser(null);
}

/**
 * - `spent`: already used, expired, or replaced by a more recent one.
 * - `over`: it did work, but the page was left too long, or the account signed out.
 */
export type LinkFailure = 'spent' | 'over';

/**
 * True when a link brought the visitor here without letting them in: refused by
 * the service (`otp_expired`), or `code` left in the address by the SDK, which
 * could not use it. Giving up on the GitHub or Google page is not a failed link.
 */
export function isFailedLink(location: Pick<Location, 'search' | 'hash'>): boolean {
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.replace(/^#/, ''));
  return query.has('code') || [query, fragment].some((p) => p.get('error_code') === 'otp_expired');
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

/** This browser has just created this account, and knows its password. */
export function rememberSignUp(userId: string, locale: Locale): void {
  rememberRecovery(locale);
  write(device, SIGN_UP_KEY, userId);
}

/** Two requests this far apart are not one person clicking twice. */
const SAME_REQUEST_MS = 30_000;

/**
 * Whether the password given at sign-up is surely the one of the person who
 * reads the mailbox. Not when the link is opened in another browser: someone
 * else may have signed up with that address. Nor when the account was already
 * waiting for its confirmation: the service then keeps the first password given,
 * and drops the new one without a word.
 */
export function ownsSignUpPassword(user: Pick<User, 'id' | 'created_at' | 'confirmation_sent_at'>): boolean {
  const here = read(device, SIGN_UP_KEY) === user.id;
  write(device, SIGN_UP_KEY, null);
  const waited = Date.parse(user.confirmation_sent_at ?? '') - Date.parse(user.created_at);
  return here && waited < SAME_REQUEST_MS;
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
