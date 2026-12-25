import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '../../app/types/database';
import type { Locale } from '../../app/i18n/locale';

/**
 * Getting back in with a link received by email.
 *
 * The link opens /auth/callback signed in, like the return from GitHub or
 * Google. Only the SDK's PASSWORD_RECOVERY event tells the two apart, so it is
 * written down here for AuthCallback, which then asks for a new password.
 */
const USER_KEY = 'auth_recovery_user';
const LANGUAGE_KEY = 'auth_recovery_lang';
const CALLBACK_PATH = '/auth/callback';
/** Past this, a page left open asks for a new link instead of a new password. */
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

/** True while this account still has to choose the password it asked for. */
export function isRecovering(userId: string): boolean {
  const [id, until] = (recovering ?? read(tab, USER_KEY) ?? '').split(' ');
  return id === userId && Date.now() < Number(until);
}

export function endRecovery(): void {
  setRecoveringUser(null);
}

/**
 * True when a link brought the visitor here without letting them in: expired or
 * already used (`otp_expired`), or opened in another browser than the one that
 * asked for it (the SDK leaves `code` in the address when it cannot use it).
 * Giving up on the GitHub or Google page is not a failed link.
 */
export function isFailedLink(location: Pick<Location, 'search' | 'hash'>): boolean {
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.replace(/^#/, ''));
  return query.has('code') || [query, fragment].some((p) => p.get('error_code') === 'otp_expired');
}

/** The link opens in a new tab: its language is kept for the device, not the tab. */
export function rememberRecoveryLanguage(locale: Locale): void {
  write(device, LANGUAGE_KEY, locale);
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
