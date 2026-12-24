/**
 * Reports still waiting for the super_admin: status `open`. The status is the
 * only source, so the badge goes away when a report is handled, not merely seen.
 *
 * `null` when the database did not answer: no badge then, but nobody is told that
 * nothing is waiting.
 */
import { supabase } from '@/lib/supabase';

/** Sent on `window` when the reports page has loaded or changed the reports. */
export const TICKETS_TRIAGED_EVENT = 'tl:tickets-triaged';

export async function countOpenTickets(): Promise<number | null> {
  if (!supabase) return null;
  try {
    const { count, error } = await supabase
      .from('support_tickets')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open');
    return error ? null : count;
  } catch {
    return null;
  }
}

export function announceTriage(): void {
  window.dispatchEvent(new Event(TICKETS_TRIAGED_EVENT));
}
