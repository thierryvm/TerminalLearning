/**
 * MySupportTickets — THI-325 Sprint 2.C Étape 5 (« Mes signalements », /app/support).
 *
 * Read-only view of the signed-in user's own support tickets + their status.
 * Counterpart of the super_admin triage (SupportTicketsSection / AdminPanel).
 * RLS (`support_tickets: user select own`, migration 028) scopes the fetch to
 * the caller's rows — defense in depth on top of the RequireAuth gate.
 *
 * v1 scope (THI-325) : list only. No screenshot render — a regular user has no
 * storage select policy on support_screenshots (migration 030 = super_admin
 * only), and rendering uploaded content is supabase-backend-auditor's gate;
 * we show a "capture jointe" marker instead. No status mutation (read-only).
 *
 * Since migration 058 each card also says where the report stands, shows the
 * reply of the team, and marks what is new since the last visit.
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { Helmet } from 'react-helmet-async';
import { CheckCircle2, ImageIcon, Inbox } from 'lucide-react';

import { RequireAuth } from '../auth/RequireAuth';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { useMySupportTickets } from '@/lib/hooks/useMySupportTickets';
import type { SupportTicket } from '@/lib/hooks/useSupportTickets';
import { TICKET_STATUS_BADGE } from '@/lib/support/ticketDisplay';
import { ACCOUNT_COPY, formatTicketDate, localizeAccountError } from '@/app/i18n/account';
import { useLocale } from '@/app/i18n/locale';

export function MySupportTickets() {
  const locale = useLocale();
  const t = ACCOUNT_COPY[locale].tickets;
  return (
    <RequireAuth reason={t.mustSignIn}>
      <MySupportTicketsContent />
    </RequireAuth>
  );
}

function MySupportTicketsContent() {
  useNoIndex();
  const { tickets, loading, error } = useMySupportTickets();
  const locale = useLocale();
  const t = ACCOUNT_COPY[locale].tickets;

  return (
    <main className="flex-1 w-full px-6 py-10 max-w-3xl mx-auto">
      <Helmet>
        <title>{t.pageTitle}</title>
        {/* Private user page — never index. */}
      </Helmet>

      <header className="mb-6">
        <h1 className="text-xl font-semibold text-[var(--github-text-primary)]">{t.heading}</h1>
        <p className="mt-1 text-sm text-[var(--github-text-secondary)]">
          {t.intro}
        </p>
      </header>

      <div aria-live="polite" aria-busy={loading}>
        {error && (
          <Card
            variant="tl-surface"
            className="mb-4 px-4 py-3 border-[var(--github-red)]/40 bg-[var(--github-red)]/5"
            role="alert"
          >
            <p className="text-sm text-[var(--github-red)] font-mono">{localizeAccountError(error.message, locale)}</p>
          </Card>
        )}

        {loading ? (
          <p className="text-sm text-[var(--github-text-secondary)] font-mono">{t.loading}</p>
        ) : tickets.length === 0 ? (
          <Card variant="tl-surface" className="px-5 py-10 text-center gap-3">
            <span className="text-emerald-400 mx-auto" aria-hidden="true">
              <Inbox size={28} />
            </span>
            <p className="text-sm text-[var(--github-text-primary)]">
              {t.empty}
            </p>
            <p className="text-xs text-[var(--github-text-secondary)]">
              {t.emptyHint}
            </p>
          </Card>
        ) : (
          <ul className="space-y-3" role="list">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <MyTicketCard ticket={ticket} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

function MyTicketCard({ ticket }: { ticket: SupportTicket }) {
  const locale = useLocale();
  const t = ACCOUNT_COPY[locale].tickets;
  return (
    <Card variant="tl-surface" className="px-5 py-4 gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Badge variant="pill-muted">{t.types[ticket.type]}</Badge>
          <Badge variant={TICKET_STATUS_BADGE[ticket.status]}>
            {t.statuses[ticket.status]}
          </Badge>
          {ticket.has_owner_update && <Badge variant="pill-emerald">{t.isNew}</Badge>}
        </div>
        <p className="text-xs text-[var(--github-text-secondary)] font-mono shrink-0">
          {formatTicketDate(ticket.created_at, locale)}
        </p>
      </div>

      {/* Description — JSX text node (React-escaped). break-words keeps a long
          unbroken string from overflowing on narrow viewports. */}
      <p className="text-sm text-[var(--github-text-primary)] whitespace-pre-wrap break-words [word-break:break-word]">
        {ticket.description}
      </p>

      {/* v1 : marker only, never render the uploaded image (see file header). */}
      {ticket.screenshot_url && (
        <p className="inline-flex items-center gap-1.5 text-xs text-[var(--github-text-secondary)] font-mono">
          <ImageIcon size={13} aria-hidden="true" />
          {t.attached}
        </p>
      )}

      <p className="text-xs text-[var(--github-text-secondary)]">{t.progress[ticket.status]}</p>

      {ticket.admin_reply && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
          <p className="text-xs text-emerald-400 font-mono">
            {ticket.replied_at
              ? `${t.reply} ${t.repliedOn(formatTicketDate(ticket.replied_at, locale))}`
              : t.reply}
          </p>
          <p className="mt-1 text-sm text-[var(--github-text-primary)] whitespace-pre-wrap break-words [word-break:break-word]">
            {ticket.admin_reply}
          </p>
        </div>
      )}

      {ticket.status === 'resolved' && ticket.resolved_at && (
        <p className="inline-flex items-center gap-1 text-xs text-emerald-400 font-mono">
          <CheckCircle2 size={12} aria-hidden="true" />
          {t.resolvedOn(formatTicketDate(ticket.resolved_at, locale))}
        </p>
      )}
    </Card>
  );
}
