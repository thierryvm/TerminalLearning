/**
 * LtiLinkPage (/app/lti, /en/app/lti) — phase 4, lot 2a (ADR-011).
 *
 * Where a Moodle launch lands. The ticket was moved from the URL to this
 * tab's sessionStorage by main.tsx before anything else ran. The user signs in
 * (RequireAuth keeps the return path), sees which Terminal Learning account
 * will be used, and links it with one explicit click: no silent linking.
 */
import { CheckCircle2, ChevronRight, Link2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router';

import { useNoIndex } from '@/app/hooks/useNoIndex';
import { useAuth } from '@/app/context/AuthContext';
import { LTI_COPY, type LtiLinkErrorCode } from '@/app/i18n/lti';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { useLtiLink } from '@/lib/hooks/useLtiLink';
import { clearStashedTicket } from '@/lib/lti/ticketStash';
import { RequireAuth } from '../auth/RequireAuth';
import { LtiCoursePanel } from './LtiCoursePanel';
import { BackLink } from '../BackLink';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

/** Refusals after which a second click in this tab can still work. */
const RETRY: ReadonlySet<LtiLinkErrorCode> = new Set(['signed_out', 'unavailable', 'bad_request', 'account_has_other_link']);
// linked_elsewhere: no plain retry, only the explicit take-over button below.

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
  const { session, user, signOut } = useAuth();
  const { state, link } = useLtiLink(session?.access_token);
  const dashboard = localizePath('/app', locale);
  const linkedHeading = useRef<HTMLHeadingElement>(null);
  // The clicked button disappears on success: move focus to the result.
  useEffect(() => {
    if (state.status === 'linked') linkedHeading.current?.focus();
  }, [state.status]);
  const canLink = state.status === 'idle' || state.status === 'linking' || (state.status === 'error' && RETRY.has(state.code));
  const email = user?.email ?? '—';
  // Signing out here drops the launch too: the next person on this PC must
  // relaunch from Moodle with their own account.
  const leave = () => {
    clearStashedTicket();
    void signOut();
  };

  return (
    <div className="flex-1 px-6 py-8 max-w-3xl mx-auto w-full">
      <Helmet>
        <title>{t.metaTitle}</title>
      </Helmet>

      <BackLink look="page" />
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
        >
          <header className="flex items-start gap-3">
            <span className="text-emerald-400 shrink-0 mt-1" aria-hidden="true">
              <CheckCircle2 size={24} />
            </span>
            <div className="min-w-0">
              <h2
                id="lti-linked-heading"
                ref={linkedHeading}
                tabIndex={-1}
                className="text-lg font-medium text-[var(--github-text-primary)] focus:outline-none"
              >
                {state.result.takenOver ? t.takenOverTitle : state.result.alreadyLinked ? t.againTitle : t.linkedTitle}
              </h2>
              <p className="mt-1 text-sm text-[var(--github-text-secondary)] break-words">
                {(state.result.takenOver ? t.takenOverText : state.result.alreadyLinked ? t.againText : t.linkedText).replace(
                  '{platform}',
                  () => state.result.platform,
                )}
              </p>
            </div>
          </header>
          <LtiCoursePanel />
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
            <span className="font-mono text-[var(--github-text-primary)]">{email}</span>
          </p>
          <p
            id="lti-privacy"
            className="text-xs text-[var(--github-text-secondary)] leading-relaxed rounded-md border border-[var(--github-border-primary)] px-3 py-2"
          >
            {t.whatWeKeep}
          </p>

          {state.status === 'error' && (
            <p id="lti-error" className="text-sm text-red-400" role="alert">
              {t.errors[state.code]}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {canLink && (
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
            {(canLink || (state.status === 'error' && state.code === 'linked_elsewhere')) && (
              <Button type="button" variant="ghost-gh" className="min-h-11" onClick={leave}>
                {t.notYou}
              </Button>
            )}
            {state.status === 'error' && state.code === 'linked_elsewhere' && (
              <Button
                type="button"
                variant="emerald-soft"
                className="min-h-11 h-auto whitespace-normal text-left"
                aria-describedby="lti-error"
                onClick={() => void link(true)}
              >
                {t.takeOver.replace('{email}', () => email)}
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
