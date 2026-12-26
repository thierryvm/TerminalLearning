import type { User } from '@supabase/supabase-js';
import type { Locale } from '../../app/i18n/locale';
import { withoutReelMark } from '../../app/data/reelTips';
import { peekReturnTo, setReturnTo } from './returnToStorage';

/**
 * What a browser keeps while it waits for one of our emails. The email opens in
 * a new tab: the language, and the page the visitor was trying to reach (a class
 * invitation), are kept for the device, not the tab.
 */
const LANGUAGE_KEY = 'auth_recovery_lang';
const DESTINATION_KEY = 'auth_recovery_to';
/** The computer may serve someone else after that. */
const DESTINATION_MS = 60 * 60 * 1000;

function write(key: string, value: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage refused (private browsing): the page falls back to its defaults.
  }
}

function read(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Each request replaces what the previous one left. */
export function rememberEmailReturn(locale: Locale): void {
  write(LANGUAGE_KEY, locale);
  const page = peekReturnTo();
  // A Moodle launch lives in its own tab: the new one could not go on with it.
  const kept = page && !page.startsWith('/app/lti');
  write(DESTINATION_KEY, kept ? `${Date.now()} ${withoutReelMark(page)}` : null);
}

/** Gives that page to this tab, once. It is validated when read (returnToStorage). */
export function takeEmailDestination(): void {
  const [at, page] = (read(DESTINATION_KEY) ?? '').split(' ');
  write(DESTINATION_KEY, null);
  if (page && Date.now() - Number(at) < DESTINATION_MS) setReturnTo(page);
}

/** Language of the page asked from; on another device, the browser's own. */
export function emailLanguage(): Locale {
  const stored = read(LANGUAGE_KEY);
  if (stored === 'fr' || stored === 'en') return stored;
  if (typeof navigator === 'undefined') return 'fr';
  return /^fr\b/i.test(navigator.language || 'fr') ? 'fr' : 'en';
}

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

/** GitHub and Google accounts have no password here, and must not gain one. */
export function hasPassword(user: Pick<User, 'identities' | 'app_metadata'>): boolean {
  const fromIdentities = user.identities?.map((identity) => identity.provider);
  const providers: unknown = fromIdentities?.length ? fromIdentities : user.app_metadata?.providers;
  return Array.isArray(providers) && providers.includes('email');
}
