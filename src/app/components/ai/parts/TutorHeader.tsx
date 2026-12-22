/**
 * Top of the tutor panel: its name, the provider and model in use, the
 * settings toggle (conversation only) and the close button.
 */
import { Settings2, Sparkles, X } from 'lucide-react';

import { AI_TUTOR_COPY } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';

import { Button } from '../../ui/button';

interface Props {
  provider: string;
  model: string;
  /** Absent before the conversation: the choices are then always on screen. */
  settings?: { open: boolean; onToggle: () => void };
  onClose: () => void;
}

/** 44 px on a phone (Apple floor), 36 px with a mouse. */
const ICON_BUTTON = 'min-h-11 min-w-11 md:min-h-9 md:min-w-9';

export function TutorHeader({ provider, model, settings, onClose }: Props) {
  const t = AI_TUTOR_COPY[useLocale()].panel;
  return (
    <header className="tl-tutor-head flex items-center gap-3 border-b border-[var(--github-border-primary)] px-3 py-2.5">
      <span className="tl-icon-tile" aria-hidden="true">
        <Sparkles size={18} />
      </span>
      {/* Two lines, so the name is never cut by a long model label. */}
      <h2 id="ai-tutor-title" className="min-w-0 flex-1" title={t.title(provider, model)}>
        <span className="block text-sm font-semibold text-[var(--github-text-primary)]">{t.name}</span>{' '}
        <span className="block truncate text-xs font-normal text-[var(--github-text-secondary)]">
          {provider} • {model}
        </span>
      </h2>
      <div className="flex shrink-0 items-center gap-1">
        {settings && (
          <Button
            type="button"
            variant="tl-icon-ghost"
            size="icon"
            onClick={settings.onToggle}
            aria-label={t.settingsAria}
            title={t.settingsAria}
            aria-expanded={settings.open}
            aria-controls="ai-tutor-settings"
            className={`${ICON_BUTTON} ${settings.open ? 'bg-[var(--github-bg-tertiary)] text-[var(--github-text-primary)]' : ''}`}
          >
            <Settings2 aria-hidden="true" />
          </Button>
        )}
        <Button
          type="button"
          variant="tl-icon-ghost"
          size="icon"
          onClick={onClose}
          aria-label={t.closeAria}
          className={ICON_BUTTON}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    </header>
  );
}
