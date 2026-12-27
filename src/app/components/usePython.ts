import { useCallback, useEffect, useRef, useState } from 'react';
import { errorName } from '@/lib/failures/errorName';
import { reportFailure } from '@/lib/failures/report';
import { createPythonRunner, type PythonRunner, type PythonTrouble } from '@/lib/python/runner';
import type { PythonResult } from '@/lib/python/types';
import { processCommand, type CommandOutput, type TerminalEnv, type TerminalState } from '../data/terminalEngine';

/** A line that starts Python again and again: `for i in …; do python3 x.py; done`. */
const MAX_PROGRAMS = 30;

const tell = (trouble: PythonTrouble, detail?: string) => reportFailure('python', trouble, detail);

/** Runs a line that stopped at a Python program: the program, then the line again with what it gave. */
export function usePython(env: TerminalEnv, onDone: (line: string, result: CommandOutput) => void) {
  const [busy, setBusy] = useState<'loading' | 'running' | null>(null);
  const runner = useRef<PythonRunner | null>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);
  // The line being run: a terminal that went away must not answer.
  const current = useRef<symbol | null>(null);
  useEffect(() => () => {
    current.current = null;
    runner.current?.stop();
  }, []);

  /** `line` may carry the keys of an editor (editor/keys.ts). */
  const start = useCallback(async (line: string, state: TerminalState, first: CommandOutput) => {
    const me = Symbol(line);
    current.current = me;
    runner.current ??= createPythonRunner(tell);
    const programs: PythonResult[] = [];
    let result = first;
    while (result.python && programs.length < MAX_PROGRAMS) {
      setBusy(runner.current.loaded() ? 'running' : 'loading');
      const given = await runner.current.run(result.python);
      if (current.current !== me) return;
      programs.push(given);
      try {
        result = processCommand(state, line, env, programs);
      } catch (error) {
        tell('not_resumed', errorName(error));
        // Whatever the program left behind, the learner gets the prompt back.
        result = { newState: state, status: 1, lines: [{ text: 'Ce que ce programme a laissé n\'a pas pu être repris dans le terminal : vos fichiers n\'ont pas changé.', type: 'info' }] };
        break;
      }
      // Ctrl+C stops the whole line, not only the program.
      if ('failed' in given) break;
    }
    if (result.python) {
      result = programs.length < MAX_PROGRAMS
        ? { ...result, python: undefined }
        : { newState: state, status: 1, lines: [{ text: `Plus de ${MAX_PROGRAMS} programmes Python sur une ligne : ce terminal d'entraînement s'arrête là.`, type: 'info' }] };
    }
    if (result.editor) {
      // What the program wrote is kept; the editor would need the line to run once more.
      result = { newState: result.newState, status: 1, lines: [...result.lines, { text: 'Un programme Python, puis un éditeur sur la même ligne : ce terminal d\'entraînement ne sait pas les enchaîner. Ouvrez l\'éditeur à part.', type: 'info' }] };
    }
    current.current = null;
    setBusy(null);
    done.current(line, result);
  }, [env]);

  const stop = useCallback(() => runner.current?.stop(), []);
  return { busy, start, stop };
}
