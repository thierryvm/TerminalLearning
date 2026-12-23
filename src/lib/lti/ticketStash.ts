/**
 * Moves the LTI launch ticket out of the address bar (phase 4, lot 2a).
 *
 * api/lti/launch redirects to /app/lti#ticket=…. stashOnLoad.ts, the first
 * import of main.tsx, calls this before the router and Sentry load, so the ticket never reaches an error report, an analytics
 * hit or the history: it goes to sessionStorage (this tab only, survives the
 * sign-in redirect) and the fragment is dropped with history.replaceState.
 * Browser-only file: nothing from node:crypto here.
 */
export const LTI_TICKET_KEY = 'tl_lti_ticket';

const PAGE = /^\/(en\/)?app\/lti\/?$/;
/** Same ceiling as api/lti/link and link_lti_account (4096 characters in all). */
const TICKET = /^(?=.{1,4096}$)[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/;

type Loc = Pick<Location, 'pathname' | 'search' | 'hash'>;

export function stashLtiTicket(
  loc: Loc = window.location,
  storage: Pick<Storage, 'setItem'> = window.sessionStorage,
  hist: Pick<History, 'replaceState' | 'state'> = window.history,
): void {
  if (!PAGE.test(loc.pathname) || !loc.hash) return;
  const params = new URLSearchParams(loc.hash.slice(1));
  const ticket = params.get('ticket');
  try {
    if (ticket && TICKET.test(ticket)) storage.setItem(LTI_TICKET_KEY, ticket);
  } catch {
    // Storage blocked: the page will ask to start again from Moodle.
  }
  hist.replaceState(hist.state, '', `${loc.pathname}${loc.search}`);
}

export function readStashedTicket(storage: Pick<Storage, 'getItem'> = window.sessionStorage): string | null {
  try {
    const v = storage.getItem(LTI_TICKET_KEY);
    return v && TICKET.test(v) ? v : null;
  } catch {
    return null;
  }
}

export function clearStashedTicket(storage: Pick<Storage, 'removeItem'> = window.sessionStorage): void {
  try {
    storage.removeItem(LTI_TICKET_KEY);
  } catch {
    // nothing to clear
  }
}
