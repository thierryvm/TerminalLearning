import { useCallback, useRef, useState } from 'react';
import { KEY_MARK, encodeKeys } from '../data/editor/keys';
import { replayLines } from '../data/editor/replayLines';
import type { Session } from '../data/editor/types';
import { processCommand, type CommandOutput, type TerminalEnv, type TerminalState } from '../data/terminalEngine';

/** An editor on screen, with the line that opened it and the keys pressed so far. */
interface Open {
  line: string;
  state: TerminalState;
  opened: Session;
  session: Session;
  /** The keys of the editors this line already went through, then those of this one. */
  keys: string[][];
}

interface Closed { line: string; result: CommandOutput; /** What the exercise records: the line with its keys. */ record: string[]; /** The line with every key, as it ran, and the state it ran in. */ played: string; state: TerminalState }

/** Runs a line that may open an editor: the editor first, then the line again with what was pressed. */
export function useEditor(env: TerminalEnv, maxLength: number, onClosed: (closed: Closed) => void) {
  const [open, setOpen] = useState<Open | null>(null);
  const press = useRef<((key: string) => void) | null>(null);

  const start = useCallback((line: string, state: TerminalState, session: Session) => {
    setOpen({ line, state, opened: session, session, keys: [[]] });
  }, []);

  const onKeys = useCallback((session: Session, pressed: string[]) => {
    if (!open) return;
    const last = open.keys.length - 1;
    // Pushed, not copied: a long session would copy all its keys at each one.
    open.keys[last].push(...pressed);
    if (!session.done) {
      setOpen({ ...open, session });
      return;
    }
    const played = [open.line, ...open.keys.map(encodeKeys)].join(KEY_MARK);
    const result = processCommand(open.state, played, env);
    if (result.editor && !result.python) {
      // `nano a && nano b`: the second one opens.
      setOpen({ ...open, opened: result.editor, session: result.editor, keys: [...open.keys, []] });
      return;
    }
    setOpen(null);
    onClosed({ line: open.line, result, record: replayLines(open.line, open.keys, open.opened, session, maxLength), played, state: open.state });
  }, [open, env, maxLength, onClosed]);

  return { editor: open?.session ?? null, start, onKeys, press };
}
