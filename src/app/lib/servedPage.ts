import { keepReadingPlace } from './readingPlace';
import { repeatEarlyClick } from './earlyClick';
import { reloadWithFreshAssets } from './assetRepair';

let waiting = false;
/** True as long as the served text is all the visitor has, its code on the way or lost: an automatic reload would take that text away, offline for good (main.tsx). */
export const stillServed = (): boolean => waiting;

/** How long the entrance animations stay off after the served text is replaced. */
const SETTLE_MS = 1500;

const RELOAD_NOTICE = {
  fr: { text: 'La page est lisible, mais ses boutons n\'ont pas pu se charger.', action: 'Recharger' },
  en: { text: 'You can read this page, but its buttons could not load.', action: 'Reload' },
} as const;

function showReloadNotice(): void {
  const copy = RELOAD_NOTICE[document.documentElement.lang === 'en' ? 'en' : 'fr'];
  const notice = document.createElement('div');
  notice.setAttribute('role', 'status');
  notice.className = 'fixed inset-x-3 bottom-3 z-50 flex flex-wrap items-center justify-center gap-x-4 rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] px-4 py-2 text-sm text-[var(--github-text-primary)]';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'min-h-11 text-emerald-400 hover:text-emerald-300 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50';
  button.textContent = copy.action;
  button.addEventListener('click', reloadWithFreshAssets);
  notice.append(copy.text, button);
  document.body.append(notice);
}

/**
 * Most pages are served with their content (scripts/prerender.mjs), and React
 * replaces it on its first render. The page's code is loaded first: the visitor
 * keeps reading instead of seeing the text give way to a loader (five seconds
 * without a word on a phone, measured on 26/12/2026).
 *
 * `pageCode` says whether that code arrived. If it did not, the text stays: it is
 * worth more than an error screen.
 */
export async function takeOver(root: HTMLElement, pageCode: Promise<boolean>, start: () => void): Promise<void> {
  // Nothing to read yet: an empty page (dev server), or only its loader.
  if (!root.hasChildNodes() || root.querySelector('[data-loading]')) return start();
  waiting = true;
  if (!(await pageCode)) {
    showReloadNotice();
    // The page reloads by itself if its files come back.
    return void window.tlRepairPage?.();
  }
  waiting = false;
  // The entrance animations of that first render are skipped, then work as usual on scroll.
  root.classList.add('tl-served');
  const giveBack = keepReadingPlace(root);
  const repeat = repeatEarlyClick(root);
  start();
  giveBack();
  repeat();
  setTimeout(() => root.classList.remove('tl-served'), SETTLE_MS);
}
