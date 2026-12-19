import type { Locale } from './locale';

const STORAGE_KEY = 'auth_return_lang';

/**
 * Signing in with GitHub or Google leaves the site and comes back at
 * /auth/callback, an address without a language. The language of the page the
 * visitor left is kept for the length of that round trip, in this tab only.
 *
 * Only the word "en" is ever stored or read back: the value chooses between
 * two addresses the site already knows (i18n/paths.ts), never an address itself.
 */
export function rememberReturnLanguage(locale: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    if (locale === 'en') window.sessionStorage.setItem(STORAGE_KEY, 'en');
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage refused (private browsing): the visitor comes back in French.
  }
}

/** The language to come back in, left in place (for the words shown while waiting). */
export function peekReturnLanguage(): Locale {
  if (typeof window === 'undefined') return 'fr';
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
}

/** The language to come back in, read once. Anything but "en" is French. */
export function consumeReturnLanguage(): Locale {
  if (typeof window === 'undefined') return 'fr';
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
    return stored === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
}
