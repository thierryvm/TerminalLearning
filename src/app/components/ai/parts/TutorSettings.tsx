/**
 * The choices of the tutor: which provider answers, and, once a key is saved,
 * the link to the model choice and the button that deletes the key.
 */
import { Link } from 'react-router';

import { AI_TUTOR_COPY } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import type { Provider } from '@/lib/ai/keyManager';
import { PROVIDER_LABELS } from '@/lib/ai/providers/meta';

import { Button } from '../../ui/button';

// OpenAI is left out on purpose: its API refuses calls made from a browser
// (CORS), so the pill led to a dead end. GPT models stay reachable through
// OpenRouter. A key saved earlier can still be deleted from the settings page.
const OFFERED: readonly Provider[] = ['openrouter', 'anthropic', 'gemini'];

interface Props {
  provider: Provider;
  onProvider: (next: Provider) => void;
  /** Only when a key is saved for this provider. */
  onForgetKey?: () => void;
}

export function TutorSettings({ provider, onProvider, onForgetKey }: Props) {
  const locale = useLocale();
  const t = AI_TUTOR_COPY[locale].panel;
  return (
    <div
      id="ai-tutor-settings"
      className="flex flex-col gap-2 border-b border-[var(--github-border-primary)] px-3 py-2"
    >
      <div
        role="radiogroup"
        aria-label={t.providerAria}
        // Scrolls sideways on a very narrow screen rather than wrap or clip a pill.
        className="flex gap-1.5 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {OFFERED.map((p) => (
          <Button
            key={p}
            type="button"
            role="radio"
            aria-checked={provider === p}
            onClick={() => onProvider(p)}
            variant={provider === p ? 'emerald-soft' : 'tl-filter-pill'}
            size="sm"
            className="min-h-11 rounded-full px-3 text-xs md:min-h-8"
          >
            {PROVIDER_LABELS[p]}
          </Button>
        ))}
      </div>
      {onForgetKey && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
          <Button asChild variant="nav-link" size="link-inline" className="min-h-11 text-xs underline md:min-h-8">
            <Link to={localizePath('/app/settings', locale)}>{t.chooseModel}</Link>
          </Button>
          <Button
            type="button"
            variant="nav-link"
            size="link-inline"
            onClick={onForgetKey}
            className="min-h-11 text-xs underline md:min-h-8"
          >
            {t.forgetKey}
          </Button>
        </div>
      )}
    </div>
  );
}
