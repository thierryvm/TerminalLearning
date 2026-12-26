/**
 * The pages opened before this one in the tab: what « Retour » needs to go back
 * to the page just before, and not to a page higher up. The list travels in the
 * browser's own history entries, so it survives a reload and goes with the tab;
 * nothing else is stored, nothing is sent.
 */
import { frenchPath } from '../i18n/paths';

/** Enough to walk back a long way, and a small history entry. */
const LONGEST = 50;

/** The page on screen and the ones before it, oldest first. */
let current: { page: string; before: string[] } | null = null;

/** One name per page: its language, its query and its #anchor do not make another page. */
function pageOf(pathname: string): string {
  return frenchPath(pathname).replace(/(.)\/+$/, '$1');
}

function savedTrail(state: unknown): string[] | null {
  if (typeof state !== 'object' || state === null || !('trail' in state) || !Array.isArray(state.trail)) return null;
  return state.trail.filter((page) => typeof page === 'string');
}

/** To call on every change of address. `replaced`: the entry took the place of the last one. */
export function recordVisit(pathname: string, replaced: boolean): void {
  const state: unknown = window.history.state;
  const page = pageOf(pathname);
  // An entry already seen, found again by going back or by a reload, holds its own list.
  const saved = savedTrail(state);
  // Any other is new: opened by a link of the app, or by a plain #anchor.
  const before = saved ?? (current === null ? [] : replaced ? current.before : [...current.before, current.page].slice(-LONGEST));
  current = { page, before };
  if (saved) return;
  // A plain #anchor makes an entry without the rank React Router counts on (`idx`).
  window.history.replaceState({ idx: before.length, ...(typeof state === 'object' ? state : null), trail: before }, '');
}

/**
 * How many entries to go back to leave this page for the one before it, or 0
 * when it is the first page of the tab (a link opened from an e-mail).
 */
export function stepsBack(): number {
  if (!current) return 0;
  const { page, before } = current;
  for (let i = before.length - 1; i >= 0; i--) if (before[i] !== page) return before.length - i;
  return 0;
}

/** The page above is about to take the place of a first page: nothing comes before it either. */
export function startTrailHere(): void {
  if (current) current.before = [];
}

/** The page just above, for a first page with nothing before it (French path). */
export function parentPage(pathname: string): string {
  const page = pageOf(pathname);
  if (page === '/et-apres') return '/app';
  const parent = /^(\/app\/(?:admin|teacher|reference)|\/parcours)\/./.exec(page)?.[1];
  if (parent) return parent;
  return page.startsWith('/app/') ? '/app' : '/';
}
