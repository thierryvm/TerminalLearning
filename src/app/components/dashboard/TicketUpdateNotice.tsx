/**
 * Dashboard line telling a person that one of their reports moved: a reply or
 * a status change. Draws nothing otherwise. The menu badge says the same, but
 * on a phone the menu is closed.
 */
import { Link } from 'react-router';
import { ChevronRight, Inbox } from 'lucide-react';

import { useTicketUpdates } from '@/lib/hooks/useTicketUpdates';
import { APP_COPY } from '@/app/i18n/app';
import { useLocale } from '@/app/i18n/locale';
import { useLocalizePath } from '@/app/i18n/useAppLanguage';

export function TicketUpdateNotice() {
  const count = useTicketUpdates();
  const t = APP_COPY[useLocale()].dashboard;
  const to = useLocalizePath();
  if (count === 0) return null;
  return (
    <Link
      to={to('/app/support')}
      className="mb-6 flex items-center gap-3 min-h-11 px-4 py-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-sm text-[var(--github-text-primary)] hover:bg-emerald-500/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
    >
      <Inbox size={18} className="shrink-0 text-emerald-400" aria-hidden="true" />
      <span className="flex-1 min-w-0">{t.ticketNews(count)}</span>
      <ChevronRight size={16} className="shrink-0 text-emerald-400" aria-hidden="true" />
    </Link>
  );
}
