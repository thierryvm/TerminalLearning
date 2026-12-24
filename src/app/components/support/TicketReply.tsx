/**
 * TicketReply: the reply of the super_admin on one report, in the admin panel.
 * Shows the reply already sent, or the form to write, edit or remove it. The
 * text is a JSX text node on both sides, never HTML.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Reply } from 'lucide-react';

import { Button } from '../ui/button';
import { REPLY_MAX, type SupportTicket } from '@/lib/hooks/useSupportTickets';
import { formatTicketDate } from '@/app/i18n/account';
import { ADMIN_COPY } from '@/app/i18n/admin';
import { useLocale } from '@/app/i18n/locale';

interface TicketReplyProps {
  ticket: SupportTicket;
  onSend: (reply: string) => Promise<boolean>;
}

export function TicketReply({ ticket, onSend }: TicketReplyProps) {
  const locale = useLocale();
  const t = ADMIN_COPY[locale].tickets.reply;
  const id = `ticket-reply-${ticket.id}`;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const sent = ticket.admin_reply;
  // The reply itself, not has_owner_update: a later status change is new too.
  const seen = !!ticket.owner_seen_at && !!ticket.replied_at
    && Date.parse(ticket.owner_seen_at) >= Date.parse(ticket.replied_at);
  const shortId = ticket.id.slice(0, 8);

  async function send(reply: string) {
    if (sending) return;
    setSending(true);
    setFailed(false);
    const ok = await onSend(reply);
    if (!mountedRef.current) return;
    setSending(false);
    if (ok) setEditing(false);
    else setFailed(true);
  }

  if (!editing) {
    return (
      <div className="space-y-2">
        {sent && (
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
            <p className="text-sm text-[var(--github-text-primary)] whitespace-pre-wrap break-words [word-break:break-word]">{sent}</p>
            {ticket.replied_at && (
              <p className="mt-1 text-xs text-[var(--github-text-secondary)] font-mono">
                {t.sentOn(formatTicketDate(ticket.replied_at, locale))}, {seen ? t.seen : t.unseen}
              </p>
            )}
          </div>
        )}
        <Button
          type="button"
          variant="ghost-gh"
          size="sm"
          className="min-h-11 gap-2 text-xs"
          aria-label={sent ? t.editAria(shortId) : t.writeAria(shortId)}
          onClick={() => {
            setText(sent ?? '');
            setFailed(false);
            setEditing(true);
          }}
        >
          <Reply size={14} aria-hidden="true" />
          {sent ? t.edit : t.write}
        </Button>
      </div>
    );
  }

  const trimmed = text.trim();
  return (
    <form
      className="space-y-2"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (trimmed && trimmed !== sent) void send(trimmed);
      }}
    >
      <label htmlFor={id} className="block text-xs font-medium text-[var(--github-text-secondary)]">
        {t.label}
      </label>
      {/* text-base below md: Safari on iPhone zooms on any field under 16px. */}
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        maxLength={REPLY_MAX}
        autoFocus
        aria-describedby={`${id}-hint`}
        className="w-full rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-bg)] px-3 py-2 text-base md:text-sm text-[var(--github-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
      />
      <p id={`${id}-hint`} className="text-xs text-[var(--github-text-secondary)]">{t.hint}</p>
      {failed && <p role="alert" className="text-xs text-[var(--github-red)]">{t.failed}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="emerald-soft" size="sm" className="min-h-11 text-xs" disabled={sending || !trimmed || trimmed === sent}>
          {sending ? t.sending : t.send}
        </Button>
        <Button type="button" variant="ghost-gh" size="sm" className="min-h-11 text-xs" disabled={sending} onClick={() => setEditing(false)}>
          {t.cancel}
        </Button>
        {sent && (
          <Button
            type="button"
            variant="ghost-gh"
            size="sm"
            className="ml-auto min-h-11 text-xs hover:text-[var(--github-red)]"
            disabled={sending}
            onClick={() => void send('')}
          >
            {t.remove}
          </Button>
        )}
      </div>
    </form>
  );
}
