/**
 * useMySupportTickets — THI-325 Sprint 2.C Étape 5 (« Mes signalements »).
 *
 * Read-only counterpart of `useSupportTickets` (super_admin triage). Fetches the
 * tickets visible to the current authenticated user; RLS does the scoping: the
 * `support_tickets: user select own` policy (migration 028) means the plain
 * PostgREST query returns ONLY the caller's own rows — never another user's.
 * The query also filters on the owner: a super_admin reads every ticket through
 * their select-all policy, and this page is about their own.
 *
 * Once loaded, the updates shown on the page are marked as seen (migration 058),
 * which clears the badge of the menu. `has_owner_update` stays true in the
 * loaded list, so « Nouveau » remains visible during this visit.
 *
 * No mutation surface: the user cannot change status (no update policy for own
 * rows) — this hook intentionally exposes no updateStatus.
 *
 * Screenshots are NOT re-minted here: a regular user has no storage select
 * policy on support_screenshots (migration 030 grants super_admin only), so the
 * view shows a "capture jointe" marker rather than the image (THI-325 v1).
 */
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { markTicketsSeen } from '@/lib/support/ticketUpdates';
import { TICKET_COLUMNS, type SupportTicket } from '@/lib/hooks/useSupportTickets';

export interface UseMySupportTicketsResult {
  tickets: SupportTicket[];
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useMySupportTickets(): UseMySupportTicketsResult {
  const { user, initialized } = useAuth();
  // The id, not the object: auth-js hands out a new `user` each time the tab comes
  // back to the front, and a reload then would remove « Nouveau » during the visit.
  const userId = user?.id ?? null;
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!userId || !supabase) {
      setTickets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('support_tickets')
        .select(TICKET_COLUMNS)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (fetchError) throw new Error(fetchError.message);
      const own = (data ?? []) as SupportTicket[];
      setTickets(own);
      void markTicketsSeen(own);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Chargement des signalements impossible'));
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!initialized) return;
    /* eslint-disable react-hooks/set-state-in-effect -- async fetch on mount, setState after await (same pattern as useSupportTickets) */
    void refresh();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [initialized, refresh]);

  return { tickets, loading, error, refresh };
}
