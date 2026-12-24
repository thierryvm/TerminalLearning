/**
 * Is the answer still possible from where the learner stands? A directory
 * changed or a file deleted while trying can make the right command fail: the
 * terminal then says how to get back on track instead of blaming the learner.
 *
 * It plays the answer on a copy of the terminal (the engine never changes the
 * state it is given), so it holds for every lesson without a rule per exercise.
 */
import type { EnvId, Exercise } from './curriculum';
import { progressExercise } from './exerciseSteps';
import { nodeAt } from './commands/gitTree';
import { stripComment } from './commands/shellSyntax';
import { createInitialState, processCommand, type TerminalState } from './terminalEngine';

/** Null when the answer works, the `cd` to type first, or `reset` when only a fresh terminal can help. */
export type Recovery = { cd: string } | 'reset' | null;

function works(exercise: Exercise, step: number, answer: string, env: EnvId, prevState: TerminalState): boolean {
  const { lines, newState, python } = processCommand(prevState, answer, env);
  // The program is there, and only the page can run it: from here, the answer is possible.
  if (python) return true;
  return progressExercise(exercise, step, { command: stripComment(answer, env), env, state: newState, prevState, lines }).index > step;
}

/** Where the exercise starts, then, for a multi-step one, the directories it may have led to. */
function placesToTry(exercise: Exercise, env: EnvId, state: TerminalState): string[] {
  const initial = createInitialState(env);
  const start = ['~', ...(exercise.setup?.apply(initial, env) ?? initial).cwd.slice(2)].join('/');
  const home = nodeAt(state.root, ['home', 'user']);
  if (!exercise.steps || home?.type !== 'directory') return [start];
  const dirs = Object.keys(home.children).filter((name) => home.children[name].type === 'directory' && /^[\w-]+$/.test(name));
  return [...new Set([start, '~', ...dirs.map((name) => `~/${name}`)])];
}

export function recoveryFor(exercise: Exercise, step: number, answer: string, env: EnvId, state: TerminalState): Recovery {
  if (works(exercise, step, answer, env, state)) return null;
  for (const dir of placesToTry(exercise, env, state)) {
    const cd = `cd ${dir}`;
    if (works(exercise, step, answer, env, processCommand(state, cd, env).newState)) return { cd };
  }
  return 'reset';
}
