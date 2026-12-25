/**
 * The « Moodle » section of the admin panel (phase 4, lot 4, ADR-011): the
 * values a school pastes into its Moodle, the registered Moodle sites with an
 * on/off switch, and a form to register one. Writes go straight to
 * lti_platforms, where RLS lets only a super_admin write (migration 046).
 * Shown only when VITE_LTI_ENABLED is 'true' (AdminPanel).
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Check, Copy, School } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { TileHeading, accentStyle } from '../PageHeading';
import { platformFromDraft, toolSettings, type DraftError, type PlatformDraft } from '@/lib/lti/platformForm';
import { useLtiPlatforms } from '@/lib/hooks/useLtiPlatforms';
import type { Institution } from '@/lib/hooks/useInstitutions';
import { LTI_ADMIN_COPY } from '../../i18n/ltiAdmin';
import { useLocale } from '../../i18n/locale';

const TOOL_ORIGIN = 'https://terminallearning.dev';
const EMPTY: PlatformDraft = { schoolId: '', label: '', moodleUrl: '', clientId: '', deploymentId: '' };
const FIELDS = ['label', 'moodleUrl', 'clientId', 'deploymentId'] as const;

export function LtiPlatformsSection({ schools }: { schools: Array<Pick<Institution, 'id' | 'name'>> }) {
  const t = LTI_ADMIN_COPY[useLocale()];
  const { loading, failed, platforms, busy, add, setPlatformEnabled, remove } = useLtiPlatforms(true);
  const [draft, setDraft] = useState<PlatformDraft>(EMPTY);
  const [errors, setErrors] = useState<Array<DraftError | 'duplicate' | 'refused'>>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [removed, setRemoved] = useState<string | null>(null);
  const removedRef = useRef<HTMLParagraphElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotice(null);
    setAlert(null);
    const built = platformFromDraft(draft);
    if ('errors' in built) {
      setErrors(built.errors);
      // Take the keyboard to the first field to fix: its error is read with it.
      document.getElementById(`lti-${built.errors[0]}`)?.focus();
      return;
    }
    const refused = await add(built.row);
    if (refused) {
      setErrors([refused]);
      return;
    }
    setErrors([]);
    setDraft(EMPTY);
    setNotice(t.added(built.row.label));
  };

  const copy = async (key: string, value: string) => {
    clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(value);
      setAlert(null);
      setCopied(key);
      copyTimer.current = setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
      setAlert(t.copyFailed);
    }
  };

  const toggle = async (id: string, on: boolean) => {
    setNotice(null);
    setAlert(null);
    if (!(await setPlatformEnabled(id, on))) setAlert(t.toggleFailed);
  };

  const removeOne = async (id: string, label: string) => {
    setNotice(null);
    setAlert(null);
    setRemoved(null);
    const ok = await remove(id);
    setConfirming(null);
    // The clicked button is gone: move the focus to the result, or back to the row.
    if (ok) {
      setRemoved(t.removed(label));
      removedRef.current?.focus();
    } else {
      setAlert(t.removeFailed);
      document.getElementById(`lti-remove-${id}`)?.focus();
    }
  };

  const cancelRemove = (id: string) => {
    setConfirming(null);
    document.getElementById(`lti-remove-${id}`)?.focus();
  };

  return (
    <section aria-labelledby="lti-admin-heading" className="mb-10">
      <TileHeading id="lti-admin-heading" icon={School} accent="sky" title={t.heading} intro={t.intro} className="mb-4" />
      <Card variant="tl-surface" className="tl-accent-top gap-5 px-4 py-5 sm:px-5" style={accentStyle('sky')}>
        <ol>
          <Step n={1} title={t.settingsHeading} intro={t.settingsIntro}>
            <dl className="divide-y divide-[var(--github-border-secondary)] rounded-lg border border-[var(--github-border-secondary)] bg-[var(--github-bg)]/60">
              {toolSettings(TOOL_ORIGIN).map(({ key, value }) => (
                <div key={key} className="flex flex-col sm:flex-row sm:items-center sm:gap-3 min-w-0 py-1.5 pl-4 pr-1.5">
                  <dt className="text-xs text-[var(--github-text-secondary)] pt-1.5 sm:pt-0 sm:w-56 shrink-0">{t.settings[key]}</dt>
                  <dd className="flex flex-1 items-center justify-between gap-2 min-w-0">
                    <code className="font-mono text-xs text-emerald-400 break-all">{value}</code>
                    <Button
                      type="button"
                      variant="tl-icon-ghost"
                      size="icon"
                      className="min-h-11 min-w-11 shrink-0"
                      aria-label={copied === key ? t.copied : t.copy(t.settings[key])}
                      onClick={() => void copy(key, value)}
                    >
                      {copied === key ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    </Button>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-[var(--github-text-secondary)] mt-3">{t.settingsOther}</p>
          </Step>
          <Step n={2} title={t.formHeading} intro={t.formIntro}>
            <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4" noValidate>
              <div className="flex min-w-0 flex-col gap-1">
                <label htmlFor="lti-schoolId" className="text-sm text-[var(--github-text-secondary)]">{t.school}</label>
                {/* Native <select>: Radix popovers inject inline styles our CSP blocks. */}
                <select
                  id="lti-schoolId"
                  value={draft.schoolId}
                  onChange={(e) => {
                    const chosen = schools.find((s) => s.id === e.target.value);
                    setDraft((d) => ({
                      ...d,
                      schoolId: e.target.value,
                      // The name shown to learners starts as the name of the school.
                      label: !d.label || schools.some((s) => s.name === d.label) ? (chosen?.name ?? '') : d.label,
                    }));
                  }}
                  aria-invalid={errors.includes('schoolId') || undefined}
                  aria-required="true"
                  aria-describedby={errors.includes('schoolId') ? 'lti-schoolId-hint lti-schoolId-error' : 'lti-schoolId-hint'}
                  className="min-h-11 w-full min-w-0 rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg)] px-3 text-sm text-[var(--github-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 md:max-w-md"
                >
                  <option value="">{t.schoolChoose}</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <p id="lti-schoolId-hint" className="text-xs text-[var(--github-text-secondary)]">{t.schoolHint}</p>
                {errors.includes('schoolId') && (
                  <p id="lti-schoolId-error" className="text-xs text-[var(--github-red)]">{t.errors.schoolId}</p>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {FIELDS.map((f) => {
                  const id = `lti-${f}`;
                  const invalid = errors.includes(f);
                  const described = [t.fields[f].hint && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(' ');
                  return (
                    <div key={f} className="flex min-w-0 flex-col gap-1">
                      <label htmlFor={id} className="text-sm text-[var(--github-text-secondary)]">
                        {t.fields[f].label}
                      </label>
                      <Input
                        id={id}
                        type={f === 'moodleUrl' ? 'url' : 'text'}
                        value={draft[f]}
                        onChange={(e) => setDraft((d) => ({ ...d, [f]: e.target.value }))}
                        autoComplete="off"
                        spellCheck={false}
                        readOnly={busy}
                        aria-invalid={invalid || undefined}
                        aria-required="true"
                        aria-describedby={described || undefined}
                        className={f === 'label' ? 'min-h-11' : 'min-h-11 font-mono'}
                      />
                      {t.fields[f].hint && (
                        <p id={`${id}-hint`} className="text-xs text-[var(--github-text-secondary)]">
                          {t.fields[f].hint}
                        </p>
                      )}
                      {invalid && (
                        <p id={`${id}-error`} className="text-xs text-[var(--github-red)]">
                          {t.errors[f]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              {(errors.includes('duplicate') || errors.includes('refused')) && (
                <p role="alert" className="text-sm text-[var(--github-red)]">
                  {t.errors[errors.includes('duplicate') ? 'duplicate' : 'refused']}
                </p>
              )}
              <div>
                <Button type="submit" variant="emerald" className="min-h-11" aria-disabled={busy || undefined} onClick={(e) => { if (busy) e.preventDefault(); }}>
                  {t.submit}
                </Button>
              </div>
            </form>
            <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-emerald-400">
              {notice ?? (copied ? t.copied : null)}
            </p>
          </Step>
          <Step n={3} title={t.listHeading}>
            {loading ? (
              <p className="text-sm text-[var(--github-text-secondary)]">{t.loading}</p>
            ) : platforms.length === 0 ? (
              <p className="text-sm text-[var(--github-text-secondary)]">{failed ? t.readFailed : t.empty}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {failed && <li className="text-sm text-amber-400">{t.readFailed}</li>}
                {platforms.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 rounded-lg border border-[var(--github-border-secondary)] bg-[var(--github-bg)]/60 px-4 py-3 min-w-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-[var(--github-text-primary)] break-words">{p.label}</p>
                      <p className="font-mono text-xs text-[var(--github-text-secondary)] break-all">{p.issuer}</p>
                      <p className="text-xs text-[var(--github-text-secondary)] break-words">
                        {p.institutionId ? t.ofSchool(schools.find((s) => s.id === p.institutionId)?.name ?? '…') : t.noSchool}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={p.enabled ? 'pill-emerald' : 'pill-muted'}>{p.enabled ? t.on : t.off}</Badge>
                      <Button
                        type="button"
                        variant="ghost-gh"
                        className="min-h-11"
                        aria-label={p.enabled ? t.turnOff(p.label) : t.turnOn(p.label)}
                        aria-disabled={busy || undefined}
                        onClick={() => { if (!busy) void toggle(p.id, !p.enabled); }}
                      >
                        {p.enabled ? t.disable : t.enable}
                      </Button>
                      <Button
                        type="button"
                        id={`lti-remove-${p.id}`}
                        variant="ghost-gh"
                        className="min-h-11 text-[var(--github-red)] hover:text-[var(--github-red)] hover:border-[var(--github-red)]/40"
                        aria-label={t.removeLabel(p.label)}
                        aria-expanded={confirming === p.id}
                        aria-disabled={busy || undefined}
                        onClick={() => { if (!busy) { setAlert(null); setRemoved(null); setConfirming(confirming === p.id ? null : p.id); } }}
                      >
                        {t.remove}
                      </Button>
                    </div>
                    {confirming === p.id && (
                      <div role="group" aria-label={t.removeLabel(p.label)} aria-describedby={`lti-remove-text-${p.id}`} className="basis-full min-w-0 flex flex-col gap-2 rounded-md border border-[var(--github-red)]/40 p-3">
                        <p id={`lti-remove-text-${p.id}`} className="text-sm text-[var(--github-text-primary)] break-words">{t.removeConfirm(p.label)}</p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            className="min-h-11"
                            aria-disabled={busy || undefined}
                            onClick={() => { if (!busy) void removeOne(p.id, p.label); }}
                          >
                            {t.removeYes}
                          </Button>
                          <Button type="button" variant="ghost-gh" className="min-h-11" autoFocus aria-describedby={`lti-remove-text-${p.id}`} aria-disabled={busy || undefined} onClick={() => { if (!busy) cancelRemove(p.id); }}>
                            {t.removeNo}
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p ref={removedRef} tabIndex={-1} role="status" aria-live="polite" className="mt-2 text-sm text-emerald-400 focus:outline-none">
              {removed}
            </p>
          </Step>
        </ol>
        {alert && (
          <p role="alert" className="text-sm text-[var(--github-red)]">
            {alert}
          </p>
        )}
      </Card>
    </section>
  );
}

/** One step of connecting a Moodle, on the same rail as the career paths. */
function Step({ n, title, intro, children }: { n: number; title: string; intro?: string; children: ReactNode }) {
  return (
    <li className="tl-route-step">
      <span className="tl-route-node" aria-hidden="true">{n}</span>
      <div className="min-w-0 pb-3">
        <h3 className="flex min-h-9 items-center text-base font-medium text-[var(--github-text-primary)]">{title}</h3>
        {intro && <p className="mb-3 text-sm text-[var(--github-text-secondary)]">{intro}</p>}
        {children}
      </div>
    </li>
  );
}
