/**
 * ClassCard — Sprint 2.A étape 2 Teacher Dashboard.
 *
 * Displays one class owned by the teacher with :
 *   - name + creation date
 *   - enrollment count (live aggregate from useTeacherClasses)
 *   - invitation URL `/app/join?code=<12-char-hex>` + copy button
 *
 * The full URL is built from `window.location.origin` so it works on
 * preview deployments as well as production. The `code` query param is
 * the same input the student types/pastes on `/app/join` (Sprint 2.A
 * étape 3, consumes `join_class_by_code` RPC).
 *
 * Redesign 15/12 (Thierry's feedback): the whole name links to the class,
 * the student count is written out, an empty class says what to do next,
 * and the main button reads « Ouvrir la classe » with what lies behind it.
 * Texts in French and English (TEACHER_GUIDE_COPY).
 *
 * Copy feedback : inline "✓ Copié" replaces the button label for 2s,
 * then reverts. No toast/sonner dep (THI-153 removed sonner). Clipboard
 * API failure (rare — iOS Safari requires user gesture which we have)
 * surfaces a discreet "Copie impossible" without throwing.
 */
import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowRight, Check, Copy, Users } from 'lucide-react';
import { Link } from 'react-router';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { TEACHER_GUIDE_COPY } from '@/app/i18n/teacherGuide';

export interface ClassCardData {
  id: string;
  name: string;
  invitation_code: string;
  enrollment_count: number;
  created_at: string;
  /** Closed class (migration 038): its code no longer lets anyone join. */
  archived_at?: string | null;
}

interface ClassCardProps {
  data: ClassCardData;
}

const COPY_FEEDBACK_MS = 2000;

function buildInvitationUrl(invitationCode: string): string {
  // SSR-safe: only run on the client.
  if (typeof window === 'undefined') {
    return `/app/join?code=${invitationCode}`;
  }
  return `${window.location.origin}/app/join?code=${invitationCode}`;
}

function formatCreationDate(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

export function ClassCard({ data }: ClassCardProps) {
  const locale = useLocale();
  const t = TEACHER_GUIDE_COPY[locale];
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const invitationUrl = buildInvitationUrl(data.invitation_code);
  const archived = Boolean(data.archived_at);
  const classPath = localizePath(`/app/teacher/classes/${data.id}`, locale);

  // Auto-revert the feedback label after 2s. Cleanup avoids leaking the
  // timer if the component unmounts mid-feedback.
  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = setTimeout(() => setCopyState('idle'), COPY_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copyState]);

  const handleCopy = async () => {
    if (!navigator.clipboard?.writeText) {
      setCopyState('error');
      return;
    }
    try {
      await navigator.clipboard.writeText(invitationUrl);
      setCopyState('copied');
    } catch {
      // Permissions denied / non-secure context — discrete fallback message
      // (we don't want to crash the page or open an alert).
      setCopyState('error');
    }
  };

  const buttonLabel = copyState === 'copied' ? t.cardCopied : copyState === 'error' ? t.cardCopyFailed : t.cardCopy;

  return (
    <Card
      variant="tl-surface"
      className={`tl-accent-top px-5 py-5 gap-4 h-full transition-colors ${archived ? 'opacity-80' : 'hover:border-emerald-500/40'}`}
      style={{ '--tl-accent': archived ? '#f59e0b' : '#10b981' } as CSSProperties}
      role="region"
      aria-labelledby={`class-${data.id}-name`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`class-${data.id}-name`} className="text-lg font-semibold text-[var(--github-text-heading)] truncate" title={data.name}>
            {/* Mouse shortcut; keyboard users reach the same page through « Ouvrir la classe ». */}
            <Link
              to={classPath}
              tabIndex={-1}
              className="rounded-sm hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            >
              {data.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-xs text-[var(--github-text-secondary)] font-mono">
            {t.cardCreated(formatCreationDate(data.created_at, t.dateLocale))}
          </p>
        </div>
        <Badge variant={archived ? 'pill-amber' : 'pill-emerald'} className="shrink-0 px-2 py-0.5">
          {archived ? t.cardStatusClosed : t.cardStatusOpen}
        </Badge>
      </header>

      <p className="inline-flex items-center gap-2 text-sm text-[var(--github-text-primary)]">
        <Users size={16} className="text-emerald-400" aria-hidden="true" />
        {t.cardStudents(data.enrollment_count)}
      </p>

      {archived ? (
        <p className="text-xs text-[var(--github-text-secondary)]">{t.cardClosedNote}</p>
      ) : (
        <div className="px-3 py-3 rounded-md bg-[var(--github-bg)]/40 border border-dashed border-[var(--github-border-primary)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-[var(--github-text-secondary)] font-mono mb-0.5">{t.cardCode}</p>
              <p className="text-sm font-mono text-[var(--github-text-primary)] select-all break-all">
                {data.invitation_code}
              </p>
            </div>
            <Button
              type="button"
              variant={copyState === 'copied' ? 'emerald-soft' : 'ghost-gh'}
              className="min-h-11 gap-2"
              onClick={handleCopy}
              aria-describedby={`class-${data.id}-name`}
            >
              {copyState === 'copied' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {buttonLabel}
            </Button>
            <span role="status" className="sr-only">
              {copyState === 'copied' ? t.cardCopied : copyState === 'error' ? t.cardCopyFailed : ''}
            </span>
          </div>
          {data.enrollment_count === 0 && (
            <p className="mt-2 text-xs text-[var(--github-text-secondary)]">{t.cardNobody}</p>
          )}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button asChild variant="emerald-soft" className="min-h-11 gap-2">
          <Link to={classPath} aria-label={t.cardOpenAria(data.name)} aria-describedby={`class-${data.id}-hint`}>
            {t.cardOpen}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </Button>
        <span id={`class-${data.id}-hint`} className="text-xs text-[var(--github-text-secondary)]">
          {t.cardOpenHint}
        </span>
      </div>
    </Card>
  );
}
