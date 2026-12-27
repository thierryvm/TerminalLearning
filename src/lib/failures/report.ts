/**
 * The journal of failures (migration 063), read in /app/admin: when Python or
 * the Linux machine breaks in someone's browser, the page says so, for everyone,
 * account or not. It sends a code, the page, the browser and the name of the
 * error, without the session of whoever is signed in. Never who, nor what was
 * typed: do not add a free text here.
 *
 * Nothing waits for it and nothing breaks with it.
 */
import { callAnonymously } from '../anonymousCall';
import { browserOf, osOf } from './device';

export type FailureSystem = 'python' | 'machine';

/** Previews, tests and local servers share the production database: they stay out of the journal. */
const SITE = /^(www\.)?terminallearning\.dev$/;
export const isLiveSite = (): boolean => SITE.test(window.location.hostname);
const told = new Set<string>();

/** `navigation/pwd` for a lesson, `epreuve/fondations`, `machine`, or null outside the application. */
export function placeOf(pathname: string): string | null {
  const [, app, page, first, second] = pathname.replace(/^\/en(?=\/)/, '').split('/');
  if (app !== 'app' || !page) return null;
  if (page === 'learn') return first && second ? `${first}/${second}` : null;
  return page === 'epreuve' && first ? `epreuve/${first}` : page;
}

/** `kind`: a short code of [a-z_], with its words in i18n/failures.ts. Once a page for each failure. */
export function reportFailure(system: FailureSystem, kind: string, detail = ''): void {
  if (!isLiveSite()) return;
  const place = placeOf(window.location.pathname);
  const key = [system, kind, place, detail].join(' ');
  if (!place || told.has(key)) return;
  told.add(key);
  void (async () => {
    const { isCrawlerUserAgent } = await import('@/lib/sentry');
    const ua = navigator.userAgent;
    if (isCrawlerUserAgent(ua)) return;
    callAnonymously('report_failure', {
      p_system: system, p_kind: kind, p_place: place, p_browser: browserOf(ua), p_os: osOf(ua, navigator.maxTouchPoints), p_detail: detail,
    });
  })().catch(() => {});
}
