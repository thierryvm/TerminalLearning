/**
 * MyMoodleLinksSection — on the profile page: the school Moodle accounts
 * linked to this account, each with a way to undo the link (migrations
 * 050/052, ADR-011). Rendered only when VITE_LTI_ENABLED is 'true', so
 * production makes no call before the go-live.
 */
import { useEffect, useRef, useState } from 'react';

import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { LTI_PROFILE_COPY } from '@/app/i18n/lti';
import { useLocale } from '@/app/i18n/locale';
import { useMyLtiLinks } from '@/lib/hooks/useMyLtiLinks';

const headingClass =
  'text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3';

export const LTI_UI_ENABLED = import.meta.env.VITE_LTI_ENABLED === 'true';

export function MyMoodleLinksSection({ enabled = LTI_UI_ENABLED }: { enabled?: boolean }) {
  const { loading, links, busy, remove } = useMyLtiLinks(enabled);
  const locale = useLocale();
  const t = LTI_PROFILE_COPY[locale];
  const [confirm, setConfirm] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The confirm pair replaces the button: move focus with it.
  useEffect(() => {
    if (confirm) confirmRef.current?.focus();
  }, [confirm]);

  if (!enabled || loading || links.length === 0) return null;

  const dateOf = (iso: string) =>
    new Date(iso).toLocaleDateString(locale === 'fr' ? 'fr-BE' : 'en-GB', { dateStyle: 'long' });

  return (
    <section className="mb-8" aria-labelledby="profile-moodle-heading">
      <h2 id="profile-moodle-heading" ref={headingRef} tabIndex={-1} className={headingClass}>
        {t.heading}
      </h2>
      <Card variant="tl-surface" className="px-5 py-4 gap-3">
        <p className="text-sm text-[var(--github-text-secondary)]">{t.intro}</p>
        <ul className="flex flex-col gap-3">
          {links.map((l) => (
            <li key={l.platformId} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-[var(--github-text-primary)]">
                {l.platformLabel}{' '}
                <span className="text-[var(--github-text-secondary)]">
                  · {t.linkedOn} {dateOf(l.linkedAt)}
                </span>
              </span>
              {confirm === l.platformId ? (
                <span className="flex gap-2">
                  <Button
                    ref={confirmRef}
                    type="button"
                    variant="destructive"
                    className="min-h-11"
                    disabled={busy}
                    aria-label={t.confirmAria.replace('{platform}', () => l.platformLabel)}
                    onClick={async () => {
                      const ok = await remove(l.platformId);
                      setFailed(!ok);
                      setConfirm(null);
                      headingRef.current?.focus();
                    }}
                  >
                    {t.confirm}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost-gh"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => {
                      setConfirm(null);
                      setFailed(false);
                      headingRef.current?.focus();
                    }}
                  >
                    {t.cancel}
                  </Button>
                </span>
              ) : (
                <Button
                  type="button"
                  variant="ghost-gh"
                  className="min-h-11"
                  disabled={busy}
                  aria-label={t.unlinkAria.replace('{platform}', () => l.platformLabel)}
                  onClick={() => setConfirm(l.platformId)}
                >
                  {t.unlink}
                </Button>
              )}
            </li>
          ))}
        </ul>
        {failed && (
          <p role="alert" className="text-sm text-[var(--github-red)]">
            {t.failed}
          </p>
        )}
      </Card>
    </section>
  );
}
