/**
 * LtiLinkPage (/app/lti, /en/app/lti) — phase 4, lot 2a (ADR-011).
 *
 * Where a Moodle launch lands. The ticket was moved from the URL to this
 * tab's sessionStorage by main.tsx before anything else ran. The user signs in
 * (RequireAuth keeps the return path), sees which Terminal Learning account
 * will be used, and links it with one explicit click: no silent linking.
 */
import { CheckCircle2, ChevronRight, Link2 } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router';

import { useNoIndex } from '@/app/hooks/useNoIndex';
import { useAuth } from '@/app/context/AuthContext';
import { LTI_COPY } from '@/app/i18n/lti';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { useLtiLink } from '@/lib/hooks/useLtiLink';
import { RequireAuth } from '../auth/RequireAuth';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

export function LtiLinkPage() {
  return (
    <RequireAuth>
      <LtiLinkContent />
    </RequireAuth>
  );
}

function LtiLinkContent() {
  useNoIndex();
  const locale = useLocale();
  const t = LTI_COPY[locale];
  const { session, user } = useAuth();
  const { state, link } = useLtiLink(session?.access_token);
  const dashboard = localizePath('/app', locale);

  return (
    <div className="flex-1 px-6 py-8 max-w-3xl mx-auto w-full">
      <Helmet>
        <title>{t.metaTitle}</title>
      </Helmet>

      <header className="mb-6">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-emerald-400" aria-hidden="true">
            <Link2 size={28} />
          </span>
          <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold">{t.title}</h1>
        </div>
        <p className="text-sm text-[var(--github-text-secondary)]">{t.intro}</p>
      </header>

      {state.status === 'linked' ? (
        <Card
          variant="tl-surface"
          className="px-6 py-6 gap-3 border-emerald-500/40 bg-emerald-500/5"
          role="region"
          aria-labelledby="lti-linked-heading"
          aria-live="polite"
        >
          <header className="flex items-start gap-3">
            <span className="text-emerald-400 shrink-0 mt-1" aria-hidden="true">
              <CheckCircle2 size={24} />
            </span>
            <div>
              <h2 id="lti-linked-heading" className="text-lg font-medium text-[var(--github-text-primary)]">
                {state.result.alreadyLinked ? t.againTitle : t.linkedTitle}
              </h2>
              <p className="mt-1 text-sm text-[var(--github-text-secondary)] break-words">
                {(state.result.alreadyLinked ? t.againText : t.linkedText).replace('{platform}', state.result.platform)}
              </p>
            </div>
          </header>
          <div className="pt-1">
            <Button asChild variant="emerald-soft" className="min-h-11 gap-2">
              <Link to={dashboard}>
                {t.toDashboard}
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Card>
      ) : (
        <Card variant="tl-surface" className="px-5 py-5 gap-4">
          <p className="text-sm text-[var(--github-text-secondary)] break-words">
            {t.signedInAs}{' '}
            <span className="font-mono text-[var(--github-text-primary)]">{user?.email ?? '—'}</span>
          </p>
          <p
            id="lti-privacy"
            className="text-xs text-[var(--github-text-secondary)] leading-relaxed rounded-md border border-[var(--github-border-primary)] px-3 py-2"
          >
            {t.whatWeKeep}
          </p>

          <div aria-live="polite">
            {state.status === 'error' && (
              <p id="lti-error" className="text-sm text-red-400" role="alert">
                {t.errors[state.code]}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {!(state.status === 'error' && state.code === 'no_ticket') && (
              <Button
                type="button"
                variant="emerald-soft"
                className="min-h-11 gap-2"
                disabled={state.status === 'linking'}
                aria-describedby="lti-privacy"
                onClick={() => void link()}
              >
                {state.status === 'linking' ? t.linking : t.link}
              </Button>
            )}
            <Button asChild variant="ghost-gh" className="min-h-11">
              <Link to={dashboard}>{t.cancel}</Link>
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
