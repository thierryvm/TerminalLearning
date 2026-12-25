/**
 * The result of an action, read by screen readers: the button that was clicked
 * is often gone afterwards, so the focus moves to the message. When the button
 * stays (a copy), `stay` leaves the focus on it.
 */
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export function useActionMessage() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [message, setMessage] = useState<{ text: string; failed: boolean; stay: boolean } | null>(null);
  const show = useCallback((text: string, failed = false, stay = false) => setMessage({ text, failed, stay }), []);
  // Once the text is there: focusing an empty paragraph would read nothing.
  useLayoutEffect(() => {
    if (message && !message.stay) ref.current?.focus();
  }, [message]);
  const clear = useCallback(() => setMessage(null), []);
  const node = (
    <p
      ref={ref}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      className={`empty:absolute rounded text-sm break-words outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${message?.failed ? 'text-[var(--github-red)]' : 'text-emerald-400'}`}
    >
      {message?.text}
    </p>
  );
  return { show, clear, node };
}
