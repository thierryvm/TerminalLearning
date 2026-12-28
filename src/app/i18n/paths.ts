import type { Locale } from './locale';

/**
 * One address per language for every page: the French page lives at its
 * path (/parcours) and its English twin under /en (/en/parcours). Both render
 * the same component, so switching language can only change the words.
 *
 * A page gets an English address only once all its text is translated:
 * add its French path here, in the same PR as its translation.
 */
const ENGLISH_READY: readonly RegExp[] = [
  /^\/$/,
  /^\/parcours$/,
  /^\/parcours\/[a-z0-9-]+$/,
  /^\/et-apres$/,
  /^\/guide-enseignant$/,
  /^\/reels$/,
  /^\/privacy$/,
  /^\/mentions-legales$/,
  /^\/conditions$/,
  /^\/story$/,
  /^\/bd$/,
  /^\/changelog$/,
  // The application: the dashboard, the lessons and the command reference.
  // Its other pages follow.
  /^\/app$/,
  /^\/app\/learn\/[a-z0-9-]+\/[a-z0-9-]+$/,
  /^\/app\/reference$/,
  /^\/app\/reference\/[a-z0-9-]+$/,
  // The account pages: the profile and the reports sent to the help form.
  /^\/app\/profile$/,
  /^\/app\/settings$/,
  // Joining a class: the invitation link keeps its `?code=…` (see localizePath).
  /^\/app\/join$/,
  // The virtual machine to repair.
  /^\/app\/machine$/,
  // Linking a Moodle account (phase 4, ADR-011).
  /^\/app\/lti$/,
  // The supervision pages: a school's teacher requests, the platform panel.
  /^\/app\/institution$/,
  /^\/app\/admin$/,
  /^\/app\/admin\/signalements$/,
  /^\/app\/support$/,
  // The teacher space: the list of classes and the page of one class.
  /^\/app\/teacher$/,
  /^\/app\/teacher\/classes\/[A-Za-z0-9-]+$/,
  // The exams that validate a level of the career paths.
  /^\/app\/epreuve\/[a-z0-9-]+$/,
  // The public check of a certificate.
  /^\/attestation\/[0-9a-f-]+$/,
];

const EN_PREFIX = '/en';

/** Language of an address: '/en' and '/en/…' are English, the rest is French. */
export function localeOfPath(pathname: string): Locale {
  return pathname === EN_PREFIX || pathname.startsWith(`${EN_PREFIX}/`) ? 'en' : 'fr';
}

/** The French path of an address in any language ('/en/parcours' → '/parcours'). */
export function frenchPath(pathname: string): string {
  if (localeOfPath(pathname) === 'fr') return pathname;
  return pathname.slice(EN_PREFIX.length) || '/';
}

/** True when the page at this French path is fully translated. */
export function hasEnglish(frPath: string): boolean {
  const clean = frPath.length > 1 ? frPath.replace(/\/+$/, '') : frPath;
  return ENGLISH_READY.some((re) => re.test(clean));
}

/**
 * Where a link to a French path must point for a reader of `locale`: the
 * English twin when it exists, the French page otherwise (never a dead link).
 */
export function localizePath(frPath: string, locale: Locale): string {
  if (locale === 'fr') return frPath;
  // What follows the path (`?code=…`, `#section`) travels with it unchanged.
  const cut = frPath.search(/[?#]/);
  const path = cut === -1 ? frPath : frPath.slice(0, cut);
  const rest = cut === -1 ? '' : frPath.slice(cut);
  if (!hasEnglish(path)) return frPath;
  return `${path === '/' ? EN_PREFIX : `${EN_PREFIX}${path}`}${rest}`;
}

/** The same page in the other language, or null when it is not translated yet. */
export function otherLanguage(pathname: string): { locale: Locale; to: string } | null {
  const fr = frenchPath(pathname);
  if (localeOfPath(pathname) === 'en') return { locale: 'fr', to: fr };
  return hasEnglish(fr) ? { locale: 'en', to: localizePath(fr, 'en') } : null;
}
