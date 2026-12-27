import { useCallback, useEffect, useRef, useState } from 'react';
import { EDITOR_HELP, manualsWanted } from '../data/manual/index';
import { keysPage } from '../data/manual/layout';
import { loadManuals } from '../data/manual/loader';
import { manualOf, setManualLanguage } from '../data/manual/store';
import type { ManualLanguage, ManualPage } from '../data/manual/types';
import type { TerminalEnv } from '../data/terminalEngine';

/** The manuals of a line: fetched before it runs, then read one after the other before what it printed. */
export function useManual(env: TerminalEnv, language: ManualLanguage) {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<{ pages: ManualPage[]; done: () => void } | null>(null);
  const alive = useRef(true);
  /** The line that waits for its pages. Ctrl+C lets it go: it never runs. */
  const waiting = useRef(0);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  /** Runs `run` once the pages the line asks for are there; at once when there are none to fetch. `onWait`: there are. */
  const withManuals = useCallback((line: string, run: () => void, onWait: () => void) => {
    setManualLanguage(language);
    const missing = manualsWanted(line, env).filter((id) => !manualOf(id));
    if (!missing.length) { run(); return; }
    onWait();
    setLoading(true);
    const mine = ++waiting.current;
    void loadManuals(missing).then(() => {
      if (!alive.current || waiting.current !== mine) return;
      setLoading(false);
      run();
    });
  }, [env, language]);

  const cancel = useCallback(() => { waiting.current++; setLoading(false); }, []);

  /** Shows the pages, then calls `done`. */
  const read = useCallback((pages: ManualPage[] | undefined, done: () => void) => {
    if (pages?.length) setOpen({ pages, done });
    else done();
  }, []);

  const close = useCallback(() => {
    if (!open) return;
    const [, ...rest] = open.pages;
    setOpen(rest.length ? { ...open, pages: rest } : null);
    if (!rest.length) open.done();
  }, [open]);

  return { loading, page: open?.pages[0] ?? null, withManuals, cancel, read, close };
}

/**
 * An editor opened by an alias, a variable or a script: the line did not say
 * which help it needs. True once it came.
 */
export function useEditorHelp(kind: keyof typeof EDITOR_HELP | null): boolean {
  const [came, setCame] = useState<string | null>(null);
  useEffect(() => {
    if (!kind) return;
    let alive = true;
    void loadManuals([EDITOR_HELP[kind]]).then(() => { if (alive) setCame(kind); });
    return () => { alive = false; };
  }, [kind]);
  return came === kind;
}

/** The help an editor opens over its text. */
export function editorHelp(kind: keyof typeof EDITOR_HELP, language: ManualLanguage, unavailable: string): ManualPage {
  const page = manualOf(EDITOR_HELP[kind]);
  return page?.kind === 'keys' ? keysPage(page, language) : { title: kind, blocks: [{ kind: 'text', text: unavailable }] };
}
