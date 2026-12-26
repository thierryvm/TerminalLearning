/**
 * AiSettings — THI-112 Phase B.
 *
 * Settings page under `/app/settings` that lets the learner review and
 * manage everything the AI tutor stores locally:
 *  - per-provider key status (configured? plain or encrypted?) — the
 *    key body itself is never rendered, masked or otherwise, to keep
 *    zero-disclosure on a casual screen-share or screenshot
 *  - consent record (accepted? when? expires when? remaining days)
 *  - model choice for OpenRouter and Anthropic (`modelChoices.ts`),
 *    stored locally; a key of a withdrawn provider can only be deleted
 *  - actions: edit a key (mounts AiKeySetup inline), forget a key,
 *    revoke consent
 *
 * One action leaves the browser, and only on a click: `AiKeyBudget` asks
 * OpenRouter what is left on the key. Every other action is a local read
 * or a local write. The consent revocation button calls
 * `useAiTutor.revokeConsent` which removes the JSON record from
 * localStorage; the next AI tutor open re-prompts.
 *
 * The page intentionally does NOT mount the full `useAiTutor` hook
 * (which would require a `lang` and possibly a `lessonContext`) — it
 * uses the lighter `keyManager` + `readConsentRecord` helpers directly
 * because we only need read-only state plus two local mutations.
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router';
import { Helmet } from 'react-helmet-async';
import { Button } from './ui/button';
import { ArrowLeft, Bot, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';

import {
  AI_SESSION_CLEARED_EVENT,
  forgetKey as kmForgetKey,
  hasKey as kmHasKey,
  isEncrypted as kmIsEncrypted,
  LS_PREFIX,
  type Provider,
} from '@/lib/ai/keyManager';
import { getModelChoices, resolveModel, saveModelChoice } from '@/lib/ai/providers';
import { OFFERED_PROVIDERS, PROVIDER_LABELS } from '@/lib/ai/providers/meta';
import { subscribeToModelChoice } from '@/lib/hooks/useResolvedModel';
import {
  CONSENT_KEY,
  readConsentRecord,
  type ConsentRecord,
} from '@/lib/ai/useAiTutor';

import {
  AI_SETTINGS_COPY,
  formatSettingsDate,
  localizeModelHint,
} from '../i18n/aiSettings';
import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { PageHeading, TileHeading } from './PageHeading';
import { AiKeyBudget } from './ai/AiKeyBudget';
import { AiKeySetup } from './ai/AiKeySetup';

const PROVIDERS: readonly Provider[] = ['openrouter', 'anthropic', 'openai', 'gemini'];

interface ProviderStatus {
  provider: Provider;
  configured: boolean;
  encrypted: boolean;
  /** Model actually used (`resolveModel`), shown and selectable below. */
  model: string;
}

const isOffered = (p: Provider): boolean => OFFERED_PROVIDERS.includes(p);

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// THI-153 / Sourcery review on #234 — the forget-key and revoke-consent
// buttons share the exact same destructive styling (only `mt-3` differs).
// Extracting a tiny local helper keeps the truly-duplicated styles in one
// place so a future palette change touches one line instead of two.
// Banner / inline error usages elsewhere (AiTutorPanel, MessageInput,
// RateLimitBadge) share the `var(--github-red)` color token but not the
// surrounding layout, so they stay inlined intentionally.
interface DestructiveActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
}

function DestructiveActionButton({
  icon,
  children,
  className = '',
  ...rest
}: DestructiveActionButtonProps) {
  return (
    <button
      type="button"
      className={`flex items-center gap-1 rounded-md border border-[var(--github-red)]/40 bg-[var(--github-red)]/10 px-3 py-1.5 min-h-11 sm:min-h-8 text-xs text-[var(--github-red)] outline-none hover:bg-[var(--github-red)]/20 focus-visible:ring-2 focus-visible:ring-[var(--github-red)]/60 ${className}`.trim()}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

function daysRemaining(expiresAt: number): number {
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / ONE_DAY_MS));
}

export function AiSettings() {
  useNoIndex();
  const locale = useLocale();
  const t = AI_SETTINGS_COPY[locale];
  const [statuses, setStatuses] = useState<readonly ProviderStatus[]>([]);
  const [consent, setConsent] = useState<ConsentRecord | null>(null);
  /** Changes when a key is saved, so an amount read with the old key goes away. */
  const [keyRevision, setKeyRevision] = useState(0);
  const keysSectionRef = useRef<HTMLElement>(null);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  /** Provider whose last model choice could not be stored (storage blocked). */
  const [modelSaveError, setModelSaveError] = useState<Provider | null>(null);

  // Refresh local-storage / IndexedDB-backed state. Called on mount and
  // whenever a save / forget / revoke action mutates that state so the UI
  // reflects the change without forcing a page reload.
  const refresh = useCallback(async () => {
    const next = await Promise.all(
      PROVIDERS.map(async (p) => ({
        provider: p,
        configured: await kmHasKey(p),
        encrypted: await kmIsEncrypted(p),
      })),
    );
    // Resolve the model only after the IndexedDB awaits: a choice made while
    // they were pending is already in localStorage and must not be replaced
    // by an older snapshot.
    setStatuses(next.map((s) => ({ ...s, model: resolveModel(s.provider) })));
    setConsent(readConsentRecord());
  }, []);

  useEffect(() => {
    // `refresh` is async: it awaits four `keyManager.hasKey/isEncrypted`
    // calls (IndexedDB-backed) before resolving and only then updates
    // state. This is exactly the "subscribe for updates from an external
    // system" shape the React docs sanction — there is no cascading-
    // render risk because the state writes happen post-await, after the
    // current render cycle is committed. The lint rule cannot model the
    // async boundary, so we silence it here with explicit rationale.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  // A plain key saved, replaced or forgotten in another tab.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && !e.key.startsWith(LS_PREFIX)) return;
      setKeyRevision((n) => n + 1);
      void refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refresh]);

  // Signed out (this tab or another): the plain keys are gone, show it.
  useEffect(() => {
    const onCleared = () => void refresh();
    window.addEventListener(AI_SESSION_CLEARED_EVENT, onCleared);
    return () => window.removeEventListener(AI_SESSION_CLEARED_EVENT, onCleared);
  }, [refresh]);

  const onForget = useCallback(
    async (p: Provider) => {
      await kmForgetKey(p);
      if (editingProvider === p) setEditingProvider(null);
      await refresh();
      // The whole row of a withdrawn provider goes away with its button: keep
      // the keyboard focus in the section.
      if (!isOffered(p)) keysSectionRef.current?.focus();
    },
    [editingProvider, refresh],
  );

  const onRevokeConsent = useCallback(async () => {
    try {
      localStorage.removeItem(CONSENT_KEY);
    } catch {
      /* storage may be disabled — best effort */
    }
    await refresh();
  }, [refresh]);

  const onSavedFromEditor = useCallback(async () => {
    setEditingProvider(null);
    setKeyRevision((n) => n + 1);
    await refresh();
  }, [refresh]);

  // Model choice is a plain local preference (not a secret). Update the row
  // right away, from what `resolveModel` now returns, so the UI only shows a
  // choice that was actually stored.
  const onModelChange = useCallback((p: Provider, model: string) => {
    const saved = saveModelChoice(p, model);
    setModelSaveError(saved ? null : p);
    const effective = resolveModel(p);
    setStatuses((cur) => cur.map((s) => (s.provider === p ? { ...s, model: effective } : s)));
  }, []);

  // A choice changed in another tab: show what the tutor now uses.
  useEffect(
    () =>
      subscribeToModelChoice(() => {
        setStatuses((cur) => cur.map((s) => ({ ...s, model: resolveModel(s.provider) })));
      }),
    [],
  );

  // OpenAI and Gemini are not offered (see `OFFERED_PROVIDERS`): their row only
  // shows for a learner who still has a key to delete.
  const shown = statuses.filter((s) => isOffered(s.provider) || s.configured);

  return (
    <div
      className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]"
    >
      <Helmet>
        <title>{`${t.title} — Terminal Learning`}</title>
      </Helmet>
      <div className="mx-auto max-w-4xl px-6 py-8">
        <Link
          to={localizePath('/app', locale)}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] transition-colors mb-4 -mx-2 px-2 py-3 min-h-11 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          <ArrowLeft size={12} aria-hidden="true" />
          {t.backAria}
        </Link>

        <PageHeading
          icon={Bot}
          title={t.title}
          intro={
            <>
              {t.introBefore}
              <Link
                to={`${localizePath('/privacy', locale)}#ai-processing`}
                className="text-emerald-400 underline hover:text-emerald-300"
              >
                {t.privacyLink}
              </Link>
              {t.introAfter}
            </>
          }
        />

        <section ref={keysSectionRef} tabIndex={-1} aria-labelledby="ai-settings-keys" className="mb-10 outline-none">
          <TileHeading id="ai-settings-keys" icon={KeyRound} accent="emerald" title={t.keysTitle} />
          {statuses.length > 0 && statuses.every((s) => !s.configured) && (
            <p className="mb-3 text-sm text-[var(--github-text-secondary)]">{t.deviceNote}</p>
          )}
          <ul className="space-y-3">
            {shown.map((s) => (
              <li
                key={s.provider}
                className="tl-card rounded-xl px-5 py-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{PROVIDER_LABELS[s.provider]}</p>
                    <p className="mt-2 text-sm">
                      {t.status}{' '}
                      {s.configured ? (
                        <>
                          <span className="text-emerald-400">{t.configured}</span>
                          {' · '}
                          <span className="text-[var(--github-text-secondary)]">
                            {s.encrypted ? t.encrypted : t.plain}
                          </span>
                        </>
                      ) : (
                        <span className="text-[var(--github-text-secondary)]">
                          {t.notConfigured}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {isOffered(s.provider) && (
                      <Button
                        type="button"
                        variant="emerald-soft"
                        size="sm"
                        onClick={() =>
                          setEditingProvider((cur) => (cur === s.provider ? null : s.provider))
                        }
                        aria-expanded={editingProvider === s.provider}
                        aria-controls={`ai-settings-editor-${s.provider}`}
                        className="min-h-11 text-xs sm:min-h-8"
                      >
                        {s.configured ? t.edit : t.configure}
                      </Button>
                    )}
                    {s.configured && (
                      <DestructiveActionButton
                        onClick={() => void onForget(s.provider)}
                        icon={<Trash2 size={12} aria-hidden="true" />}
                      >
                        {t.forget}
                      </DestructiveActionButton>
                    )}
                  </div>
                </div>
                {s.configured && (
                  <AiKeyBudget
                    key={`${s.provider}-${keyRevision}`}
                    provider={s.provider}
                  />
                )}
                {(s.provider === 'openai' || s.provider === 'gemini') && (
                  <p className="mt-3 text-sm text-[var(--github-text-secondary)]">{t.withdrawn[s.provider]}</p>
                )}
                {isOffered(s.provider) && getModelChoices(s.provider).length > 0 && (
                  <fieldset className="mt-3 min-w-0">
                    <legend className="text-xs text-[var(--github-text-secondary)]">
                      {t.modelUsed}{' '}
                      <span className="sr-only">{t.modelUsedWith(PROVIDER_LABELS[s.provider])}</span>
                    </legend>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {getModelChoices(s.provider).map((c) => {
                        const inputId = `ai-settings-model-${s.provider}-${c.id.replace(/[^a-z0-9]+/gi, '-')}`;
                        const checked = s.model === c.id;
                        return (
                          // The whole card is clickable; the radio's accessible
                          // name is the model name, the hint is its description.
                          <label
                            key={c.id}
                            htmlFor={inputId}
                            className={`flex min-w-0 cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-500/60 ${
                              checked
                                ? 'border-emerald-500/60 bg-emerald-500/10'
                                : 'border-[var(--github-border-secondary)] bg-transparent hover:border-[var(--github-border-primary)]'
                            }`}
                          >
                            <input
                              id={inputId}
                              type="radio"
                              name={`ai-settings-model-${s.provider}`}
                              value={c.id}
                              checked={checked}
                              onChange={() => onModelChange(s.provider, c.id)}
                              aria-labelledby={`${inputId}-name`}
                              aria-describedby={`${inputId}-hint`}
                              className="mt-1 accent-emerald-500 focus-visible:outline-none"
                            />
                            <span className="min-w-0">
                              <span id={`${inputId}-name`} className="block font-medium">
                                {c.label}
                              </span>
                              <span
                                id={`${inputId}-hint`}
                                className="block text-xs text-[var(--github-text-secondary)]"
                              >
                                {localizeModelHint(c.hint, locale)}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {modelSaveError === s.provider && (
                      <p role="alert" className="mt-2 text-xs text-[var(--github-red)]">
                        {t.modelNotSaved}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-[var(--github-text-secondary)]">
                      {t.payNote}
                    </p>
                  </fieldset>
                )}
                {editingProvider === s.provider && (
                  <div
                    id={`ai-settings-editor-${s.provider}`}
                    className="mt-4 rounded-lg border border-[var(--github-border-secondary)] bg-[var(--github-bg)]"
                  >
                    <AiKeySetup
                      provider={s.provider}
                      onSaved={() => void onSavedFromEditor()}
                      className="flex flex-col gap-3 p-4 text-sm text-[var(--github-text-primary)]"
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ai-settings-consent">
          <TileHeading id="ai-settings-consent" icon={ShieldCheck} accent="sky" title={t.consentTitle} />
          {consent ? (
            <div className="tl-card rounded-xl px-5 py-4">
              <p className="text-sm">
                <span className="text-emerald-400">{t.consentActive}</span>{' '}
                <span className="text-[var(--github-text-secondary)]">
                  {t.consentVersion(consent.version)}
                </span>
              </p>
              <p className="mt-2 text-sm text-[var(--github-text-secondary)]">
                {t.acceptedOn}{' '}
                <strong className="text-[var(--github-text-primary)]">
                  {formatSettingsDate(consent.acceptedAt, locale)}
                </strong>
                {' · '}{t.expiresOn}{' '}
                <strong className="text-[var(--github-text-primary)]">
                  {formatSettingsDate(consent.expiresAt, locale)}
                </strong>{' '}
                {t.daysLeft(daysRemaining(consent.expiresAt))}
              </p>
              <DestructiveActionButton
                onClick={() => void onRevokeConsent()}
                className="mt-3"
                icon={<Trash2 size={12} aria-hidden="true" />}
              >
                {t.revoke}
              </DestructiveActionButton>
            </div>
          ) : (
            <div className="tl-card rounded-xl px-5 py-4 text-sm text-[var(--github-text-secondary)]">
              {t.noConsent}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
