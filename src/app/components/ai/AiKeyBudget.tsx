/**
 * AiKeyBudget — what a stored key has spent and what is left on it.
 *
 * Nothing is asked before the learner presses the button: the settings page
 * says that no data leaves the browser until then. An encrypted key needs its
 * passphrase, which is dropped as soon as the key is read. Mount it with a
 * `key` that changes with the stored key, so an old amount never stays shown.
 */
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ExternalLink, Wallet } from 'lucide-react';

import { AI_SESSION_CLEARED_EVENT, getKey, type Provider } from '@/lib/ai/keyManager';
import {
  BILLING_URLS,
  fetchOpenRouterBudget,
  KeyBudgetError,
  type KeyBudget,
} from '@/lib/ai/keyBudget';
import { PROVIDER_LABELS } from '@/lib/ai/providers/meta';
import { AI_KEY_BUDGET_COPY, formatUsd } from '@/app/i18n/aiKeyBudget';
import { useLocale } from '@/app/i18n/locale';
import { Button } from '../ui/button';

const TIMEOUT_MS = 10_000;

type State =
  | { step: 'idle' | 'passphrase' | 'loading' }
  | { step: 'done'; budget: KeyBudget }
  | { step: 'error'; message: string };

interface Props {
  provider: Provider;
  encrypted: boolean;
}

function BillingLink({ href, label, newTab }: { href: string; label: string; newTab: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1 rounded text-emerald-400 underline outline-none hover:text-emerald-300 focus-visible:ring-2 focus-visible:ring-emerald-500/60 sm:min-h-0"
    >
      {label}
      <ExternalLink size={12} aria-hidden="true" />
      <span className="sr-only"> {newTab}</span>
    </a>
  );
}

export function AiKeyBudget({ provider, encrypted }: Props) {
  const locale = useLocale();
  const t = AI_KEY_BUDGET_COPY[locale];
  const inputId = useId();
  const [state, setState] = useState<State>({ step: 'idle' });
  const [passphrase, setPassphrase] = useState('');
  const [wrongPassphrase, setWrongPassphrase] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    const clear = () => {
      request.current?.abort();
      request.current = null;
      setPassphrase('');
      setWrongPassphrase(false);
      setState({ step: 'idle' });
    };
    window.addEventListener(AI_SESSION_CLEARED_EVENT, clear);
    return () => {
      window.removeEventListener(AI_SESSION_CLEARED_EVENT, clear);
      request.current?.abort();
      request.current = null;
    };
  }, []);

  const billingUrl = BILLING_URLS[provider];
  if (!billingUrl) return null;

  if (provider !== 'openrouter') {
    return (
      <p className="mt-3 text-xs text-[var(--github-text-secondary)]">
        {t.onlyOnSite(PROVIDER_LABELS[provider])}{' '}
        <BillingLink href={billingUrl} label={t.siteLink(PROVIDER_LABELS[provider])} newTab={t.newTab} />
      </p>
    );
  }

  async function load(secret?: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    setWrongPassphrase(false);
    setState({ step: 'loading' });
    try {
      const apiKey = await getKey(provider, secret);
      // Replaced, unmounted or signed out while the key was being read.
      if (request.current !== controller) return;
      if (apiKey === null) {
        if (encrypted) {
          setWrongPassphrase(true);
          setState({ step: 'passphrase' });
        } else {
          setState({ step: 'error', message: t.errors.unavailable });
        }
        return;
      }
      setPassphrase('');
      const budget = await fetchOpenRouterBudget(apiKey, controller.signal);
      if (request.current === controller) setState({ step: 'done', budget });
    } catch (err) {
      if (request.current !== controller) return;
      const code = err instanceof KeyBudgetError ? err.code : 'unavailable';
      setState({ step: 'error', message: t.errors[code] });
    } finally {
      clearTimeout(timer);
    }
  }

  function onShow() {
    if (encrypted) {
      setWrongPassphrase(false);
      setState({ step: 'passphrase' });
    } else {
      void load();
    }
  }

  function onUnlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (passphrase.length > 0) void load(passphrase);
  }

  const budget = state.step === 'done' ? state.budget : null;

  return (
    <div className="mt-3 text-sm">
      {state.step === 'passphrase' ? (
        <form onSubmit={onUnlock} className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-xs text-[var(--github-text-secondary)]">
            {t.passphraseLabel}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id={inputId}
              type="password"
              // Same reason as AiPassphrasePrompt: no password manager autofill.
              autoComplete="one-time-code"
              spellCheck={false}
              autoFocus
              value={passphrase}
              onChange={(e) => {
                setPassphrase(e.target.value);
                setWrongPassphrase(false);
              }}
              aria-invalid={wrongPassphrase}
              aria-describedby={wrongPassphrase ? `${inputId}-error` : undefined}
              className="min-h-11 min-w-0 flex-1 rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg)] px-3 text-base text-[var(--github-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 sm:min-h-8 sm:max-w-xs md:text-sm"
            />
            <Button
              type="submit"
              variant="emerald-soft"
              size="sm"
              disabled={passphrase.length === 0}
              className="min-h-11 text-xs sm:min-h-8"
            >
              {t.show}
            </Button>
          </div>
          {wrongPassphrase && (
            <p id={`${inputId}-error`} role="alert" className="text-xs text-[var(--github-red)]">
              {t.passphraseWrong}
            </p>
          )}
        </form>
      ) : (
        <Button
          type="button"
          variant="ghost-gh"
          size="sm"
          // Not `disabled`: it would drop the keyboard focus during the request.
          onClick={state.step === 'loading' ? undefined : onShow}
          aria-disabled={state.step === 'loading'}
          className="min-h-11 text-xs sm:min-h-8"
        >
          <Wallet size={12} aria-hidden="true" />
          {budget ? t.refresh : t.show}
        </Button>
      )}

      <div aria-live="polite">
        {state.step === 'loading' && (
          <p className="mt-2 text-xs text-[var(--github-text-secondary)]">{t.loading}</p>
        )}
        {budget && (
          <>
            <p className="mt-2">
              {t.used} <strong>{formatUsd(budget.used, locale)}</strong>
            </p>
            {budget.limit !== null && budget.remaining !== null ? (
              <p className="mt-1">
                {t.left}{' '}
                <strong className={budget.remaining === 0 ? 'text-[var(--github-red)]' : 'text-emerald-400'}>
                  {formatUsd(budget.remaining, locale)}
                </strong>{' '}
                <span className="text-[var(--github-text-secondary)]">
                  {t.ofLimit(formatUsd(budget.limit, locale))}
                  {budget.reset && `, ${t.resets[budget.reset]}`}
                </span>
              </p>
            ) : (
              <p className="mt-1">{t.noLimit}</p>
            )}
            <p className="mt-2 text-xs text-[var(--github-text-secondary)]">
              {budget.limit !== null && `${t.accountNote} `}
              <BillingLink href={billingUrl} label={t.accountLink} newTab={t.newTab} />
            </p>
          </>
        )}
      </div>
      {state.step === 'error' && (
        <p role="alert" className="mt-2 text-xs text-[var(--github-red)]">
          {state.message}
        </p>
      )}
    </div>
  );
}
