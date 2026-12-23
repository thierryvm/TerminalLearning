import type { CommandOutput, OutputLine, TerminalState } from './types';
import type { Block, Commands } from './shellBlocks';

/** `break 2`, `continue`, `return`, `exit`: what leaves the commands being run. */
export type Jump = { kind: 'break' | 'continue'; levels: number } | { kind: 'return' | 'exit' };

/** What the engine lends to run a compound command. */
export interface BlockRunner {
  /** Runs one list of commands. */
  run: (state: TerminalState, text: string) => CommandOutput;
  /** The words of `for … in`, expanded. */
  words: (state: TerminalState, raw: string | undefined) => string[];
  assign: (state: TerminalState, name: string, value: string) => TerminalState;
  define: (state: TerminalState, name: string, body: string) => TerminalState;
  /** The jump asked by the last command, if any. */
  jump: () => Jump | null;
  setJump: (jump: Jump | null) => void;
  /** Counts one turn of a loop; past the simulator's limit, the note to show: every loop stops there. */
  turn: () => OutputLine | null;
  /** Runs commands whose failure is an answer, not an error (`set -e` lets them fail). */
  asTest: <T>(run: () => T) => T;
  append: (screen: OutputLine[], open: boolean, lines: OutputLine[]) => OutputLine[];
}

interface Progress {
  state: TerminalState;
  lines: OutputLine[];
  status: number;
  open: boolean;
  clear: boolean;
}

function runCommands(p: Progress, commands: Commands, r: BlockRunner): Progress {
  for (const text of commands) {
    const out = r.run(p.state, text);
    p = {
      state: out.newState,
      lines: out.clear ? [...out.lines] : r.append(p.lines, p.open, out.lines),
      status: out.status ?? 0,
      open: out.lines.length || out.clear ? Boolean(out.openEnded) : p.open,
      clear: p.clear || Boolean(out.clear),
    };
    if (r.jump()) break;
  }
  return p;
}

/** After a turn: whether the loop stops there. A jump meant for an outer loop is handed over. */
function leavesLoop(r: BlockRunner): boolean {
  const jump = r.jump();
  if (!jump) return false;
  if (!('levels' in jump)) return true;
  if (jump.levels > 1) {
    r.setJump({ kind: jump.kind, levels: jump.levels - 1 });
    return true;
  }
  r.setJump(null);
  return jump.kind === 'break';
}

/** Runs one compound command, body after body. Its status is that of the last command run, 0 when none ran. */
export function runBlock(state: TerminalState, block: Block, r: BlockRunner): CommandOutput {
  let p: Progress = { state, lines: [], status: 0, open: false, clear: false };
  const passes = (test: Commands): boolean => {
    p = r.asTest(() => runCommands(p, test, r));
    return p.status === 0;
  };
  const stopped = (): boolean => {
    const note = r.turn();
    // 130: what Ctrl+C leaves in `$?`.
    if (note) p = { ...p, lines: [...p.lines, note], status: 130, open: false };
    return note !== null;
  };
  if (block.kind === 'function') p.state = r.define(state, block.name, block.body);
  else if (block.kind === 'group') p = runCommands(p, block.body, r);
  else if (block.kind === 'if') {
    let chosen = block.otherwise;
    for (const branch of block.branches) {
      const yes = passes(branch.test);
      if (r.jump()) { chosen = undefined; break; }
      if (yes) { chosen = branch.body; break; }
    }
    if (!r.jump()) p.status = 0;
    if (chosen) p = runCommands(p, chosen, r);
  } else if (block.kind === 'for') {
    for (const word of r.words(state, block.words)) {
      if (stopped()) break;
      p = runCommands({ ...p, state: r.assign(p.state, block.name, word) }, block.body, r);
      if (leavesLoop(r)) break;
    }
  } else {
    let status = 0;
    for (;;) {
      const goes = passes(block.test) !== block.until;
      if (r.jump() ? leavesLoop(r) : !goes) break;
      if (stopped()) break;
      p = runCommands(p, block.body, r);
      status = p.status;
      if (leavesLoop(r)) break;
    }
    if (!r.jump()) p.status = status;
  }
  return { lines: p.lines, newState: p.state, status: p.status, clear: p.clear || undefined, openEnded: p.open || undefined };
}
