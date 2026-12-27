/**
 * `rm -i` and `Remove-Item -Confirm` ask before each file, as on a real machine
 * (audit « élève débutant », 26/12/2026: the lessons advise them, and the
 * simulator deleted or refused without asking). The engine runs a line in one
 * go, so the question is asked on screen, then the files the learner said yes to
 * are removed by the same command without the flag.
 *
 * Only files named on the line are asked about: with a folder (`-r`,
 * `-Recurse`) the engine answers alone, as before.
 */
import { stripComment } from './commands/shellSyntax';
import type { Turn } from './keygenDialog';
import { processCommand, type OutputLine, type TerminalEnv, type TerminalState } from './terminalEngine';

const LONE = /^\s*[^;&|<>`$()]*$/;
const REMOVED = /^removed '(.*)'$/;
const PLAIN = /^[\w./~\\:-]+$/;

/** The words of a line, a quoted name kept whole: its spaces are part of the name. */
const wordsOf = (line: string): string[] => line.match(/(?:'[^']*'|"[^"]*"|[^\s'"]+|['"])+/g) ?? [];

/** A file name as the replayed line takes it: `~/` stays outside the quotes, and a name is never read as an option. */
function quoted(path: string): string {
  if (path.startsWith('~/')) return `~/${quoted(path.slice(2))}`;
  const name = path.startsWith('-') ? `./${path}` : path;
  return PLAIN.test(name) ? name : `'${name.replace(/'/g, "'\\''")}'`;
}

/** The line as typed for the history, `command` for what it did and for what replays it. */
function ran(state: TerminalState, line: string, command: string, env: TerminalEnv, said: OutputLine[]): Turn {
  const result = processCommand(state, command, env);
  // A file rm could not remove, told before the questions, still fails the command.
  const failed = said.length > 0 && { status: 1 };
  const newState = { ...result.newState, commandHistory: processCommand(state, line, env).newState.commandHistory, ...(failed && { lastStatus: 1 }) };
  return { said: [], done: { ...result, ...failed, lines: [...said, ...result.lines], newState }, typed: command };
}

/** One question per file, then `finish` with the accepted ones. */
function askEach(files: string[], question: (file: string) => string, finish: (accepted: string[]) => Turn, said: OutputLine[]): Turn {
  const next = (i: number, accepted: string[], before: OutputLine[]): Turn => ({
    said: before,
    ask: {
      text: question(files[i]),
      secret: false,
      reply: (typed) => {
        const all = /^\s*[yo]/i.test(typed) ? [...accepted, files[i]] : accepted;
        return i + 1 < files.length ? next(i + 1, all, []) : finish(all);
      },
    },
  });
  return next(0, [], said);
}

/** `rm -i`, `rm -vi`, `rm --interactive`: null when rm would not ask file by file. */
function unixRemove(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  const words = wordsOf(line);
  if (words[0] !== 'rm') return null;
  const end = words.indexOf('--');
  const options = (end < 0 ? words : words.slice(0, end)).slice(1).filter((w) => w.startsWith('-'));
  const short = options.filter((w) => !w.startsWith('--')).join('');
  const asks = short.includes('i') || options.includes('--interactive') || options.includes('--interactive=always');
  if (!asks || /[rRfd]/.test(short) || options.some((w) => w === '--recursive' || w === '--force' || w === '--dir')) return null;

  // What would go: the same line, verbose and without the question.
  const args = words.slice(1).filter((w) => !options.includes(w));
  const preview = processCommand(state, ['rm', '-v', ...args].join(' '), env);
  const files = preview.lines.flatMap((l) => REMOVED.exec(l.text)?.[1] ?? []);
  if (!files.length) return null;
  const errors = preview.lines.filter((l) => l.type === 'error');
  const verbose = short.includes('v') ? '-v ' : '';
  const empty = (file: string) => processCommand(state, `wc -c ${quoted(file)}`, env).lines[0]?.text.trim().startsWith('0 ');
  return askEach(
    files,
    // BSD rm, on a Mac, asks in fewer words than GNU rm.
    (file) => (env === 'macos' ? `remove ${file}? ` : `rm: remove regular ${empty(file) ? 'empty ' : ''}file '${file}'? `),
    // Nothing accepted: a command that touches nothing stands for it in the transcript.
    (accepted) => ran(state, line, accepted.length ? `rm ${verbose}${accepted.map(quoted).join(' ')}` : 'true', env, errors),
    [],
  );
}

/** `Remove-Item file -Confirm`: the question of PowerShell, Enter meaning yes. */
function windowsRemove(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  const words = wordsOf(line);
  if (!/^(remove-item|ri|del|erase|rm|rmdir|rd)$/i.test(words[0])) return null;
  const rest = words.slice(1).filter((w) => !/^-confirm$/i.test(w));
  if (rest.length === words.length - 1) return null;

  // `-WhatIf` names each target and removes nothing: the question uses the same names.
  const preview = processCommand(state, [words[0], ...rest, '-WhatIf'].join(' '), env);
  const targets = preview.lines.flatMap((l) => /^What if: .*"Remove File" on target "(.*)"\.$/.exec(l.text)?.[1] ?? []);
  if (targets.length !== 1 || preview.lines.length !== 1) return null;
  const command = [words[0], ...rest].join(' ');
  const text = `\nConfirm\nAre you sure you want to perform this action?\nPerforming the operation "Remove File" on target "${targets[0]}".\n[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "Y"): `;
  return {
    said: [],
    ask: {
      text,
      secret: false,
      reply: (typed) => ran(state, line, /^\s*(?:[ya].*)?$/i.test(typed) ? command : '$null', env, []),
    },
  };
}

export function removeDialog(state: TerminalState, line: string, env: TerminalEnv): Turn | null {
  const typed = stripComment(line, env).trimEnd();
  if (!LONE.test(typed)) return null;
  return env === 'windows' ? windowsRemove(state, typed, env) : unixRemove(state, typed, env);
}
