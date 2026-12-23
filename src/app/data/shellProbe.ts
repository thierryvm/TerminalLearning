/**
 * What an exercise asks the terminal when text is not enough: where a shortcut
 * leads, what a prompt draws. The engine registers itself here, so the lessons
 * (loaded on many pages) do not pull the whole engine in with them. A check only
 * runs after a command, hence after the engine is there.
 */
import type { PromptPiece } from './commands/promptStyle';
import type { CommandOutput, TerminalEnv, TerminalState } from './commands/types';

interface Shell {
  run: (state: TerminalState, input: string, env: TerminalEnv) => CommandOutput;
  prompt: (state: TerminalState, env: TerminalEnv) => PromptPiece[] | null;
}

let shell: Shell | undefined;

export const provideShell = (engine: Shell): void => { shell = engine; };

const engine = (): Shell => {
  if (!shell) throw new Error('shellProbe: the terminal engine is not loaded');
  return shell;
};

/** The state after a command nobody sees. */
export const after = (state: TerminalState, command: string, env: TerminalEnv): TerminalState => engine().run(state, command, env).newState;

/** The learner's own prompt in this folder; null when they have none. */
export const promptIn = (state: TerminalState, cwd: string[], env: TerminalEnv): PromptPiece[] | null => engine().prompt({ ...state, cwd }, env);
