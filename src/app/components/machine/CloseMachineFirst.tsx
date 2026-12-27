/**
 * Takes the place of a field that receives a secret while the Linux machine runs.
 *
 * Its frame has no access to the page, but a frame can ask for the keyboard
 * with `window.focus()` in the seconds after it was used. If its screen ever ran
 * foreign code, a key typed here would end up in it. Pausing the machine would
 * not help (the code would live in the screen): only removing the frame does.
 */
import { useLayoutEffect, useRef } from 'react';
import { CLOSE_MACHINE_COPY } from '@/app/i18n/closeMachine';
import { useLocale } from '@/app/i18n/locale';
import { Button } from '../ui/button';
import { useMachineRun } from './machineRun';

export function CloseMachineFirst() {
  const t = CLOSE_MACHINE_COPY[useLocale()];
  const { close } = useMachineRun();
  // The keyboard and the screen reader come here, as they would to the field; never on the button, which erases.
  const notice = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => notice.current?.focus(), []);
  return (
    <div ref={notice} tabIndex={-1} role="note" className="flex w-full flex-col gap-2 rounded-md border border-amber-500/40 bg-[var(--github-bg-secondary)] p-3 text-sm text-[var(--github-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60">
      <p>{t.why}</p>
      <p className="text-xs text-[var(--github-text-secondary)]">{t.lost}</p>
      <Button type="button" variant="emerald-soft" onClick={close} className="mt-1 h-auto min-h-11 self-start whitespace-normal py-2 text-left md:min-h-9">
        {t.close}
      </Button>
    </div>
  );
}
