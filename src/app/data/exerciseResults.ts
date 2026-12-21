/**
 * Results of one-command exercises, read on the terminal rather than on the
 * command typed. The instruction gives a goal, so every honest way of reaching
 * it must count: `cd documents` then `cp notes.txt notes-copy.txt`, a file read
 * with `tail`, lines counted with `cat … | wc -l`.
 */
import type { ExerciseCheckContext } from './curriculum';
import { homeDirExists, homeFileContent, printed } from './exerciseSteps';

type Reached = (ctx: ExerciseCheckContext) => boolean;

const linesOf = (text: string): string[] => text.replace(/\n$/, '').split('\n').map((l) => l.trimEnd());

/** The lines the command printed, blank ones included. */
const shown = ({ lines }: ExerciseCheckContext): string[] => linesOf(printed(lines));

const same = (a: string[], b: string[]): boolean => a.join('\n').trim() === b.join('\n').trim();

/** `echo` and `Write-Output` print what was typed, not what a file holds. */
const typedItself = (command: string): boolean => /^(?:echo|printf|write-output|write-host)\b/i.test(command.trim());

export const notesCopied: Reached = ({ state }) => {
  const original = homeFileContent(state, 'documents', 'notes.txt');
  return Boolean(original) && homeFileContent(state, 'documents', 'notes-copy.txt') === original;
};

export const reportRenamed: Reached = ({ state }) =>
  Boolean(homeFileContent(state, 'documents', 'rapport-final.md')) && homeFileContent(state, 'documents', 'rapport.md') === undefined;

export const onlyNotesDeleted: Reached = ({ state }) =>
  homeDirExists(state, 'documents') &&
  homeFileContent(state, 'documents', 'notes.txt') === undefined &&
  homeFileContent(state, 'documents', 'rapport.md') !== undefined;

/** The command printed the file `~/<path>`, all of it and nothing else. */
export const showsWholeFile = (...path: string[]): Reached => (ctx) => {
  const content = homeFileContent(ctx.state, ...path);
  return Boolean(content) && !typedItself(ctx.command) && same(shown(ctx), linesOf(content!));
};

/** The command printed the first `count` lines of `~/<path>`, and no more. */
export const showsFirstLines = (count: number, ...path: string[]): Reached => (ctx) => {
  const content = homeFileContent(ctx.state, ...path);
  return Boolean(content) && !typedItself(ctx.command) && same(shown(ctx), linesOf(content!).slice(0, count));
};

export const showsImportantLines: Reached = (ctx) => {
  const wanted = linesOf(homeFileContent(ctx.state, 'documents', 'notes.txt') ?? '').filter((l) => l.includes('important'));
  // grep -n and Select-String put the file and the line number before the text.
  const got = shown(ctx).filter(Boolean);
  return (
    wanted.length > 0 &&
    /\b(?:grep|egrep|select-string|sls)\b/i.test(ctx.command) &&
    got.length === wanted.length &&
    got.every((l, i) => l.endsWith(wanted[i]))
  );
};

export const countsReportLines: Reached = (ctx) => {
  const content = homeFileContent(ctx.state, 'documents', 'rapport.md');
  if (!content || !/\brapport\.md\b/i.test(ctx.command)) return false;
  // Measure-Object -Line skips blank lines, as in PowerShell: the lesson teaches it, so its count is right too.
  if (ctx.env === 'windows' && /\|\s*measure(?:-object)?(?:\s+-line)?\s*$/i.test(ctx.command)) return true;
  if (!/\bwc\s+(?:-l|--lines)\b|\.(?:count|length)\b/i.test(ctx.command)) return false;
  return new RegExp(`\\b${linesOf(content).length}\\b`).test(printed(ctx.lines));
};

/** The startup file of the learner's own shell. */
export const showsShellConfig: Reached = (ctx) =>
  ctx.env !== 'windows' && showsWholeFile(ctx.env === 'macos' ? '.zshrc' : '.bashrc')(ctx);
