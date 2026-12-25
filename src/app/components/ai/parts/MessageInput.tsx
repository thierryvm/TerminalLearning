/**
 * MessageInput — the question box, bound to `useAiTutor.send`.
 *
 * Submits on Enter, inserts a newline on Shift+Enter. Caps input at the
 * sanitizer's 2000-char ceiling so the user gets immediate feedback rather
 * than a `too_long` rejection downstream. While an answer is streaming, the
 * learner can already type the next question, and Send becomes Stop.
 *
 * A question that got no answer (network, refused key…) comes back in the box:
 * nobody should have to type it twice.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { SendHorizontal, Square } from 'lucide-react';

import { AI_TUTOR_COPY } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';

import { Button } from '../../ui/button';

const MAX_CHARS = 2000;

/** Send and Stop share one spot: a tap this soon after the swap was meant for the other one. */
const SWAP_GUARD_MS = 400;

/** Below this many characters left, the counter shows. */
const COUNTER_FROM = 200;

interface Props {
  /** `false` when the question was not answered. */
  onSend: (text: string) => Promise<boolean>;
  streaming: boolean;
  onStop: () => void;
  /** Small print under the box (mode, questions left). */
  children?: ReactNode;
}

export function MessageInput({ onSend, streaming, onStop, children }: Props) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  const { input: t, panel } = AI_TUTOR_COPY[useLocale()];

  useEffect(() => {
    // Skip auto-focus on touch devices: focusing a textarea pops the on-screen
    // keyboard immediately, which is intrusive when the user is still reading
    // the onboarding text. The user taps the textarea explicitly when ready.
    const isTouch =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (!isTouch) ref.current?.focus();
  }, []);

  const swappedAtRef = useRef(Number.NEGATIVE_INFINITY);
  const wasStreamingRef = useRef(streaming);
  useEffect(() => {
    if (wasStreamingRef.current === streaming) return;
    wasStreamingRef.current = streaming;
    swappedAtRef.current = performance.now();
  }, [streaming]);
  const onTap = (action: () => void) => () => {
    if (performance.now() - swappedAtRef.current >= SWAP_GUARD_MS) action();
  };

  const submit = async () => {
    const trimmed = text.trim();
    if (trimmed.length === 0 || streaming) return;
    setText('');
    const answered = await onSend(trimmed);
    if (!answered) setText((current) => current || trimmed);
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.metaKey) {
      e.preventDefault();
      void submit();
    }
  };

  const remaining = MAX_CHARS - text.length;

  return (
    <div className="flex flex-col gap-2 border-t border-[var(--github-border-primary)] p-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={ref}
          name="ai-tutor-question"
          id="ai-tutor-question"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          rows={2}
          maxLength={MAX_CHARS}
          placeholder={t.placeholder}
          aria-label={t.aria}
          aria-describedby="ai-tutor-notice"
          // 16 px on a phone: under that, iOS zooms the page on focus.
          className="min-w-0 flex-1 resize-none rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] px-3 py-2 text-base text-[var(--github-text-primary)] outline-none placeholder:text-[var(--github-text-secondary)] focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-0 md:text-sm"
        />
        {streaming ? (
          <Button
            type="button"
            variant="ghost-gh"
            size="icon"
            onClick={onTap(onStop)}
            aria-label={t.stop}
            title={t.stop}
            className="size-11 rounded-lg md:size-10"
          >
            <Square aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="emerald-nav"
            size="icon"
            onClick={onTap(() => void submit())}
            disabled={text.trim().length === 0}
            aria-label={t.send}
            title={t.send}
            className="size-11 rounded-lg md:size-10"
          >
            <SendHorizontal aria-hidden="true" />
          </Button>
        )}
      </div>
      <p id="ai-tutor-notice" className="text-xs text-[var(--github-text-secondary)]">
        {panel.aiNotice}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[var(--github-text-secondary)]">
        {children}
        {remaining <= COUNTER_FROM && (
          <span aria-live="polite">
            {remaining} / {MAX_CHARS}
          </span>
        )}
      </div>
    </div>
  );
}
