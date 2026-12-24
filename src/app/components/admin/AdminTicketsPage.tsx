/**
 * The reports sent by users, on their own page (/app/admin/signalements): read,
 * answer, change the status. Kept apart from the panel that supervises the
 * platform. Same guard as the panel; the database rules decide in the end.
 */
import { Helmet } from 'react-helmet-async';
import { MessageSquareText } from 'lucide-react';

import { useNoIndex } from '@/app/hooks/useNoIndex';
import { ADMIN_COPY } from '@/app/i18n/admin';
import { useLocale } from '@/app/i18n/locale';
import { RequireRole } from '../auth/RequireRole';
import { PageHeading } from '../PageHeading';
import { SupportTicketsSection } from '../SupportTicketsSection';

export function AdminTicketsPage() {
  return (
    <RequireRole allowed={['super_admin']}>
      <AdminTicketsContent />
    </RequireRole>
  );
}

function AdminTicketsContent() {
  useNoIndex();
  const t = ADMIN_COPY[useLocale()].tickets;
  return (
    <main className="flex-1 px-6 py-8 max-w-4xl mx-auto w-full">
      <Helmet>
        <title>{t.metaTitle}</title>
        <meta name="description" content={t.metaDescription} />
      </Helmet>
      <PageHeading icon={MessageSquareText} title={t.heading} intro={t.intro} />
      <SupportTicketsSection />
    </main>
  );
}
