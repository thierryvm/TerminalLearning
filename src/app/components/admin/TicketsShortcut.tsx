/**
 * The way from the admin panel to the reports page: the e-mail sent for each new
 * report opens the panel.
 */
import { ArrowRight, LifeBuoy } from 'lucide-react';
import { Link } from 'react-router';

import { ADMIN_COPY } from '@/app/i18n/admin';
import { useLocale } from '@/app/i18n/locale';
import { useLocalizePath } from '@/app/i18n/useAppLanguage';
import { useOpenTickets } from '@/lib/hooks/useOpenTickets';
import { accentStyle } from '../PageHeading';

export function TicketsShortcut() {
  const t = ADMIN_COPY[useLocale()].tickets;
  const to = useLocalizePath();
  const open = useOpenTickets(true);
  return (
    <Link
      to={to('/app/admin/signalements')}
      className="mb-6 flex min-h-11 items-center gap-3 rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-bg-tertiary)] px-5 py-4 transition-colors hover:border-emerald-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
    >
      <span className="tl-icon-tile" style={accentStyle('amber')} aria-hidden="true"><LifeBuoy size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-[var(--github-text-primary)]">{t.heading}</span>
        <span className="block text-sm text-[var(--github-text-secondary)]">{open === null ? t.openPage : t.waiting(open)}</span>
      </span>
      <ArrowRight size={16} className="shrink-0 text-[var(--github-text-secondary)]" aria-hidden="true" />
    </Link>
  );
}
