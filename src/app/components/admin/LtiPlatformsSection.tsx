/**
 * The « Moodle » section of the admin panel (phase 4, lot 4, ADR-011): the
 * values a school pastes into its Moodle, the registered Moodle sites with an
 * on/off switch, and a form to register one. Writes go straight to
 * lti_platforms, where RLS lets only a super_admin write (migration 046).
 * Shown only when VITE_LTI_ENABLED is 'true' (AdminPanel).
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, School } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { platformFromDraft, toolSettings, type DraftError, type PlatformDraft } from '@/lib/lti/platformForm';
import { useLtiPlatforms } from '@/lib/hooks/useLtiPlatforms';
import { LTI_ADMIN_COPY } from '../../i18n/ltiAdmin';
import { useLocale } from '../../i18n/locale';

const TOOL_ORIGIN = 'https://terminallearning.dev';
const EMPTY: PlatformDraft = { label: '', moodleUrl: '', clientId: '', deploymentId: '' };
const FIELDS = ['label', 'moodleUrl', 'clientId', 'deploymentId'] as const;

export function LtiPlatformsSection() {
  const t = LTI_ADMIN_COPY[useLocale()];
  const { loading, failed, platforms, busy, add, setPlatformEnabled } = useLtiPlatforms(true);
  const [draft, setDraft] = useState<PlatformDraft>(EMPTY);
  const [errors, setErrors] = useState<Array<DraftError | 'duplicate' | 'refused'>>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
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

  return (
    <section aria-labelledby="lti-admin-heading" className="mt-10 mb-8">
      <Card variant="tl-surface" className="px-5 py-5 gap-5">
        <header className="flex items-center gap-3">
          <School size={18} className="text-emerald-400" aria-hidden="true" />
          <h2 id="lti-admin-heading" className="text-base font-medium text-[var(--github-text-primary)]">
            {t.heading}
          </h2>
        </header>
        <p className="text-sm text-[var(--github-text-secondary)]">{t.intro}</p>

        <div>
          <h3 className="text-sm font-medium text-[var(--github-text-primary)] mb-1">{t.settingsHeading}</h3>
          <p className="text-sm text-[var(--github-text-secondary)] mb-3">{t.settingsIntro}</p>
          <dl className="flex flex-col gap-2">
            {toolSettings(TOOL_ORIGIN).map(({ key, value }) => (
              <div key={key} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 min-w-0">
                <dt className="text-xs text-[var(--github-text-secondary)] sm:w-64 shrink-0">{t.settings[key]}</dt>
                <dd className="flex items-center gap-2 min-w-0">
                  <code className="font-mono text-xs text-[var(--github-text-primary)] break-all">{value}</code>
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
        </div>

        <div>
          <h3 className="text-sm font-medium text-[var(--github-text-primary)] mb-2">{t.listHeading}</h3>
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-[var(--github-border-primary)] px-3 py-2 min-w-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-[var(--github-text-primary)] break-words">{p.label}</p>
                    <p className="font-mono text-xs text-[var(--github-text-secondary)] break-all">{p.issuer}</p>
                  </div>
                  <div className="flex items-center gap-2">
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
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3" noValidate>
          <h3 className="text-sm font-medium text-[var(--github-text-primary)]">{t.formHeading}</h3>
          <p className="text-sm text-[var(--github-text-secondary)]">{t.formIntro}</p>
          {FIELDS.map((f) => {
            const id = `lti-${f}`;
            const invalid = errors.includes(f);
            const described = [t.fields[f].hint && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(' ');
            return (
              <div key={f} className="flex flex-col gap-1">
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
        <p role="status" aria-live="polite" className="text-sm text-emerald-400 min-h-5">
          {notice ?? (copied ? t.copied : null)}
        </p>
        {alert && (
          <p role="alert" className="text-sm text-[var(--github-red)]">
            {alert}
          </p>
        )}
      </Card>
    </section>
  );
}
