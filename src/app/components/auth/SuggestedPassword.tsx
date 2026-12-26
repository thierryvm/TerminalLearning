import { useEffect, useRef, useState } from 'react';
import { suggestPassword } from '../../../lib/auth/suggestPassword';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { TEXT_LINK_CLASS } from './fieldStyles';

const COPIED_MS = 3000;
const ACTION_CLASS = `min-h-11 min-w-11 px-1 text-xs font-mono ${TEXT_LINK_CLASS}`;

interface SuggestedPasswordProps {
  /** What the password field holds. Once changed by hand, the suggestion is no longer shown. */
  value: string;
  /** Fills the password field. */
  onSuggest: (password: string) => void;
  disabled?: boolean;
}

/**
 * For whoever has no idea for a password: a few random words, put in the field
 * and shown in full so that they can be copied or written down.
 */
export function SuggestedPassword({ value, onSuggest, disabled }: SuggestedPasswordProps) {
  const locale = useLocale();
  const { suggest: t } = AUTH_COPY[locale];
  const [suggested, setSuggested] = useState<string | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  const [news, setNews] = useState<'none' | 'filled' | 'copied' | 'refused'>('none');

  useEffect(() => {
    if (news !== 'copied') return;
    const timer = setTimeout(() => setNews('none'), COPIED_MS);
    return () => clearTimeout(timer);
  }, [news]);

  const suggest = () => {
    const password = suggestPassword(locale);
    setSuggested(password);
    setNews('filled');
    onSuggest(password);
  };

  const hide = () => {
    setSuggested(null);
    // The button pressed goes away with the words.
    first.current?.focus();
  };

  const copy = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password);
      setNews('copied');
    } catch {
      setNews('refused');
    }
  };

  const shown = suggested !== null && suggested === value;
  // A screen reader is told where the password is, and never says it aloud on its own.
  const said = { none: '', filled: t.filled, copied: t.copied, refused: t.copyRefused }[shown ? news : 'none'];

  return (
    <div>
      {shown && (
        <div className="rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-bg)] p-3">
          {/* Translated by the browser, the words shown would no longer be the ones in the field. */}
          <p translate="no" className="notranslate select-all break-words font-mono text-sm text-emerald-400">
            {suggested}
          </p>
          <p className="mt-2 text-xs text-[var(--github-text-secondary)]">{t.keep}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-x-4">
        <Button ref={first} type="button" variant="link" size="link-inline" disabled={disabled} onClick={suggest} aria-label={shown ? t.anotherLabel : undefined} className={ACTION_CLASS}>
          {shown ? t.another : t.ask}
        </Button>
        {shown && (
          <>
            <Button type="button" variant="link" size="link-inline" onClick={() => void copy(suggested)} aria-label={news === 'copied' ? undefined : t.copyLabel} className={ACTION_CLASS}>
              {news === 'copied' ? t.copied : t.copy}
            </Button>
            <Button type="button" variant="link" size="link-inline" onClick={hide} aria-label={t.hideLabel} className={ACTION_CLASS}>
              {t.hide}
            </Button>
          </>
        )}
      </div>
      <p role="status" className={said && news === 'refused' ? 'font-mono text-xs text-[var(--github-red)]' : 'sr-only'}>
        {said}
      </p>
    </div>
  );
}
