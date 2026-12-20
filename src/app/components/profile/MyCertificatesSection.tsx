/**
 * MyCertificatesSection — on the profile page: create a certificate of the
 * lessons the server verified, open it, copy its public link, delete it
 * (Espace enseignement, phase 3, brique 4, migration 044).
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Award, Copy, ExternalLink, Trash2 } from 'lucide-react';

import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { useAuth } from '@/app/context/AuthContext';
import { CERTIFICATES_COPY } from '@/app/i18n/certificates';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { certificateDate } from '@/lib/certificates';
import { useMyCertificates, type IssueError } from '@/lib/hooks/useMyCertificates';

const headingClass =
  'text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3';

export function MyCertificatesSection() {
  const { loading, failed, certificates, busy, issue, remove } = useMyCertificates();
  const locale = useLocale();
  const t = CERTIFICATES_COPY[locale];
  const m = t.mine;
  const [issueError, setIssueError] = useState<IssueError | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [removeFailed, setRemoveFailed] = useState(false);
  const { user } = useAuth();
  // The profile's name as a starting point; the learner decides what is public.
  const profileName =
    (user?.user_metadata?.full_name as string | undefined) ?? (user?.user_metadata?.user_name as string | undefined) ?? '';
  const [name, setName] = useState(profileName);
  const nameId = useId();
  const hintId = useId();
  const createRef = useRef<HTMLButtonElement>(null);

  // « Lien copié » goes back to « Copier le lien » after a moment.
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (loading) return null;

  const pathOf = (id: string) => localizePath(`/attestation/${id}`, locale);

  return (
    <section className="mb-8" aria-labelledby="profile-certificates-heading">
      <h2 id="profile-certificates-heading" className={headingClass}>
        {m.heading}
      </h2>
      <Card variant="tl-surface" className="px-5 py-4 gap-3">
        <p className="text-sm text-[var(--github-text-secondary)]">{m.intro}</p>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={nameId} className="text-sm text-[var(--github-text-primary)]">
            {m.nameLabel}
          </label>
          <Input
            id={nameId}
            aria-describedby={hintId}
            value={name}
            maxLength={80}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            className="max-w-sm min-h-11"
          />
          <p id={hintId} className="text-xs text-[var(--github-text-secondary)]">
            {m.nameHint}
          </p>
        </div>
        <div>
          <Button
            ref={createRef}
            type="button"
            variant="emerald-soft"
            className="min-h-11 gap-2"
            disabled={busy || name.trim() === ''}
            onClick={async () => {
              setIssueError(null);
              setRemoveFailed(false);
              const result = await issue(name);
              if ('error' in result) setIssueError(result.error);
            }}
          >
            <Award size={14} aria-hidden="true" />
            {busy ? m.issuing : m.issue}
          </Button>
        </div>
        {issueError && (
          <p role="alert" className="text-sm text-[var(--github-red)]">
            {m.errors[issueError]}
          </p>
        )}
        {failed && (
          <p role="alert" className="text-sm text-[var(--github-red)]">
            {m.loadError}
          </p>
        )}
        {removeFailed && (
          <p role="alert" className="text-sm text-[var(--github-red)]">
            {m.removeFailed}
          </p>
        )}
        <p role="status" className="sr-only">
          {copied ? m.copied : ''}
        </p>
        {certificates.length > 0 && (
          <ul className="flex flex-col gap-2">
            {certificates.map((c) => {
              const date = certificateDate(c.issuedAt, t.dateLocale);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-2 border-t border-[var(--github-border-primary)] pt-2">
                  <span className="text-sm text-[var(--github-text-primary)] mr-auto">{m.item(date, c.lessonCount)}</span>
                  <Button asChild variant="ghost-gh" className="min-h-11 gap-2">
                    <Link to={pathOf(c.id)}>
                      <ExternalLink size={14} aria-hidden="true" />
                      {m.open}
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost-gh"
                    className="min-h-11 gap-2"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`${window.location.origin}${pathOf(c.id)}`);
                        setCopied(c.id);
                      } catch {
                        setCopied(null);
                      }
                    }}
                  >
                    <Copy size={14} aria-hidden="true" />
                    {copied === c.id ? m.copied : m.copy}
                  </Button>
                  {confirm === c.id ? (
                    <div className="flex flex-wrap gap-2 basis-full sm:basis-auto">
                      <Button
                        type="button"
                        variant="destructive"
                        className="min-h-11"
                        disabled={busy}
                        onClick={async () => {
                          const ok = await remove(c.id);
                          setRemoveFailed(!ok);
                          setConfirm(null);
                          createRef.current?.focus();
                        }}
                      >
                        {m.confirmRemove}
                      </Button>
                      <Button type="button" variant="ghost-gh" className="min-h-11" autoFocus onClick={() => setConfirm(null)}>
                        {m.cancel}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost-gh"
                      className="min-h-11 gap-2"
                      aria-label={m.removeAria(date)}
                      onClick={() => setConfirm(c.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      {m.remove}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}
