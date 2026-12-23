/**
 * End of a lesson of « Personnaliser son terminal »: keep the prompt on screen
 * for the other lessons (lib/terminalLook.ts), or go back to the original one.
 */
import { Palette } from 'lucide-react';
import { Button } from '../ui/button';
import type { TerminalLook } from '../../data/commands/lookShape';
import type { EnvId } from '../../data/curriculum';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';
import { keepLook, useKeptLook, wearLook } from '../../lib/terminalLook';

const SYSTEM: Record<EnvId, string> = { linux: 'Linux', macos: 'macOS', windows: 'Windows' };

export function KeepLook({ look, env }: { look: TerminalLook; env: EnvId }) {
  const t = APP_COPY[useLocale()].lesson;
  const kept = useKeptLook(env);
  const isKept = kept.on && JSON.stringify(kept.look) === JSON.stringify(look);
  return (
    <div className="mt-4 rounded-xl border border-[var(--github-border-primary)] p-4 space-y-3">
      <p role="status" className="text-sm text-[var(--github-text-secondary)]">
        {isKept ? t.lookKept(SYSTEM[env]) : t.keepLookWhy(SYSTEM[env])}
      </p>
      <Button
        type="button"
        variant={isKept ? 'nav-link' : 'emerald-soft'}
        size={isKept ? 'tl-nav-inline' : 'tl-nav-cta'}
        onClick={() => (isKept ? wearLook(env, false) : keepLook(env, look))}
        className={isKept ? '-ml-2 gap-2' : undefined}
      >
        <Palette className="size-4" aria-hidden="true" />
        <span>{isKept ? t.originalTerminal : t.keepLook}</span>
      </Button>
    </div>
  );
}
