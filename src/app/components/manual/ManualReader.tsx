import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { APP_COPY } from '@/app/i18n/app';
import { useLocale } from '@/app/i18n/locale';
import type { Block, ManualPage } from '../../data/manual/types';
import { ManualText, type Marked } from './ManualText';
import { bestMatch, findMatches } from './manualSearch';
import { readerAction, type ReaderAction, type ReaderKind } from './readerKeys';

/**
 * A manual, full size in the terminal: `man ls`, Ctrl+G in nano, `:help` in
 * vim. Also a file, line by line: `less notes.txt`, `… | more`. It scrolls like any text, with a finger or a wheel, and obeys the keys
 * of the program it stands for (readerKeys.ts). The ways out are always
 * written at the bottom, as buttons too.
 */
interface ManualReaderProps {
  page: ManualPage;
  kind: ReaderKind;
  /** Look for this word on opening (`:help dd`): another word is another reader (`key`). */
  wanted?: string;
  /** Touch screens: keys the size of a finger. */
  coarse: boolean;
  /** Touch screens: leaves the right end of the bar free, for the tutor's floating button. */
  reserveEnd?: boolean;
  onClose: () => void;
  /** vim only: the order typed after `:`. */
  onOrder?: (order: string) => void;
}

const KEY = 'rounded-sm bg-[var(--github-text-primary)] px-1 text-[var(--github-bg)]';
const LINE = 20;

export function ManualReader({ page, kind, wanted = '', coarse, reserveEnd = false, onClose, onOrder }: ManualReaderProps) {
  const t = APP_COPY[useLocale()].terminal.manual;
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const before = useRef('');
  const [asking, setAsking] = useState<'search' | 'order' | null>(null);
  const [typed, setTyped] = useState('');
  // `:help dd`: read once, on opening.
  const file = page.file;
  const exact = file !== undefined && !file.anyCase;
  const [look, setLook] = useState(() => {
    const found = findMatches(page.blocks, wanted, exact);
    return found.length ? { word: wanted, at: bestMatch(page.blocks, found, wanted) } : { word: '', at: 0 };
  });
  const missing = page.file ? t.missingInFile : t.missing;
  const [message, setMessage] = useState(wanted && !look.word ? missing(wanted) : '');
  const [place, setPlace] = useState(0);
  const matches = useMemo(() => findMatches(page.blocks, look.word, exact), [page, look.word, exact]);

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const left = el.scrollHeight - el.clientHeight;
    setPlace(left <= 1 ? 100 : Math.min(100, Math.round((100 * el.scrollTop) / left)));
  }, []);

  useEffect(() => {
    // The word it opens on is brought to the middle just after.
    if (box.current) box.current.scrollTop = page.file?.bottom ? box.current.scrollHeight : 0;
    box.current?.focus({ preventScroll: true });
    measure();
  }, [page, measure]);

  const goTo = useCallback((word: string, at: number) => {
    setLook({ word, at });
    setMessage('');
  }, []);

  /** The first place from what is on screen on, as less does; the top again after the last one. */
  const search = useCallback((word: string) => {
    const found = findMatches(page.blocks, word, exact);
    if (!found.length) { setLook({ word: '', at: 0 }); setMessage(missing(word)); return; }
    const el = box.current;
    const top = el?.getBoundingClientRect().top ?? 0;
    const rows = [...(el?.querySelectorAll<HTMLElement>('[data-block]') ?? [])];
    const first = rows.findIndex((r) => r.getBoundingClientRect().bottom > top);
    goTo(word, Math.max(0, found.findIndex((m) => m.block >= first)));
  }, [page, exact, goTo, missing]);

  // The place found comes to the middle of the window, without moving the page around it.
  useEffect(() => {
    const el = box.current;
    const mark = look.word ? el?.querySelector<HTMLElement>(`[data-match="${look.at}"]`) : null;
    if (!el || !mark) return;
    el.scrollTop += mark.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientHeight / 2;
  }, [look]);

  const act = useCallback((action: ReaderAction) => {
    const el = box.current;
    if (!el) return;
    const page = Math.max(LINE, el.clientHeight - 2 * LINE);
    const by = (n: number) => {
      // `more` is over once its last line was shown.
      if (n > 0 && file?.leavesAtEnd && el.scrollHeight - el.clientHeight - el.scrollTop <= 1) return onClose();
      el.scrollTop += n;
    };
    switch (action) {
      case 'close': return onClose();
      case 'line-down': return by(LINE);
      case 'line-up': return by(-LINE);
      case 'page-down': return by(page);
      case 'page-up': return by(-page);
      case 'half-down': return by(page / 2);
      case 'half-up': return by(-page / 2);
      case 'top': el.scrollTop = 0; return;
      case 'bottom': el.scrollTop = el.scrollHeight; return;
      case 'how-to-leave': return setMessage(t.vimLeave);
      case 'search': case 'order': setTyped(''); setMessage(''); setAsking(action); return;
      case 'next': case 'previous':
        if (!matches.length) return setMessage(t.nothingYet);
        return goTo(look.word, (look.at + (action === 'next' ? 1 : matches.length - 1)) % matches.length);
    }
  }, [onClose, file, matches, look, goTo, t]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // A link reached with Tab opens as anywhere else.
    if (e.target !== e.currentTarget && (e.key === 'Enter' || e.key === ' ')) return;
    if (['Shift', 'Control', 'Alt', 'AltGraph', 'Meta'].includes(e.key)) return;
    const altGraph = e.getModifierState('AltGraph');
    const action = readerAction(kind, { key: e.key, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, altGraph }, before.current);
    before.current = /^[gZ]$/.test(e.key) ? e.key : '';
    if (!action) {
      // `more` never goes back up: the browser must not do it instead.
      if (kind === 'more' && /^(?:Arrow|Page|Home$|End$)/.test(e.key)) e.preventDefault();
      return;
    }
    e.preventDefault();
    act(action);
  };

  const leaveField = () => { setAsking(null); box.current?.focus({ preventScroll: true }); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const said = typed.trim();
    leaveField();
    if (asking === 'order') onOrder?.(said);
    else if (said) search(said);
  };
  useEffect(() => { if (asking) field.current?.focus(); }, [asking]);

  /** The places found, block by block: read once, not once for each line. */
  const marks = useMemo(() => {
    const byBlock = new Map<string, Marked[]>();
    matches.forEach((m, id) => {
      const key = `${m.block} ${m.field}`;
      const list = byBlock.get(key) ?? [];
      list.push({ from: m.from, to: m.to, id, current: id === look.at });
      byBlock.set(key, list);
    });
    return byBlock;
  }, [matches, look.at]);
  const marksOf = (block: number, name: 'term' | 'text'): Marked[] => marks.get(`${block} ${name}`) ?? [];

  const keys = kind === 'nano' ? { down: '^V', up: '^Y', search: '/', close: '^X' } : kind === 'vim' ? { down: '^F', up: '^B', search: '/', close: ':q' } : { down: coarse ? 'f' : t.space, up: 'b', search: '/', close: 'q' };
  const buttons: Array<[ReaderAction, string, string]> = [
    ['close', keys.close, t.close], ['page-down', keys.down, t.pageDown],
    ...(kind === 'more' ? [] : [['page-up', keys.up, t.pageUp], ['search', keys.search, t.search]] as Array<[ReaderAction, string, string]>),
    ...(look.word ? [['next', 'n', t.next] as [ReaderAction, string, string]] : []),
  ];
  const status = message || (look.word ? t.found(look.at + 1, matches.length, look.word) : place >= 100 ? (file?.leavesAtEnd ? t.endCloses : file ? t.endOfFile(page.title) : t.end) : `${page.title} · ${place} %`);

  return (
    <div className="flex min-h-0 flex-1 flex-col font-mono text-sm" data-testid="manual-reader">
      <div
        ref={box}
        role="region"
        aria-label={file ? t.fileLabel(page.title) : t.label(page.title)}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onScroll={measure}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 outline-none"
      >
        <div className={`${file ? '' : 'max-w-[80ch] '}leading-5 text-[var(--github-text-primary)] break-words`}>
          {page.blocks.map((b, i) => <ManualBlock key={i} index={i} block={b} text={marksOf(i, 'text')} term={marksOf(i, 'term')} here={t.here} />)}
        </div>
      </div>
      <div className="shrink-0 border-t border-[var(--github-border-primary)] px-2 py-1">
        <p role="status" className="truncate px-2 text-xs text-[var(--github-text-secondary)]">{status}</p>
        {asking ? (
          <form onSubmit={submit} className="flex items-center gap-2 px-2 py-1">
            <span aria-hidden="true">{asking === 'order' ? ':' : '/'}</span>
            <input
              ref={field}
              value={typed}
              maxLength={80}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); leaveField(); } }}
              onBlur={() => { if (!typed) setAsking(null); }}
              aria-label={asking === 'order' ? t.orderField : t.searchField}
              placeholder={asking === 'order' ? '' : t.searchField}
              enterKeyHint={asking === 'order' ? 'go' : 'search'}
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
              // 16px: a smaller field makes the iPhone zoom in.
              className={`min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--github-text-secondary)] ${coarse ? 'h-11' : ''}`}
            />
          </form>
        ) : (
          <div role="toolbar" aria-label={file ? t.fileKeys : t.keys} className={coarse ? `flex gap-1 overflow-x-auto py-1 [scrollbar-width:none] ${reserveEnd ? 'me-14' : ''}` : 'flex flex-wrap gap-x-4 px-2 py-0.5'}>
            {buttons.map(([action, key, label]) => (
              <button
                key={action}
                type="button"
                onClick={() => { act(action); if (action !== 'search' && action !== 'close') box.current?.focus({ preventScroll: true }); }}
                aria-label={coarse && t.short[action] ? `${key} ${t.short[action]} (${label})` : undefined}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm text-xs text-[var(--github-text-primary)] hover:bg-[var(--github-border-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${coarse ? 'h-11 border border-[var(--github-border-primary)] px-2' : 'py-0.5'}`}
              >
                <span className={KEY}>{key}</span>
                {coarse ? t.short[action] ?? label : label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ManualBlock({ index, block, text, term, here }: { index: number; block: Block; text: Marked[]; term: Marked[]; here: string }) {
  switch (block.kind) {
    case 'head': return <div data-block={index} role="heading" aria-level={3} className="mt-4 mb-1 font-bold first:mt-0"><ManualText text={block.text} marks={text} coded={false} /></div>;
    case 'text': return <p data-block={index} className="mb-2 ps-3 sm:ps-6"><ManualText text={block.text} marks={text} /></p>;
    case 'code': return <p data-block={index} className="mb-1 ps-3 text-[#58a6ff] sm:ps-6"><ManualText text={block.text} marks={text} coded={false} /></p>;
    // `min-h`: an empty line keeps its height.
    case 'line': return <div data-block={index} className="min-h-5 whitespace-pre-wrap"><ManualText text={block.text} marks={text} coded={false} /></div>;
    case 'row': return (
      <div data-block={index} className="mb-2 ps-3 sm:ps-6">
        <div className="font-bold">
          <ManualText text={block.term} marks={term} coded={false} />
          {block.here && <span className="ms-2 text-[#3fb950]" role="img" aria-label={here}>✓</span>}
        </div>
        <div className="ps-4 sm:ps-8"><ManualText text={block.text} marks={text} /></div>
        {block.detail && <div className="ps-4 text-[var(--github-text-secondary)] sm:ps-8">{block.detail}</div>}
      </div>
    );
  }
}
