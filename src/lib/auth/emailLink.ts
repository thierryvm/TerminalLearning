/**
 * The link of our emails: /auth/callback#signup=… or #recovery=…, written by
 * supabase/email-templates/. Its token opens the account once, on any device,
 * and only when the visitor presses a button: the antivirus of a mailbox opens
 * links too, and must not use it up.
 *
 * First import of main.tsx: the token leaves the address before the router,
 * Sentry and the audience measurement can read it. It stays in memory only.
 */
export interface EmailLink {
  kind: 'signup' | 'recovery';
  token: string;
}

const LINK = /^#(signup|recovery)=([\w-]{20,200})$/;

function takeFromAddress(): EmailLink | null {
  if (typeof window === 'undefined' || window.location.pathname !== '/auth/callback') return null;
  const [, kind, token] = LINK.exec(window.location.hash) ?? [];
  if (!token) return null;
  window.history.replaceState(window.history.state, '', window.location.pathname);
  return { kind: kind as EmailLink['kind'], token };
}

let pending = takeFromAddress();

export const pendingEmailLink = (): EmailLink | null => pending;

/** Once used, or refused for good. */
export function dropEmailLink(): void {
  pending = null;
}

// Another link pasted into this very page changes only the end of the address:
// the browser loads nothing, and the token would stay on screen, unused.
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    if (window.location.pathname === '/auth/callback' && LINK.test(window.location.hash)) window.location.reload();
  });
}
