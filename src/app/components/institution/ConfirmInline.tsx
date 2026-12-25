/** A question asked in place before something hard to undo. « No » takes the focus. */
import { useId } from 'react';

import { Button } from '../ui/button';

interface ConfirmInlineProps {
  text: string;
  yes: string;
  no: string;
  busy: boolean;
  onYes: () => void;
  onNo: () => void;
}

export function ConfirmInline({ text, yes, no, busy, onYes, onNo }: ConfirmInlineProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="basis-full min-w-0 flex flex-col gap-2 rounded-md border border-[var(--github-red)]/40 p-3">
      <p id={id} className="text-sm text-[var(--github-text-primary)] break-words">{text}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="destructive" className="min-h-11 aria-disabled:opacity-50" aria-describedby={id} aria-disabled={busy || undefined} onClick={() => { if (!busy) onYes(); }}>
          {yes}
        </Button>
        <Button type="button" variant="ghost-gh" className="min-h-11 aria-disabled:opacity-50" autoFocus aria-describedby={id} aria-disabled={busy || undefined} onClick={() => { if (!busy) onNo(); }}>
          {no}
        </Button>
      </div>
    </div>
  );
}
