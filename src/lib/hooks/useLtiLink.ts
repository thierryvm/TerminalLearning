/**
 * Sends the stashed Moodle launch ticket to /api/lti/link (phase 4, lot 2a)
 * with the signed-in user's JWT. One click = one call; the ticket leaves the
 * tab's storage once the server has given a final answer.
 */
import { useCallback, useState } from 'react';

import { isLtiLinkErrorCode, type LtiLinkErrorCode } from '@/app/i18n/lti';
import { clearStashedTicket, readStashedTicket } from '@/lib/lti/ticketStash';

export interface LtiLinked {
  platform: string;
  alreadyLinked: boolean;
  takenOver: boolean;
}

export type LtiLinkState =
  | { status: 'idle' }
  | { status: 'linking' }
  | { status: 'linked'; result: LtiLinked }
  | { status: 'error'; code: LtiLinkErrorCode };

/** Codes after which retrying in this tab cannot help. */
const FINAL: ReadonlySet<LtiLinkErrorCode> = new Set([
  'invalid_ticket', 'expired', 'ticket_used', 'platform_unavailable', 'browser_mismatch',
]);

export async function postLtiLink(
  ticket: string,
  accessToken: string,
  takeOver = false,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; result: LtiLinked } | { ok: false; code: LtiLinkErrorCode }> {
  try {
    const res = await fetchImpl('/api/lti/link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(takeOver ? { ticket, takeOver: true } : { ticket }),
      credentials: 'same-origin',
    });
    const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (res.ok && body?.linked === true && typeof body.platform === 'string') {
      return {
        ok: true,
        result: { platform: body.platform, alreadyLinked: body.alreadyLinked === true, takenOver: body.takenOver === true },
      };
    }
    return { ok: false, code: isLtiLinkErrorCode(body?.error) ? body.error : 'unavailable' };
  } catch {
    return { ok: false, code: 'unavailable' };
  }
}

export function useLtiLink(accessToken: string | undefined) {
  const [state, setState] = useState<LtiLinkState>(() =>
    readStashedTicket() ? { status: 'idle' } : { status: 'error', code: 'no_ticket' },
  );

  const link = useCallback(async (takeOver = false) => {
    const ticket = readStashedTicket();
    if (!ticket) return setState({ status: 'error', code: 'no_ticket' });
    if (!accessToken) return setState({ status: 'error', code: 'signed_out' });
    setState({ status: 'linking' });
    const r = await postLtiLink(ticket, accessToken, takeOver);
    if (r.ok) {
      clearStashedTicket();
      setState({ status: 'linked', result: r.result });
    } else {
      if (FINAL.has(r.code)) clearStashedTicket();
      setState({ status: 'error', code: r.code });
    }
  }, [accessToken]);

  return { state, link };
}
