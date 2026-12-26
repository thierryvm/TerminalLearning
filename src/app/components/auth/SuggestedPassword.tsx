import { useEffect, useRef, useState } from 'react';
import { suggestPassword } from '../../../lib/auth/suggestPassword';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { TEXT_LINK_CLASS } from './fieldStyles';

const COPIED_MS = 3000;
const ACTION_CLASS = `min-h-11 min-w-11 px-1 text-xs font-mono ${TEXT_LINK_CLASS}`;

type News = 'none' | 'filled' | 'replaced' | 'copied' | 'refused';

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
  const [visible, setVisible] = useState(true);
  /** `count` makes the same news twice in a row two announcements. */
  const [news, setNews] = useState<{ kind: News; count: number }>({ kind: 'none', count: 0 });
  const current = useRef<string | null>(null);
  const tell = (kind: News) => setNews(({ count }) => ({ kind, count: count + 1 }));

  useEffect(() => {
    if (news.kind !== 'copied') return;
    const timer = setTimeout(() => setNews({ kind: 'none', count: 0 }), COPIED_MS);
    return () => clearTimeout(timer);
  }, [news]);

  const filled = suggested !== null && suggested === value;

  const suggest = () => {
    const password = suggestPassword(locale);
    current.current = password;
    setSuggested(password);
    setVisible(true);
    tell(filled ? 'replaced' : 'filled');
    onSuggest(password);
  };

  const copy = async (password: string) => {
    let answer: News = 'copied';
    try {
      await navigator.clipboard.writeText(password);
    } catch {
      // Refused, or no clipboard at all in this browser.
      answer = 'refused';
    }
    // Another one may have taken its place while the browser was asking.
    if (current.current === password) tell(answer);
  };

  const copied = news.kind === 'copied';
  // A screen reader is told where the password is, and never says it aloud on its own.
  const said = { none: '', filled: t.filled, replaced: t.replaced, copied: t.copied, refused: t.copyRefused }[filled ? news.kind : 'none'];

  return (
    <div>
      {filled && visible && (
        <div className="rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-bg)] p-3">
          {/* Translated by the browser, the words shown would no longer be the ones in the field. */}
          <p translate="no" className="notranslate select-all break-words font-mono text-sm text-emerald-400">
            {suggested}
          </p>
          <p className="mt-2 text-xs text-[var(--github-text-secondary)]">{t.keep}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-x-4">
        <Button type="button" variant="link" size="link-inline" disabled={disabled} onClick={suggest} aria-label={filled ? t.anotherLabel : undefined} className={ACTION_CLASS}>
          {filled ? t.another : t.ask}
        </Button>
        {filled && (
          <>
            <Button type="button" variant="link" size="link-inline" onClick={() => void copy(suggested)} aria-label={copied ? undefined : t.copyLabel} className={ACTION_CLASS}>
              {copied ? t.copied : t.copy}
            </Button>
            <Button type="button" variant="link" size="link-inline" onClick={() => setVisible((v) => !v)} className={ACTION_CLASS}>
              {visible ? t.hide : t.show}
            </Button>
          </>
        )}
      </div>
      <p role="status" className={said && news.kind === 'refused' ? 'font-mono text-xs text-[var(--github-red)]' : 'sr-only'}>
        <span key={news.count}>{said}</span>
      </p>
    </div>
  );
}
