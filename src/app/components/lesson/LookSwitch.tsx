import { Palette } from 'lucide-react';
import { Button } from '../ui/button';
import type { EnvId } from '../../data/curriculum';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';
import { wearLook } from '../../lib/terminalLook';

/** Above the terminal: back to the original one, or to the look the learner kept. */
export function LookSwitch({ env, worn }: { env: EnvId; worn: boolean }) {
  const t = APP_COPY[useLocale()].lesson;
  return (
    <Button type="button" variant="nav-link" size="tl-nav-inline-xs" onClick={() => wearLook(env, !worn)} className="gap-1.5">
      <Palette className="size-3" aria-hidden="true" />
      <span>{worn ? t.originalTerminal : t.myLook}</span>
    </Button>
  );
}
