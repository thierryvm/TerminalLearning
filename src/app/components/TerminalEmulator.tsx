import { useState, useRef, useEffect, useCallback, useMemo, useId, startTransition, type CSSProperties } from 'react';
import { ENV_GLOW } from './landing/envGlow';
import type { Question, Turn } from '../data/keygenDialog';
import { shellDialog } from '../data/shellDialog';
import { TerminalState, OutputLine, type CommandOutput, processCommand, getPrompt, customPrompt, keptPrompt, getTabCompletions, createInitialState } from '../data/terminalEngine';
import { accountOf } from '../data/commands/account';
import { CTRL_C, CTRL_Z, foregroundOf, hasJobs } from '../data/commands/jobs';
import { drawKept } from '../lib/terminalLook';
import type { TerminalLook } from '../data/commands/lookShape';
import type { SelectedEnvironment } from '../context/EnvironmentContext';
import { spliceAtSelection } from './terminalKeyInsert';
import { TerminalEditor } from './TerminalEditor';
import { TerminalKeyBar } from './TerminalKeyBar';
import { useEditor } from './useEditor';
import { usePython } from './usePython';
import { editorHelp, useEditorHelp, useManual } from './useManual';
import { ManualReader } from './manual/ManualReader';
import { press } from '../data/editor';
import { splitKeys } from '../data/editor/keys';
import { segmentOutput, tableLabel } from './terminalLayout';
import { TerminalColumns } from './TerminalColumns';
import { PromptText, type Prompt } from './PromptText';
import { TerminalLineText } from './TerminalLineText';
import type { OutputPart } from '../data/commands/types';
import { APP_COPY } from '@/app/i18n/app';
import { useLocale } from '@/app/i18n/locale';

// ─── Security helpers ─────────────────────────────────────────────────────────

const MAX_INPUT_LENGTH = 500;
// Cap output history to prevent O(n) layout thrashing on long sessions.
// 300 lines ≈ ~30 commands with multi-line output — well above practical usage.
const MAX_LINES = 300;
// Enter alone moves the background tasks on, and the server replays it: a key held
// down must not fill the transcript.
const MAX_EMPTY_ENTERS = 20;

/** Append new lines and enforce the MAX_LINES cap in one place. */
function appendLines(prev: TerminalLine[], ...next: TerminalLine[]): TerminalLine[] {
  return [...prev, ...next].slice(-MAX_LINES);
}

/**
 * Sanitise raw terminal input.
 * - Trims whitespace
 * - Enforces max length (500 chars) to prevent memory issues
 * - Strips ASCII control characters (except common ones like newline handled by form submit)
 * This terminal is simulated — no real execution occurs.
 */
function sanitiseInput(raw: string): string {
  return raw
    .slice(0, MAX_INPUT_LENGTH)
    // Strip ASCII control chars (0x00–0x1F) except tab (0x09) which is used for completion
    .replace(/[\x00-\x08\x0A-\x1F\x7F]/g, '');
}

// ─── Prompt helpers ───────────────────────────────────────────────────────────

/** Environment-specific prompt styles */
const ENV_PROMPT_COLOR: Record<SelectedEnvironment, string> = {
  linux: 'text-[#3fb950]',   // green — classic bash
  macos: 'text-[#a78bfa]',   // violet — zsh
  windows: 'text-[#56b6c2]', // cyan — PowerShell blue
};

const ENV_TITLE_LABEL: Record<SelectedEnvironment, string> = {
  linux: 'bash',
  macos: 'zsh',
  windows: 'PowerShell',
};

/** MOTD shown when no welcomeMessage prop is provided */
const ENV_MOTD: Record<SelectedEnvironment, string[]> = {
  linux: [
    'Ubuntu 22.04.4 LTS — GNU/Linux x86_64',
    "Type 'help' for available commands.",
    '',
  ],
  macos: [
    'Last login: ' + new Date().toDateString() + ' on ttys000',
    "Type 'help' for available commands.",
    '',
  ],
  windows: [
    'Windows PowerShell 7.4.1',
    'Copyright (C) Microsoft Corporation. All rights reserved.',
    "Type 'help' for available commands.",
    '',
  ],
};

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TerminalLine {
  /** Its key on screen: given again when a saved screen comes back. */
  id: number;
  /** `removed`: standard output shown in red, as git shows deleted lines and unstaged changes. */
  type: 'prompt' | 'output' | 'error' | 'success' | 'info' | 'removed';
  text: string;
  prompt?: Prompt;
  /** Coloured pieces of `text` (folders in `ls`), as the engine printed them. */
  parts?: OutputPart[];
}

/** What a command printed, and the state it ran in: an exercise step reads both. */
export interface CommandDetail {
  lines: OutputLine[];
  prevState: TerminalState;
}

interface TerminalEmulatorProps {
  /** Called after each command. The lines it returns (exercise feedback) print after the command's output. */
  onCommand?: (command: string, state: TerminalState, detail: CommandDetail) => OutputLine[] | void;
  /**
   * Called with every command before it runs, `clear` included (onCommand skips those).
   * Enter alone counts while a background task is alive: it can end one.
   */
  onTyped?: (command: string) => void;
  welcomeMessage?: string[];
  /** The screen the learner left, instead of the welcome message. Read once, on mount, like its state in `initialState`. */
  leftLines?: TerminalLine[] | null;
  /** The line that was being typed. Read once, on mount. */
  leftDraft?: string;
  /** Called with what the terminal shows and holds, each time it changes. */
  onScreen?: (screen: { state: TerminalState; lines: TerminalLine[]; draft: string }) => void;
  className?: string;
  /** Active environment — controls prompt style and display. Defaults to 'linux'. */
  environment?: SelectedEnvironment;
  /** Builds the state the terminal starts from (lesson setup). Read once, on mount. */
  initialState?: () => TerminalState;
  /**
   * Puts a line printed by the simulator in the reader's language. Display only:
   * `onCommand` still receives what the engine printed, which is what exercises check.
   */
  localize?: (text: string, typed: string) => string;
  /** The look the learner kept. Drawn over the lesson, never written in its state; a prompt set in the lesson wins. */
  look?: TerminalLook | null;
  /** Leave room at the end of the mobile key bar for the AI tutor button. */
  reserveKeyBarEnd?: boolean;
}

/**
 * Output keeps its spacing: `git branch` indents non-current branches, `git
 * status` uses tabs, `ps` aligns columns. HTML collapses all of that by
 * default. Long unbroken tokens (URLs, paths) still wrap instead of overflowing.
 */
const OUTPUT_TEXT = 'whitespace-pre-wrap break-words [word-break:break-word]';

const LINE_COLOR: Record<TerminalLine['type'], string> = {
  prompt: 'text-[var(--github-text-primary)]',
  output: 'text-[var(--github-text-primary)]',
  error: 'text-[var(--github-red)]',
  success: 'text-[#3fb950]',
  info: 'text-[#58a6ff]',
  removed: 'text-[var(--github-red)]',
};

let lineCounter = 0;
const nextId = () => ++lineCounter;

/**
 * Reactive coarse-pointer detection (THI-307). True on touch devices (phones,
 * tablets) where the mobile key bar is useful; false on desktop so it never
 * pollutes the pointer/keyboard experience. Starts `false` and flips after
 * mount — the SPA has no SSR so there is no hydration mismatch to worry about.
 */
function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setCoarse(mq.matches);
    update();
    // Older iOS Safari / WebKit only expose the deprecated addListener — calling
    // the missing addEventListener would throw, so feature-detect first.
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(update);
      return () => mq.removeListener(update);
    }
    return;
  }, []);
  return coarse;
}

export function TerminalEmulator({ onCommand, onTyped, welcomeMessage, leftLines, leftDraft = '', onScreen, className = '', environment = 'linux', initialState, localize, look, reserveKeyBarEnd = false }: TerminalEmulatorProps) {
  const [termState, setTermState] = useState<TerminalState>(initialState ?? (() => createInitialState(environment)));
  const [lines, setLines] = useState<TerminalLine[]>(() => {
    if (leftLines) return leftLines.map((line) => ({ ...line, id: nextId() }));
    const welcome = welcomeMessage ?? ENV_MOTD[environment];
    return welcome.map((text) => ({ id: nextId(), type: 'info' as const, text }));
  });
  const [input, setInput] = useState(leftDraft);
  const [historyIndex, setHistoryIndex] = useState(-1);
  // A command waiting on its questions (`ssh-keygen`, `sudo apt install`): the next lines typed are answers.
  const [dialog, setDialog] = useState<{ line: string; ask: Question } | null>(null);
  // The answer to a question can be a password: it is never part of the screen.
  const draft = dialog ? '' : input;
  // `sleep 600` holds the terminal: no prompt until Ctrl+C or Ctrl+Z.
  const held = foregroundOf(termState) !== undefined;
  const emptyEnters = useRef(0);
  useEffect(() => {
    onScreen?.({ state: termState, lines, draft });
  }, [onScreen, termState, lines, draft]);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const isCoarse = useCoarsePointer();
  const locale = useLocale();
  const termCopy = APP_COPY[locale].terminal;
  const inputLabel = termCopy.input;
  // WCAG 2.1.2: Tab completes commands, so it must not lock a keyboard user in.
  // An empty line, or Escape first, lets the next Tab leave the terminal.
  const tabReleasedRef = useRef(false);
  const hintId = useId();
  // The hint appears once the learner uses the keyboard on the terminal (Tab or
  // Escape): always on, it took a line from the output for mouse users too.
  const [keyboardHint, setKeyboardHint] = useState(false);

  // Instant scroll — smooth triggers a separate animation that delays the next
  // paint and inflates INP on mid-range mobile devices (measured: +200–400 ms).
  useEffect(() => {
    const el = outputRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, keyboardHint]);

  // On a phone the terminal waits behind the theory, where nothing can scroll:
  // it opens on its last line, not on the first one of a long session.
  useEffect(() => {
    const el = outputRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let hidden = el.clientHeight === 0;
    const seen = new ResizeObserver(() => {
      if (hidden && el.clientHeight > 0) el.scrollTop = el.scrollHeight;
      hidden = el.clientHeight === 0;
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const focusInput = () => inputRef.current?.focus();

  // THI-152 brick 7/9: replace the previous `autoFocus` HTML attribute
  // with a controlled mount-time focus that:
  //   - skips touch devices (pattern matches MessageInput.tsx — opening
  //     the on-screen keyboard auto on lesson load is intrusive when the
  //     learner is still reading the briefing; they tap the terminal
  //     explicitly when ready, the wrapper onClick already delegates
  //     to focusInput),
  //   - skips when a modal/drawer is already open on mount (focus trap
  //     conflict — LoginModal / AiTutorPanel both render role="dialog"
  //     aria-modal="true" while open).
  // The HTML `autoFocus` attribute on <input> below is removed so this
  // is the single source of truth for initial focus.
  useEffect(() => {
    const isTouch =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (isTouch) return;
    const openDialog = document.querySelector('[role="dialog"][aria-modal="true"]');
    if (openDialog) return;
    inputRef.current?.focus();
  }, []);

  // A signed-in learner's name is on `account`, never on `user`: the stored state
  // stays the one the exercises and the server read (data/commands/account.ts).
  const activeState = termState;
  // Read once per new line, like a shell: a clock in the prompt does not tick while typing.
  const prompt = useMemo<Prompt>(
    () => customPrompt(activeState, environment) ?? (look && drawKept(environment, () => keptPrompt(activeState, environment, look))) ?? getPrompt(activeState, environment),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `lines`: Enter on an empty line draws a new prompt
    [activeState, environment, look, lines],
  );

  // Shows what a line printed, lets the exercise judge it and keeps the state it left.
  const print = useCallback(
    (printed: OutputLine[], typed: string): TerminalLine[] => printed.map((l) => ({
      id: nextId(),
      type: l.type === 'error' || l.type === 'success' || l.type === 'removed' ? l.type : 'output' as const,
      text: localize ? localize(l.text, typed) : l.text,
      parts: l.parts,
    })),
    [localize]
  );
  const commit = useCallback(
    (trimmed: string, result: CommandOutput, echo: TerminalLine[]) => {
      const printed = print(result.lines.filter((l) => !l.paged), trimmed);

      if (result.clear) {
        // A script can clear the screen and then print: keep what came after.
        setLines(printed);
        setTermState(result.newState);
        return;
      }

      // Exercise feedback keeps its own colours: blue guidance, green success.
      const feedback = onCommand?.(trimmed, result.newState, { lines: result.lines, prevState: activeState }) ?? [];
      const newLines: TerminalLine[] = [...echo, ...printed, ...feedback.map((l: OutputLine) => ({ id: nextId(), type: l.type, text: l.text }))];

      startTransition(() => {
        setLines((prev) => appendLines(prev, ...newLines));
      });
      setTermState(result.newState);
    },
    [activeState, onCommand, print]
  );

  const { loading: manualLoading, page: manual, withManuals, cancel: cancelManual, read, close: closeManual } = useManual(environment, locale);

  // `man ls`: the page first, full size; the command is over once it is closed.
  const finish = useCallback((line: string, result: CommandOutput, echo: TerminalLine[], typed: string[]) => {
    // A file read in `less` says what it would say on the screen; a manual is already in the right language.
    const pages = result.manuals?.map((page) => (page.file && localize ? { ...page, blocks: page.blocks.map((b) => ({ ...b, text: localize(b.text, line) })) } : page));
    read(pages, () => {
      for (const one of typed) onTyped?.(one);
      commit(line, result, echo);
    });
  }, [read, commit, onTyped, localize]);

  // python3: judged once the program is over. The line may carry the keys of an editor.
  const { busy: pythonBusy, start: startPython, stop: stopPython } = usePython(environment, useCallback((line, result) => {
    const { command } = splitKeys(line);
    finish(command.trim(), result, [], [command]);
  }, [finish]));

  // nano, vim, Edit: once closed, the line is recorded and judged like any other.
  const { editor, start: startEditor, onKeys: onEditorKeys, press: pressInEditor } = useEditor(environment, MAX_INPUT_LENGTH, useCallback(({ line, result, record, played, state }) => {
    if (result.python) {
      void startPython(played, state, result);
      return;
    }
    finish(line.trim(), result, [], record);
  }, [finish, startPython]));

  /** Keys sent to an editor whose help covers it: the page moves by itself, only the ways out reach the editor. */
  const leaveHelp = (keys: string[]) => {
    if (editor) onEditorKeys(keys.reduce(press, editor), keys);
  };

  const said = useCallback(
    (turn: Turn, command: string): TerminalLine[] =>
      turn.said.map((l) => ({ id: nextId(), type: l.type === 'error' ? l.type : 'output' as const, text: localize ? localize(l.text, command) : l.text })),
    [localize]
  );

  // Ctrl+C or Ctrl+Z while a command holds the terminal, or a line typed for nothing:
  // the engine answers, the exercise and the server see it like any other line.
  const sendHeld = useCallback((typed: string, echo: TerminalLine[] = []) => {
    setInput('');
    setHistoryIndex(-1);
    finish(typed, processCommand(activeState, typed, environment), echo, [typed]);
  }, [activeState, environment, finish]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (pythonBusy || manualLoading) return;
      if (dialog) {
        // An answer, empty included. A hidden one is never written on screen.
        const answer = sanitiseInput(input);
        const turn = dialog.ask.reply(answer);
        const echo: TerminalLine[] = [
          { id: nextId(), type: 'output', text: dialog.ask.text + (dialog.ask.secret ? '' : answer) },
          ...said(turn, dialog.line),
        ];
        if (turn.done) {
          setDialog(null);
          setInput('');
          setHistoryIndex(-1);
          finish(dialog.line, turn.done, echo, [turn.typed ?? dialog.line]);
          return;
        }
        setLines((prev) => appendLines(prev, ...echo));
        setDialog({ line: dialog.line, ask: turn.ask });
        setInput('');
        return;
      }

      // Sanitise before any processing — terminal is simulated, defence in depth
      const trimmed = sanitiseInput(input.trim());

      if (held && trimmed) {
        emptyEnters.current = 0;
        // The two characters `^C` typed one by one are not the key: any other line stands for them.
        sendHeld(trimmed === CTRL_C || trimmed === CTRL_Z ? '^' : trimmed, [{ id: nextId(), type: 'output', text: trimmed }]);
        return;
      }

      if (!trimmed) {
        const empty: TerminalLine = held ? { id: nextId(), type: 'output', text: '' } : { id: nextId(), type: 'prompt', text: '', prompt };
        if (!hasJobs(activeState) || emptyEnters.current >= MAX_EMPTY_ENTERS) {
          setLines((prev) => appendLines(prev, empty));
          return;
        }
        emptyEnters.current += 1;
        const result = processCommand(activeState, '', environment);
        onTyped?.('');
        setLines((prev) => appendLines(result.clear ? [] : [...prev, empty], ...print(result.lines, '')));
        setTermState(result.newState);
        return;
      }
      emptyEnters.current = 0;

      // A leading space keeps the line out of the shell history (HISTCONTROL=ignorespace):
      // the engine and the transcript replayed by the server both get it.
      const typed = /^\s/.test(input) ? ` ${trimmed}` : trimmed;
      let echo: TerminalLine[] = [{ id: nextId(), type: 'prompt', text: trimmed, prompt }];
      const turn = shellDialog(activeState, typed, environment);
      if (turn?.ask) {
        setLines((prev) => appendLines(prev, ...echo, ...said(turn, typed)));
        setDialog({ line: typed, ask: turn.ask });
        setInput('');
        setHistoryIndex(-1);
        return;
      }
      // Emptied now, not once the line is over: what is typed while a manual loads stays.
      setInput('');
      setHistoryIndex(-1);
      withManuals(typed, () => {
      const result = processCommand(activeState, typed, environment);
      if (result.python) {
        setLines((prev) => appendLines(prev, ...echo));
        void startPython(typed, activeState, result);
        return;
      }
      if (result.editor) {
        setLines((prev) => appendLines(prev, ...echo));
        startEditor(typed, activeState, result.editor);
        return;
      }
      finish(trimmed, result, echo, [typed]);
      }, () => {
        // The line goes up on Enter, as in a real terminal, even when its page is slow.
        const now = echo;
        echo = [];
        setLines((prev) => appendLines(prev, ...now));
      });
    },
    [input, dialog, activeState, prompt, finish, said, environment, startEditor, startPython, pythonBusy, manualLoading, withManuals, held, sendHeld, onTyped, print]
  );

  // Recall the previous command (history ↑). Shared by the keyboard handler
  // and the mobile key bar.
  const historyPrev = useCallback(() => {
    const history = activeState.commandHistory;
    if (dialog || held || history.length === 0) return;
    const newIndex = Math.min(historyIndex + 1, history.length - 1);
    setHistoryIndex(newIndex);
    setInput(history[history.length - 1 - newIndex] ?? '');
  }, [activeState, historyIndex, dialog, held]);

  // Recall the next command (history ↓), back to an empty line at the bottom.
  const historyNext = useCallback(() => {
    if (dialog || held) return;
    const history = activeState.commandHistory;
    const newIndex = Math.max(historyIndex - 1, -1);
    setHistoryIndex(newIndex);
    setInput(newIndex === -1 ? '' : history[history.length - 1 - newIndex] ?? '');
  }, [activeState, historyIndex, dialog, held]);

  // Tab autocompletion. Shared by the keyboard handler and the mobile key bar.
  const triggerTabCompletion = useCallback(() => {
    if (dialog || held) return;
    const completions = getTabCompletions(input, activeState, environment);
    if (completions.length === 1) {
      setInput(completions[0]);
    } else if (completions.length > 1) {
      setLines((prev) => appendLines(
        prev,
        { id: nextId(), type: 'prompt', text: input, prompt },
        { id: nextId(), type: 'output', text: completions.join('  ') },
      ));
    }
  }, [input, activeState, prompt, environment, dialog, held]);

  // Insert text at the caret (mobile key bar). Replaces any selection, then
  // restores focus + caret after React commits the controlled value so the
  // native keyboard stays open and the learner keeps typing in place.
  const insertAtCursor = useCallback((text: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? input.length;
    const end = el?.selectionEnd ?? input.length;
    const spliced = spliceAtSelection(input, start, end, text);
    const sanitized = sanitiseInput(spliced);
    setInput(sanitized);
    // Place the caret after the *sanitised* inserted token. The chars before
    // the insertion point are already clean (input is always sanitised), so the
    // caret = clamped start + sanitised-token length, clamped to the final
    // length (covers the 500-char truncation). Deriving from sanitiseInput(text)
    // keeps the caret correct even if a control char were ever inserted.
    const safeStart = Math.max(0, Math.min(start, input.length));
    const pos = Math.min(safeStart + sanitiseInput(text).length, sanitized.length);
    requestAnimationFrame(() => {
      const node = inputRef.current;
      if (!node) return;
      node.focus();
      node.setSelectionRange(pos, pos);
    });
  }, [input]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!['Escape', 'Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) tabReleasedRef.current = false;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      historyPrev();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      historyNext();
    } else if (e.key === 'Escape') {
      tabReleasedRef.current = true;
      setKeyboardHint(true);
      return;
    } else if (e.key === 'Tab') {
      setKeyboardHint(true);
      const leave = tabReleasedRef.current || e.shiftKey || input.trim() === '' || dialog !== null || held;
      tabReleasedRef.current = false;
      if (leave) return; // the browser moves the focus on
      e.preventDefault();
      triggerTabCompletion();
      return;
    } else if (e.key.toLowerCase() === 'c' && e.ctrlKey && !e.shiftKey) {
      if (manualLoading) cancelManual();
      e.preventDefault();
      if (pythonBusy) {
        stopPython();
        return;
      }
      if (held) {
        sendHeld(CTRL_C);
        return;
      }
      // Ctrl+C during a question gives the command up: nothing was written.
      setLines((prev) => appendLines(
        prev,
        dialog
          ? { id: nextId(), type: 'output', text: `${dialog.ask.text}^C` }
          : { id: nextId(), type: 'prompt', text: input + '^C', prompt },
      ));
      setDialog(null);
      setInput('');
      setHistoryIndex(-1);
    } else if (held && environment !== 'windows' && e.key.toLowerCase() === 'z' && e.ctrlKey) {
      // Only while a command holds the terminal: at the prompt, Ctrl+Z undoes the typing.
      e.preventDefault();
      sendHeld(CTRL_Z);
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
      setHistoryIndex(-1);
    } else if ((e.key === 'a' || e.key === 'e') && e.ctrlKey && !e.altKey && environment !== 'windows') {
      // bash and zsh: start and end of the line. The browser would select it all.
      e.preventDefault();
      const caret = e.key === 'a' ? 0 : e.currentTarget.value.length;
      e.currentTarget.setSelectionRange(caret, caret);
    }
  }, [historyPrev, historyNext, triggerTabCompletion, input, prompt, dialog, pythonBusy, stopPython, manualLoading, cancelManual, environment, held, sendHeld]);

  // The editor took the focus with it: the command line gets it back.
  const editorOpen = editor !== null || manual !== null;
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !editorOpen) {
      inputRef.current?.focus();
      if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
    wasOpen.current = editorOpen;
  }, [editorOpen]);

  const promptColor = ENV_PROMPT_COLOR[environment];
  const segments = useMemo(() => segmentOutput(lines), [lines]);
  const helpKind = editor && editor.help !== null && editor.kind !== 'edit' ? editor.kind : null;
  const helpCame = useEditorHelp(editor && editor.kind !== 'edit' ? editor.kind : null);
  // The same page as long as the help stays open: it keeps its place.
  const help = useMemo(() => (helpKind ? editorHelp(helpKind, locale, helpCame ? termCopy.manual.unavailable : termCopy.manual.loading) : null), [helpKind, locale, termCopy, helpCame]);

  return (
    <div
      // tl-app-terminal: the edge takes the colour of the chosen system (theme.css).
      className={`tl-app-terminal flex flex-col bg-[var(--github-bg)] rounded-xl overflow-hidden border ${className}`}
      style={{ '--env-glow': ENV_GLOW[environment] } as CSSProperties}
      onClick={editorOpen ? undefined : focusInput}
    >
      {/* Title bar */}
      <div className="flex items-center gap-2 px-4 py-3 bg-[var(--github-border-secondary)] border-b border-[var(--github-border-primary)] shrink-0">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
          <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
          <div className="w-3 h-3 rounded-full bg-[#28ca42]" />
        </div>
        <span className={`ml-2 text-xs font-mono ${ENV_PROMPT_COLOR[environment]}`}>
          {ENV_TITLE_LABEL[environment]}
        </span>
        <span className="text-[var(--github-text-secondary)] text-xs font-mono truncate min-w-0">
          — {accountOf(activeState)}@{activeState.hostname}
        </span>
      </div>

      {manual && <ManualReader key={manual.title} page={manual} kind={manual.file?.reader ?? 'less'} wanted={manual.file?.word} coarse={isCoarse} reserveEnd={reserveKeyBarEnd} onClose={closeManual} />}
      {help && editor && (
        <ManualReader
          key={editor.help}
          page={help}
          kind={editor.kind === 'vim' ? 'vim' : 'nano'}
          wanted={editor.help ?? ''}
          coarse={isCoarse}
          reserveEnd={reserveKeyBarEnd}
          onClose={() => leaveHelp(editor.kind === 'vim' ? [':', 'q', 'CR'] : ['^X'])}
          onOrder={(order) => leaveHelp([':', ...order, 'CR'])}
        />
      )}
      {editor && !help && <TerminalEditor session={editor} onKeys={onEditorKeys} localize={localize} coarse={isCoarse} pressRef={pressInEditor} />}

      {/* Output area. role="log" + polite live region: a screen reader
          announces each new output line without moving the focus. */}
      <div
        ref={outputRef}
        role="log"
        aria-live="polite"
        aria-label={termCopy.output}
        // Kept while an editor covers it: what was on screen comes back, as in a real terminal.
        // relative: it holds the hidden hint of the input line, which would otherwise stretch the page as the output grows.
        className={`relative flex-1 overflow-y-auto p-4 space-y-0.5 font-mono text-sm min-h-0 ${editorOpen ? 'hidden' : ''}`}>
        {segments.map((segment) =>
          segment.kind === 'columns' ? (
            // Columns stay aligned: no wrapping, the block scrolls sideways when narrow.
            <TerminalColumns key={`columns-${segment.id}`} label={tableLabel(segment.lines[0].text)}>
              {segment.lines.map((line) => (
                <div key={line.id} className={`leading-5 min-h-5 whitespace-pre ${LINE_COLOR[line.type]}`}><TerminalLineText text={line.text} parts={line.parts} environment={environment} /></div>
              ))}
            </TerminalColumns>
          ) : segment.line.type === 'prompt' ? (
            <div key={segment.line.id} className="leading-5">
              <div className="flex items-start flex-wrap">
                <PromptText prompt={segment.line.prompt ?? ''} systemColor={promptColor} />
                <span className="text-[var(--github-text-primary)] break-all">{segment.line.text}</span>
              </div>
            </div>
          ) : (
            // min-h keeps a blank line visible: an empty div would collapse to nothing.
            <div key={segment.line.id} className={`leading-5 min-h-5 ${OUTPUT_TEXT} ${LINE_COLOR[segment.line.type]}`}><TerminalLineText text={segment.line.text} parts={segment.line.parts} environment={environment} /></div>
          ),
        )}

        {/* Input line */}
        {/* `relative`: the hint inside is absolute while hidden, and would stretch the page after a long output. */}
        <form onSubmit={handleSubmit} className="relative flex flex-wrap items-end mt-1">
          {pythonBusy || manualLoading ? (
            <span role="status" className="basis-full font-mono text-sm text-[#58a6ff]">{pythonBusy ? termCopy.python[pythonBusy] : termCopy.manual.loading}</span>
          ) : dialog ? (
            <span className="font-mono text-base md:pointer-fine:text-sm whitespace-pre-wrap break-all mr-1">{dialog.ask.text}</span>
          ) : held ? null : (
            <PromptText prompt={prompt} systemColor={promptColor} className="font-mono text-base md:pointer-fine:text-sm" />
          )}
          <input
            ref={inputRef}
            type={dialog?.ask.secret ? 'password' : 'text'}
            value={input}
            onChange={(e) => setInput(sanitiseInput(e.target.value))}
            maxLength={MAX_INPUT_LENGTH}
            onKeyDown={handleKeyDown}
            className={`flex-1 bg-transparent text-[var(--github-text-primary)] font-mono text-base md:pointer-fine:text-sm outline-none min-w-[12ch] placeholder:text-[var(--github-text-secondary)] ${environment === 'windows' ? 'caret-[#56b6c2]' : environment === 'macos' ? 'caret-[#58a6ff]' : 'caret-[#3fb950]'}`}
            aria-label={inputLabel}
            placeholder={termState.commandHistory.length === 0 && !dialog ? termCopy.firstCommand : undefined}
            aria-describedby={`${hintId}-leave`}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          {/* Read by screen readers from the start; shown once the keyboard is used. */}
          <span
            id={`${hintId}-leave`}
            className={keyboardHint ? 'basis-full mt-2 text-xs font-sans text-[var(--github-text-secondary)]' : 'sr-only'}
          >
            {termCopy.leaveHint}
          </span>
        </form>
      </div>

      {/* Mobile special-character bar — touch viewports only (THI-307).
          Sits outside the scroll area so it stays pinned above the keyboard. */}
      {isCoarse && !manual && !help && (
        <TerminalKeyBar
          onInsert={editor ? (text) => { for (const key of text) pressInEditor.current?.(key); } : insertAtCursor}
          onEditorKey={editor ? (key) => pressInEditor.current?.(key) : undefined}
          onTab={triggerTabCompletion}
          onHistoryPrev={historyPrev}
          onHistoryNext={historyNext}
          onControl={held ? (key) => sendHeld(key === 'C' ? CTRL_C : CTRL_Z) : undefined}
          reserveEnd={reserveKeyBarEnd}
          environment={environment}
        />
      )}
    </div>
  );
}
