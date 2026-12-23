/**
 * What is new on the reports of the signed-in person (migration 058): a status
 * change or a written reply they have not seen yet.
 *
 * Best effort by design: a failure here never breaks a page, it only means no
 * badge, or a badge that stays until the next visit.
 */
import { supabase } from '@/lib/supabase';

interface TicketUpdate {
  id: string;
  owner_update_at: string | null;
  has_owner_update: boolean;
}

/** Sent on `window` once updates are marked as seen, so the badges refresh. */
export const TICKETS_SEEN_EVENT = 'tl:tickets-seen';

export async function countTicketUpdates(userId: string): Promise<number> {
  if (!supabase) return 0;
  try {
    // The filter on the owner matters for a super_admin, who can read every ticket.
    const { count, error } = await supabase
      .from('support_tickets')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('has_owner_update', true);
    return error ? 0 : (count ?? 0);
  } catch {
    return 0;
  }
}

export async function markTicketsSeen(tickets: readonly TicketUpdate[]): Promise<void> {
  const client = supabase;
  const fresh = tickets.flatMap((t) =>
    t.has_owner_update && t.owner_update_at ? [{ id: t.id, until: t.owner_update_at }] : [],
  );
  if (!client || fresh.length === 0) return;
  try {
    // The date goes back exactly as received: an update that lands after the
    // page was loaded stays unseen.
    await Promise.all(
      fresh.map((t) =>
        client.rpc('mark_support_ticket_seen', { p_ticket_id: t.id, p_seen_until: t.until }),
      ),
    );
    window.dispatchEvent(new Event(TICKETS_SEEN_EVENT));
  } catch {
    // Best effort, see the file header.
  }
}
