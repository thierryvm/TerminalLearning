import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { APP_COPY } from '@/app/i18n/app';
import { useLocale } from '@/app/i18n/locale';
import { press } from '../data/editor';
import { screenOf, type KeyHint, type Row } from '../data/editor/screen';
import type { Session } from '../data/editor/types';
import { editorKey, pastedKeys } from './editorKeys';

/**
 * nano, vim and Edit, full size in the terminal. The behaviour is in
 * `data/editor`: this file measures the window, draws the rows and hands the
 * keys over. A hidden text field receives what is typed, so that dead keys,
 * AltGr and the keyboard of a phone work as in any field.
 */
interface TerminalEditorProps {
  session: Session;
  /** The next state of the editor, with the keys that led to it. */
  onKeys: (session: Session, keys: string[]) => void;
  localize?: (text: string, typed: string) => string;
  /** Touch screens: shortcuts on one line that scrolls, the most useful first. */
  coarse: boolean;
  /** Gives the parent a way to press a key (mobile key bar). */
  pressRef: React.RefObject<((key: string) => void) | null>;
}

/** The field is never empty: a phone tells of Backspace only when it has something to erase. */
const KEPT = '\u200b';
const FIRST = ['^O', '^X', '^S', '^Q', '^W', '^K', '^U'];
const byUse = (hints: KeyHint[]) => [...hints].sort((a, b) => (FIRST.indexOf(a.key) + 1 || 99) - (FIRST.indexOf(b.key) + 1 || 99));

const STYLE: Record<Row['style'], string> = {
  text: 'text-[var(--github-text-primary)]',
  message: 'text-[var(--github-text-primary)]',
  bar: 'bg-[var(--github-text-primary)] text-[var(--github-bg)]',
  faint: 'text-[#58a6ff]',
  choice: 'text-[var(--github-text-primary)]',
};
const REVERSED = 'bg-[var(--github-text-primary)] text-[var(--github-bg)]';

function useWindowSize(): [React.RefObject<HTMLDivElement | null>, React.RefObject<HTMLSpanElement | null>, { cols: number; rows: number }] {
  const box = useRef<HTMLDivElement>(null);
  const sample = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState({ cols: 80, rows: 20 });
  useLayoutEffect(() => {
    const el = box.current;
    const probe = sample.current;
    if (!el || !probe) return;
    const measure = () => {
      const { width, height } = probe.getBoundingClientRect();
      if (!width || !height) return;
      const cols = Math.max(20, Math.floor(el.clientWidth / (width / 10)));
      const rows = Math.max(5, Math.floor(el.clientHeight / height));
      setSize((old) => (old.cols === cols && old.rows === rows ? old : { cols, rows }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [box, sample, size];
}

/** The text of a row, with the selection, the line numbers and the cursor. */
function RowText({ row, cursor }: { row: Row; cursor: number | null }) {
  const text = cursor !== null && cursor >= row.text.length ? row.text.padEnd(cursor + 1) : row.text;
  const cuts = [...new Set([0, row.gutter ?? 0, ...(row.marked ?? []), ...(cursor === null ? [] : [cursor, cursor + 1]), text.length])].filter((n) => n <= text.length).sort((a, b) => a - b);
  const parts: ReactNode[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [from, to] = [cuts[i], cuts[i + 1]];
    const isCursor = from === cursor;
    const reversed = row.marked && from >= row.marked[0] && to <= row.marked[1];
    const className = isCursor ? (row.style === 'bar' || reversed ? 'bg-[var(--github-bg)] text-[var(--github-text-primary)]' : 'bg-[#3fb950] text-[var(--github-bg)]')
      : reversed ? REVERSED : from < (row.gutter ?? 0) ? 'text-[var(--github-text-secondary)]' : undefined;
    parts.push(<span key={from} className={className}>{text.slice(from, to)}</span>);
  }
  return <>{parts}</>;
}

export function TerminalEditor({ session, onKeys, localize, coarse, pressRef }: TerminalEditorProps) {
  const t = APP_COPY[useLocale()].terminal;
  const [box, sample, size] = useWindowSize();
  const field = useRef<HTMLTextAreaElement>(null);
  // The first line shown moves only when the cursor would leave the window.
  const [top, setTop] = useState(0);
  const shown = useMemo(
    () => screenOf(localize ? { ...session, message: localize(session.message, session.kind) } : session, size.cols, size.rows, top),
    [session, size, top, localize],
  );
  if (shown.top !== top) setTop(shown.top);

  // Several keys can arrive before the page is drawn again: they start from the last session.
  const latest = useRef(session);
  useEffect(() => { latest.current = session; }, [session]);
  const send = useCallback((keys: string[]) => {
    const used: string[] = [];
    let next = latest.current;
    for (const key of keys) {
      if (next.done) break;
      next = press(next, key);
      used.push(key);
    }
    if (!used.length) return;
    latest.current = next;
    onKeys(next, used);
  }, [onKeys]);

  useEffect(() => {
    pressRef.current = (key) => { send([key]); field.current?.focus(); };
    return () => { pressRef.current = null; };
  }, [send, pressRef]);

  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.value = KEPT;
    el.focus();
  }, []);

  const readField = () => {
    const el = field.current;
    if (!el) return;
    const { value } = el;
    el.value = KEPT;
    el.setSelectionRange(1, 1);
    if (!value.includes(KEPT)) send(['BS', ...pastedKeys(value)]);
    else send(pastedKeys(value.split(KEPT).join('')));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const key = editorKey({
      key: e.key, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, shiftKey: e.shiftKey,
      altGraph: e.getModifierState('AltGraph'), composing: e.nativeEvent.isComposing || e.keyCode === 229,
    });
    if (key === null) return;
    e.preventDefault();
    send([key]);
  };

  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const keys = pastedKeys(e.clipboardData.getData('text'));
    // As a real terminal does (bracketed paste): the text goes in, it is not read as orders.
    const orders = latest.current.kind === 'vim' && latest.current.vim.mode === 'normal' && !latest.current.prompt;
    send(orders ? ['i', ...keys, 'Esc'] : keys);
  };

  const status = shown.rows[shown.rows.length - 1].text.trim();
  const hints = coarse ? byUse(shown.hints) : shown.hints;
  const program = { nano: 'nano', pico: 'nano', vim: 'vim', edit: 'edit' }[session.kind];

  return (
    <div className="flex min-h-0 flex-1 flex-col px-2 py-1.5 font-mono text-sm" data-testid="terminal-editor">
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden" onClick={() => field.current?.focus()}>
        <span ref={sample} aria-hidden="true" className="invisible absolute whitespace-pre leading-5">{'0000000000'}</span>
        <div aria-hidden="true">
          {shown.rows.map((row, i) => (
            <div key={i} className={`min-h-5 leading-5 ${row.style === 'message' ? 'whitespace-pre-wrap break-words' : 'overflow-hidden whitespace-pre'} ${STYLE[row.style]}`}>
              <RowText row={row} cursor={shown.cursor?.row === i ? shown.cursor.col : null} />
            </div>
          ))}
        </div>
        <textarea
          ref={field}
          onInput={(e) => { if (!(e.nativeEvent as InputEvent).isComposing) readField(); }}
          onCompositionEnd={readField}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          aria-label={t.editor(program, session.name)}
          aria-describedby="terminal-editor-leave"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          rows={1}
          // 16px: a smaller field makes the iPhone zoom in.
          className="absolute bottom-0 left-0 h-5 w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-base text-transparent caret-transparent opacity-0 outline-none"
        />
        <span id="terminal-editor-leave" className="sr-only">{t.editorLeave}</span>
        <div className="sr-only" role="status">{`${status}. ${session.lines[session.row]}`}</div>
      </div>
      {hints.length > 0 && (
        <div
          role="toolbar"
          aria-label={t.editorKeys}
          className={coarse ? 'flex shrink-0 gap-1 overflow-x-auto py-1 [scrollbar-width:none]' : 'grid shrink-0 grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-2'}
        >
          {hints.map((h) => (
            <button
              key={h.key}
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => { send([h.key]); field.current?.focus(); }}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm text-left text-xs text-[var(--github-text-primary)] hover:bg-[var(--github-border-primary)] ${coarse ? 'h-11 border border-[var(--github-border-primary)] px-2' : 'py-0.5'}`}
            >
              <span className={`px-0.5 ${REVERSED}`}>{h.shown}</span>
              {h.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
