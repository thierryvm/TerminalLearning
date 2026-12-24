/**
 * Reports still waiting for the super_admin: status `open`. The status is the
 * only source, so the badge goes away when a report is handled, not merely seen.
 *
 * Best effort by design: a failure means no badge, the e-mail and the list of
 * the admin panel are still there.
 */
import { supabase } from '@/lib/supabase';

/** Sent on `window` when the admin panel has loaded or changed the reports. */
export const TICKETS_TRIAGED_EVENT = 'tl:tickets-triaged';

export async function countOpenTickets(): Promise<number> {
  if (!supabase) return 0;
  try {
    const { count, error } = await supabase
      .from('support_tickets')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open');
    return error ? 0 : (count ?? 0);
  } catch {
    return 0;
  }
}

export function announceTriage(): void {
  window.dispatchEvent(new Event(TICKETS_TRIAGED_EVENT));
}
