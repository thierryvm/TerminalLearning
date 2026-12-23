import { useEffect, useRef, useState } from 'react';

type Step = 'idle' | 'confirm' | 'done';

/**
 * The steps of a restart, asked twice in place. The clicked button leaves the
 * page at each step, so the focus follows: `start`, then `cancel`, then `message`.
 */
export function useRestartSteps() {
  const [step, setStep] = useState<Step>('idle');
  const start = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  const move = useRef(false);

  const go = (next: Step) => {
    move.current = true;
    setStep(next);
  };
  useEffect(() => {
    if (!move.current) return;
    move.current = false;
    ({ idle: start, confirm: cancel, done: message })[step].current?.focus();
  }, [step]);

  return { step, go, start, cancel, message };
}
