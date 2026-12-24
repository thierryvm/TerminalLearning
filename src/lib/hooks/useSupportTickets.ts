/**
 * useSupportTickets — THI-320 Sprint 2.C Étape 4 (AdminPanel tickets section).
 *
 * Fetches every support ticket for the super_admin triage dashboard. RLS does
 * the authorization: the `super_admin select all` / `super_admin update all`
 * policies (migration 028) mean the plain PostgREST query is auto-scoped — a
 * non-super_admin gets an empty list, never another user's rows. The UI is also
 * gated by <RequireRole allowed={['super_admin']}> (defense in depth).
 *
 * Status changes go through a normal UPDATE; the `log_support_ticket_status_change`
 * trigger (migration 028) writes the transition to admin_audit_log on its own —
 * the client never touches the audit table.
 *
 * Screenshots: the value stored in `screenshot_url` is a signed URL whose TTL
 * (1h, see submitTicket.ts) has long expired by triage time. `getFreshScreenshotUrl`
 * re-mints a short-lived URL at read time using the super_admin storage select-all
 * policy (migration 030) — the stored value is only used to recover the object path.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { announceTriage } from '@/lib/support/openTickets';
import { SUPPORT_BUCKET } from '@/lib/support/submitTicket';
import type { SupportTicketStatus, SupportTicketType } from '@/app/types/database';

export interface SupportTicket {
  id: string;
  user_id: string;
  type: SupportTicketType;
  description: string;
  screenshot_url: string | null;
  status: SupportTicketStatus;
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  /** Reply of the super_admin; the dates are set by the server (migration 058). */
  admin_reply: string | null;
  replied_at: string | null;
  owner_update_at: string | null;
  owner_seen_at: string | null;
  /** True while the owner has not seen the last status change or reply. */
  has_owner_update: boolean;
}

export const TICKET_COLUMNS =
  'id, user_id, type, description, screenshot_url, status, created_at, resolved_at, resolved_by, admin_reply, replied_at, owner_update_at, owner_seen_at, has_owner_update';

/** Mirror of the CHECK of migration 058. */
export const REPLY_MAX = 4000;

// Fresh signed URL TTL when the super_admin opens a screenshot. Short by design:
// the URL is an anonymous bearer, so we keep the exposure window tight.
const SIGNED_URL_TTL_SECONDS = 3600;
const SIGN_PATH_MARKER = `/object/sign/${SUPPORT_BUCKET}/`;

export interface UseSupportTicketsResult {
  tickets: SupportTicket[];
  loading: boolean;
  error: Error | null;
  updatingId: string | null;
  deletingId: string | null;
  updateStatus: (id: string, next: SupportTicketStatus) => Promise<boolean>;
  deleteTicket: (id: string) => Promise<boolean>;
  /** Send or replace the reply shown to the owner; an empty text removes it. */
  sendReply: (id: string, reply: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

/**
 * Recover the storage object path (`{userId}/{uuid}.{ext}`) from a stored signed
 * URL. Pure + exported for unit testing. Returns null for any URL that does not
 * carry the expected `/object/sign/<bucket>/` segment (malformed / tampered).
 */
export function parseScreenshotPath(storedUrl: string): string | null {
  const idx = storedUrl.indexOf(SIGN_PATH_MARKER);
  if (idx === -1) return null;
  const after = storedUrl.slice(idx + SIGN_PATH_MARKER.length);
  const [rawPath] = after.split('?');
  if (!rawPath) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }
  // Defense in depth: reject path traversal even though the DB CHECK (migration
  // 031, end-anchored) already constrains the stored URL. The check runs after
  // decode so an encoded `%2e%2e` can't slip through.
  if (decoded.includes('..')) return null;
  return decoded;
}

/**
 * Re-mint a fresh signed URL for a stored (expired) screenshot URL. Relies on the
 * super_admin storage select-all policy. Returns null if the URL is unparseable
 * or the sign call fails — callers render a "capture indisponible" fallback.
 */
export async function getFreshScreenshotUrl(storedUrl: string): Promise<string | null> {
  if (!supabase) return null;
  const path = parseScreenshotPath(storedUrl);
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from(SUPPORT_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

async function fetchTickets(): Promise<SupportTicket[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('support_tickets')
    .select(TICKET_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as SupportTicket[];
}

export function useSupportTickets(): UseSupportTicketsResult {
  const { user, initialized } = useAuth();
  // The id, not the object: auth-js hands out a new `user` each time the tab comes
  // back to the front, and a reload then would close a reply being written.
  const userId = user?.id ?? null;
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  // Live guard against re-entrant updates: a ref reads the current value even
  // before a pending setUpdatingId has flushed, unlike a closure-captured state.
  const updatingIdRef = useRef<string | null>(null);
  const deletingIdRef = useRef<string | null>(null);
  // Guard setState against an update/delete resolving after unmount (navigation
  // away mid-flight) — same pattern as ScreenshotViewer below (code-reviewer).
  const isMountedRef = useRef(true);
  useEffect(() => () => { isMountedRef.current = false; }, []);
  // Mirror `tickets` into a ref so updateStatus can read the current row (to
  // preserve an existing resolution stamp when closing) WITHOUT taking `tickets`
  // as a useCallback dep — that would rebuild the callback on every ticket change
  // and re-render every TicketCard it's passed to (Sourcery PR #377). The ref is
  // always current by the time a user-triggered updateStatus runs.
  const ticketsRef = useRef<SupportTicket[]>([]);
  useEffect(() => { ticketsRef.current = tickets; }, [tickets]);

  // Counts the starts and ends of changes: a list read around one of them may be older.
  const changesRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!userId || !supabase) {
      setTickets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setTickets(await fetchTickets());
      announceTriage();
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Chargement des tickets impossible'));
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!initialized) return;
    /* eslint-disable react-hooks/set-state-in-effect -- async fetch on mount, setState after await (same pattern as usePendingTeachers) */
    void refresh();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [initialized, refresh]);

  // Back on the tab (often from the e-mail of a new report): the list is read again
  // in place, without the loading state that would close a reply being written.
  useEffect(() => {
    if (!initialized || !userId) return;
    const onVisible = async () => {
      if (document.visibilityState !== 'visible') return;
      const before = changesRef.current;
      try {
        const latest = await fetchTickets();
        if (isMountedRef.current && changesRef.current === before) {
          setTickets(latest);
          setError(null);
        }
      } catch {
        // The list already on screen stays.
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [initialized, userId]);

  const updateStatus = useCallback(
    async (id: string, next: SupportTicketStatus): Promise<boolean> => {
      if (!user || !supabase) {
        setError(new Error('Authentification requise'));
        return false;
      }
      // Cross-guard: never run an update while a delete on any row is in flight
      // (and vice versa) — avoids an UPDATE committing on a row a DELETE removed.
      if (updatingIdRef.current || deletingIdRef.current) return false;

      updatingIdRef.current = id;
      changesRef.current += 1;
      setUpdatingId(id);
      setError(null);

      // 'resolved' AND 'closed' are BOTH terminal states: the DB constraint
      // `support_tickets_resolved_consistency` requires resolved_at + resolved_by
      // to be non-null for either, and null for open/in_progress. Clearing them
      // on a transition to 'closed' violated the constraint → the UPDATE was
      // rejected and the UI showed "Mise à jour impossible" (closing any ticket
      // was broken). Preserve an existing resolution stamp when closing an
      // already-resolved ticket; stamp now/self when entering a terminal state
      // directly from open/in_progress.
      const isTerminal = next === 'resolved' || next === 'closed';
      const current = ticketsRef.current.find((t) => t.id === id);
      const patch = {
        status: next,
        resolved_at: isTerminal ? (current?.resolved_at ?? new Date().toISOString()) : null,
        resolved_by: isTerminal ? (current?.resolved_by ?? user.id) : null,
      };

      try {
        const { error: updateError } = await supabase
          .from('support_tickets')
          .update(patch)
          .eq('id', id);
        if (updateError) {
          if (updateError.code === '42501' || updateError.code === 'PGRST301') {
            throw new Error("Action non autorisée pour ce compte.");
          }
          throw new Error('Mise à jour du statut impossible. Réessaye dans un instant.');
        }
        // Optimistic local patch — the status-change audit trigger fires server-side.
        if (isMountedRef.current) {
          setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
        }
        announceTriage();
        return true;
      } catch (err) {
        if (isMountedRef.current) {
          setError(err instanceof Error ? err : new Error('Mise à jour impossible'));
        }
        return false;
      } finally {
        updatingIdRef.current = null;
        changesRef.current += 1;
        if (isMountedRef.current) setUpdatingId(null);
      }
    },
    [user],
  );

  const deleteTicket = useCallback(
    async (id: string): Promise<boolean> => {
      if (!user || !supabase) {
        setError(new Error('Authentification requise'));
        return false;
      }
      if (deletingIdRef.current || updatingIdRef.current) return false;

      deletingIdRef.current = id;
      changesRef.current += 1;
      setDeletingId(id);
      setError(null);

      try {
        // RLS allows DELETE when the row is own OR the caller is super_admin
        // (migration 033). The hook is used by the super_admin triage UI, so a
        // 42501/PGRST301 here means an unexpected role drift, not a normal path.
        const { error: deleteError } = await supabase
          .from('support_tickets')
          .delete()
          .eq('id', id);
        if (deleteError) {
          if (deleteError.code === '42501' || deleteError.code === 'PGRST301') {
            throw new Error('Action non autorisée pour ce compte.');
          }
          throw new Error('Suppression impossible. Réessaye dans un instant.');
        }
        if (isMountedRef.current) setTickets((prev) => prev.filter((t) => t.id !== id));
        announceTriage();
        return true;
      } catch (err) {
        if (isMountedRef.current) {
          setError(err instanceof Error ? err : new Error('Suppression impossible'));
        }
        return false;
      } finally {
        deletingIdRef.current = null;
        changesRef.current += 1;
        if (isMountedRef.current) setDeletingId(null);
      }
    },
    [user],
  );

  const sendReply = useCallback(
    async (id: string, reply: string): Promise<boolean> => {
      if (!user || !supabase) return false;
      const text = reply.trim();
      if (text.length > REPLY_MAX) return false;
      changesRef.current += 1;
      const show = (saved: SupportTicket) => {
        if (isMountedRef.current) setTickets((prev) => prev.map((t) => (t.id === id ? saved : t)));
      };
      try {
        const { data, error: replyError } = await supabase
          .from('support_tickets')
          .update({ admin_reply: text || null })
          .eq('id', id)
          .select(TICKET_COLUMNS)
          .single();
        if (replyError || !data) return false;
        const saved = data as SupportTicket;
        show(saved);
        // Answering a report nobody had picked up yet means it is being handled.
        // A second write, still guarded on 'open': a status changed meanwhile in
        // another tab wins, and the reply is sent whatever happens here.
        if (text && saved.status === 'open') {
          const { data: taken } = await supabase
            .from('support_tickets')
            .update({ status: 'in_progress' })
            .eq('id', id)
            .eq('status', 'open')
            .select(TICKET_COLUMNS)
            .maybeSingle();
          if (taken) show(taken as SupportTicket);
          announceTriage();
        }
        return true;
      } catch {
        return false;
      } finally {
        changesRef.current += 1;
      }
    },
    [user],
  );

  return { tickets, loading, error, updatingId, deletingId, updateStatus, deleteTicket, sendReply, refresh };
}
