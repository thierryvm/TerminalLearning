/**
 * What a guest sees on a page that needs an account (profile, classes, reports,
 * teacher, admin, institution): a real page with a lit title, why an account is
 * needed, a sign-in button and a way back into the app, never out of it to the
 * landing page (UX audit of 19/12/2026, "trois impasses de navigation").
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { LayoutDashboard, LogIn, UserRound } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router';

import { BackLink } from '../BackLink';
import { Button } from '../ui/button';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';

interface SignedOutStateProps {
  /** Opens the sign-in modal and remembers where to come back. */
  onSignIn: () => void;
  /** Why this page needs an account; defaults to a generic sentence. */
  reason?: string;
}

export function SignedOutState({ onSignIn, reason }: SignedOutStateProps) {
  useNoIndex();
  const locale = useLocale();
  const t = AUTH_COPY[locale].guard;
  return (
    <section className="flex-1 px-6 py-12 max-w-2xl mx-auto w-full">
      <Helmet>
        <title>{`${t.signedOutTitle} — Terminal Learning`}</title>
      </Helmet>
      <BackLink look="page" />
      <span className="tl-icon-tile mb-4" aria-hidden="true">
        <UserRound size={18} />
      </span>
      <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold mb-3">
        {t.signedOutTitle}
      </h1>
      <p className="text-[var(--github-text-secondary)] leading-relaxed mb-2">{reason ?? t.mustSignIn}</p>
      <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mb-6">{t.lessonsStayOpen}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="emerald" className="min-h-11" onClick={onSignIn}>
          <LogIn size={16} aria-hidden="true" />
          {t.signIn}
        </Button>
        <Button asChild variant="ghost-gh" className="min-h-11">
          <Link to={localizePath('/app', locale)}>
            <LayoutDashboard size={16} aria-hidden="true" />
            {t.toDashboard}
          </Link>
        </Button>
      </div>
    </section>
  );
}
