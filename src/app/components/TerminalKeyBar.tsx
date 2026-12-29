import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { APP_COPY } from '@/app/i18n/app';
import { useLocale } from '@/app/i18n/locale';
import type { SelectedEnvironment } from '../context/EnvironmentContext';

/**
 * Mobile special-character toolbar for the terminal sandbox (THI-307).
 *
 * On soft keyboards (iOS/Android) the shell characters that unlock the
 * redirection / pipes / options lessons (`|` `>` `~` `-` …) are buried 2–4
 * taps deep or simply absent. This horizontal, scrollable bar surfaces them as
 * 44px tap targets right above the input. It is rendered only on coarse-pointer
 * (touch) viewports by the parent — never on desktop.
 *
 * The full set never fits a phone width, so the row scrolls horizontally and
 * shows edge fades (right while more keys remain, left once scrolled) to make
 * the scrollability obvious — otherwise a clipped key reads as a bug.
 *
 * Keyboard-persistence: every button prevents the default `pointerdown` action
 * so the input never loses focus (iOS Safari fires pointerdown, not mousedown,
 * on buttons). The native keyboard stays open while keys are tapped; the
 * `click` still fires.
 */

interface TerminalKeyBarProps {
  /** Insert text at the current caret position in the terminal input. */
  onInsert: (text: string) => void;
  /** Trigger Tab autocompletion. */
  onTab: () => void;
  /** Recall the previous command (history ↑). */
  onHistoryPrev: () => void;
  /** Recall the next command (history ↓). */
  onHistoryNext: () => void;
  /**
   * Keep the right end free for the floating AI tutor button, which sits over
   * the bar's last keys (bottom-right, same height). The keys scroll short of it.
   */
  reserveEnd?: boolean;
  /** Active system: puts the characters its shell uses most first. */
  environment?: SelectedEnvironment;
  /** An editor is open (nano, vim, Edit): Escape and the arrows replace the history, every key goes to it. */
  onEditorKey?: (key: string) => void;
  /** A command holds the terminal: Ctrl+C and Ctrl+Z, which no phone keyboard has, replace the history. */
  onControl?: (key: 'C' | 'Z') => void;
}

const EDITOR_KEYS = [['Esc', 'Esc'], ['Left', '←'], ['Down', '↓'], ['Up', '↑'], ['Right', '→'], ['Tab', '⇥']] as const;

// The accessible name of each key is in `APP_COPY.*.terminal.key`, by value.
// Shell characters buried deep on (or absent from) mobile soft keyboards. Both
// rows hold the same keys: every character an exercise needs has one
// (terminalKeyBar.test.tsx checks the solutions). Only the order changes, since
// about five keys show before scrolling: the pipe and redirections lead, then
// what the lessons of that shell use most (`\` and `$_` in PowerShell).
const UNIX_KEYS = [
  '|', '>', '>>', '~', '*', '/', '-', '_', '"', "'", '$', '+', '=', ':', '&&', '&',
  ';', '<', '[', ']', '{', '}', '(', ')', '@', '\\', '%', '!', '?', '#', '^', '`',
];
const POWERSHELL_KEYS = [
  '|', '\\', '>', '>>', '$', '_', '{', '}', '(', ')', '[', ']', '"', "'", '-', ':',
  '=', '*', '/', '@', ';', '~', '&', '&&', '<', '+', '%', '!', '?', '#', '^', '`',
];
const INSERT_KEYS: Record<SelectedEnvironment, readonly string[]> = {
  linux: UNIX_KEYS,
  macos: UNIX_KEYS,
  windows: POWERSHELL_KEYS,
};

function KeyButton({
  children,
  onPress,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      // Touch-only bar — keep it out of the physical-keyboard Tab order (the
      // input already exposes ↑/↓/Tab). VoiceOver can still reach it by swipe.
      tabIndex={-1}
      // Keep the input focused so the native mobile keyboard stays open while
      // tapping keys. preventDefault on pointerdown blocks the focus shift on
      // both touch (iOS Safari fires pointerdown, not mousedown, on buttons)
      // and mouse; the subsequent click still fires the action.
      onPointerDown={(e) => e.preventDefault()}
      onClick={onPress}
      aria-label={label}
      className="flex shrink-0 items-center justify-center min-w-[2.75rem] h-11 px-2 rounded-md font-mono text-sm text-[var(--github-text-primary)] bg-[var(--github-bg)] border border-[var(--github-border-primary)] active:bg-[var(--github-border-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-0"
    >
      {children}
    </button>
  );
}

export function TerminalKeyBar({ onInsert, onTab, onHistoryPrev, onHistoryNext, reserveEnd = false, environment = 'linux', onEditorKey, onControl }: TerminalKeyBarProps) {
  const t = APP_COPY[useLocale()].terminal;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  // Starts false: on a phone the key set always overflows, so the right fade
  // must be present from the first paint (updateEdges corrects it after mount
  // for the rare non-overflowing case). Avoids a one-frame missing-fade flash.
  const [atEnd, setAtEnd] = useState(false);

  const updateEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setAtStart(el.scrollLeft <= 1);
    setAtEnd(el.scrollLeft >= max - 1);
  }, []);

  useEffect(() => {
    updateEdges();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateEdges, { passive: true });
    window.addEventListener('resize', updateEdges);
    return () => {
      el.removeEventListener('scroll', updateEdges);
      window.removeEventListener('resize', updateEdges);
    };
  }, [updateEdges]);

  // The keys that count are at the start of the row: a bar scrolled away would hide them.
  const holding = onControl !== undefined;
  useEffect(() => {
    if (holding && scrollRef.current) scrollRef.current.scrollLeft = 0;
  }, [holding]);

  return (
    <div className={`relative shrink-0 border-t border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] ${reserveEnd ? 'pe-16' : ''}`}>
      <div
        ref={scrollRef}
        role="toolbar"
        aria-label={t.keys}
        aria-orientation="horizontal"
        className="flex items-stretch gap-1 overflow-x-auto px-2 py-1.5 [scrollbar-width:none]"
      >
        {onEditorKey ? EDITOR_KEYS.map(([key, sign]) => <KeyButton key={key} onPress={() => onEditorKey(key)} label={t.arrow[key]}>{sign}</KeyButton>) : onControl ? (
          <>
            <KeyButton onPress={() => onControl('C')} label={t.interrupt}>Ctrl+C</KeyButton>
            {environment !== 'windows' && <KeyButton onPress={() => onControl('Z')} label={t.suspend}>Ctrl+Z</KeyButton>}
          </>
        ) : (
          <>
            <KeyButton onPress={onHistoryPrev} label={t.previousCommand}>↑</KeyButton>
            <KeyButton onPress={onHistoryNext} label={t.nextCommand}>↓</KeyButton>
            <KeyButton onPress={onTab} label={t.completion}>⇥</KeyButton>
          </>
        )}
        <span
          className="w-px self-center h-6 mx-0.5 shrink-0 bg-[var(--github-border-primary)]"
          aria-hidden="true"
        />
        {INSERT_KEYS[environment].map((key) => (
          <KeyButton key={key} onPress={() => onInsert(key)} label={t.insert(t.key[key] ?? key)}>
            {key}
          </KeyButton>
        ))}
      </div>

      {/* Scroll affordances — fade the edge that still hides keys. */}
      {!atStart && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[var(--github-border-secondary)] to-transparent"
        />
      )}
      {!atEnd && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 ${reserveEnd ? 'right-16' : 'right-0'} w-6 bg-gradient-to-l from-[var(--github-border-secondary)] to-transparent`}
        />
      )}
    </div>
  );
}

// Exported for the invariants test (every key labelled, every exercise typable).
export { INSERT_KEYS };
