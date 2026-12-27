/**
 * Results of one-command exercises, read on the terminal rather than on the
 * command typed. The instruction gives a goal, so every honest way of reaching
 * it must count: `cd Documents` then `cp notes.txt notes-copy.txt`, a file read
 * with `tail`, lines counted with `cat … | wc -l`.
 */
import type { ExerciseCheckContext } from './curriculum';
import type { FSNode } from './commands/types';
import { exerciseAccepts, validateScp } from './validators';
import { nodeAt } from './commands/gitTree';
import { homeDirExists, homeFileContent, printed, printedError } from './exerciseSteps';

type Reached = (ctx: ExerciseCheckContext) => boolean;

const linesOf = (text: string): string[] => text.replace(/\n$/, '').split('\n').map((l) => l.trimEnd());

/** The lines the command printed, blank ones included. */
const shown = ({ lines }: ExerciseCheckContext): string[] => linesOf(printed(lines));

const same = (a: string[], b: string[]): boolean => a.join('\n').trim() === b.join('\n').trim();

/** `echo` and `Write-Output` print what was typed, not what a file holds. */
const typedItself = (command: string): boolean => /^(?:echo|printf|write-output|write-host)\b/i.test(command.trim());

export const notesCopied: Reached = ({ state }) => {
  const original = homeFileContent(state, 'Documents', 'notes.txt');
  return Boolean(original) && homeFileContent(state, 'Documents', 'notes-copy.txt') === original;
};

export const reportRenamed: Reached = ({ state }) =>
  Boolean(homeFileContent(state, 'Documents', 'rapport-final.md')) && homeFileContent(state, 'Documents', 'rapport.md') === undefined;

const files = (node: FSNode | null | undefined): number =>
  node?.type === 'directory' ? Object.values(node.children).reduce((sum, child) => sum + files(child), 0) : 1;

/** One file fewer than before the command: a file moved elsewhere, or two deleted at once, is not the same. */
export const onlyNotesDeleted: Reached = ({ state, prevState }) =>
  homeDirExists(state, 'Documents') &&
  homeFileContent(state, 'Documents', 'notes.txt') === undefined &&
  homeFileContent(prevState, 'Documents', 'notes.txt') !== undefined &&
  files(state.root) === files(prevState.root) - 1;

/** `cat -n` puts a number and a tab before each line. */
const unnumbered = (ctx: ExerciseCheckContext): string[] =>
  /^cat\s+-n\b/.test(ctx.command.trim()) ? shown(ctx).map((l) => l.replace(/^\s*\d+\s/, '').trimEnd()) : [];

/** The command printed the file `~/<path>`, all of it and nothing else. */
export const showsWholeFile = (...path: string[]): Reached => (ctx) => {
  const content = homeFileContent(ctx.state, ...path);
  return Boolean(content) && !typedItself(ctx.command) && (same(shown(ctx), linesOf(content!)) || same(unnumbered(ctx), linesOf(content!)));
};

/** The command printed the first `count` lines of `~/<path>`, and no more. */
export const showsFirstLines = (count: number, ...path: string[]): Reached => (ctx) => {
  const content = homeFileContent(ctx.state, ...path);
  return Boolean(content) && !typedItself(ctx.command) && same(shown(ctx), linesOf(content!).slice(0, count));
};

export const showsImportantLines: Reached = (ctx) => {
  const wanted = linesOf(homeFileContent(ctx.state, 'Documents', 'notes.txt') ?? '').filter((l) => l.includes('important'));
  // grep -n and Select-String put the file and the line number before the text.
  const got = shown(ctx).filter(Boolean);
  return (
    wanted.length > 0 &&
    /\b(?:grep|egrep|select-string|sls)\b/i.test(ctx.command) &&
    // The word asked for, or a part of it: `grep notes` happens to print the same line.
    /import/i.test(ctx.command) &&
    got.length === wanted.length &&
    got.every((l, i) => l.endsWith(wanted[i]))
  );
};

export const countsReportLines: Reached = (ctx) => {
  const content = homeFileContent(ctx.state, 'Documents', 'rapport.md');
  if (!content || typedItself(ctx.command) || !/\brapport\.md\b/i.test(ctx.command)) return false;
  if (!/\bwc\s+(?:-l|--lines)\b|\.(?:count|length|lines)\b|\|\s*measure(?:-object)?\b/i.test(ctx.command)) return false;
  const all = linesOf(content);
  return new RegExp(`\\b${all.length}\\b`).test(printed(ctx.lines));
};

/** PowerShell's `Measure-Object -Line` skips blank lines: its count is not the number of lines of the file. */
export const skipsBlankLines = ({ command, env, lines }: ExerciseCheckContext): string | undefined =>
  env === 'windows' && /\|\s*measure(?:-object)?\b[^|]*-l(?:i(?:n(?:e)?)?)?\b/i.test(command) && /\brapport\.md\b/i.test(command) && !printedError(lines)
    ? '`Measure-Object -Line` saute les lignes vides : ce nombre en oublie. Comptez toutes les lignes avec la propriété `.Count`.'
    : undefined;

/** The number of visible items of the current directory, counted at the end of a pipe or with PowerShell's `.Count`. */
export const countsCurrentDirectory: Reached = (ctx) => {
  const here = nodeAt(ctx.state.root, ctx.state.cwd);
  // The current directory only: no other folder, no filter between the list and the count.
  if (here?.type !== 'directory' || !/^\(?\s*(?:ls|get-childitem|gci|dir)(?:\s+-[a-z-]+|\s+\.\/?)*\s*(?:\)|\|)[^|]*$/i.test(ctx.command.trim())) return false;
  // PowerShell shows the names that start with a dot, `ls` does not.
  const count = Object.keys(here.children).filter((name) => ctx.env === 'windows' || /\s(?:-A|--almost-all)\b/.test(ctx.command) || !name.startsWith('.')).length;
  const counted = ctx.env === 'windows' ? /\|\s*measure(?:-object)?\b|\)\.(?:count|length)$/i : /\|\s*wc\s+(?:-l|--lines)$/;
  return counted.test(ctx.command.trim()) && new RegExp(`(?:^|\\s)${count}(?:\\s|$)`).test(printed(ctx.lines).trim());
};

/** The path a learner typed (`~/x`, `$HOME\\x`, `../x`, quotes), as an absolute path without its first `/`. */
const typedPath = (cwd: string[], typed: string): string => {
  const path = typed.replace(/^(["'])(.*)\1$/, '$2').replace(/\\/g, '/').replace(/^(?:~|\$home)(?=\/|$)/i, '/home/user').replace(/^(?:c:)?\/users(?=\/)/i, '/home');
  const out = path.startsWith('/') ? [] : [...cwd];
  for (const part of path.split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return out.join('/');
};

/** Windows: the ACL of `~/<path>` was displayed, whatever way the path is written. */
export const readsRights = (path: string, tool = 'get-acl|icacls'): Reached => ({ command, env, state, lines }) => {
  if (env !== 'windows' || printedError(lines)) return false;
  const typed = new RegExp(`^(?:${tool})\\s+(?:-(?:literal)?path\\s+)?("[^"]+"|'[^']+'|[^\\s|"']+)\\s*(?:\\|.*)?$`, 'i').exec(command.trim())?.[1];
  return typed !== undefined && typedPath(state.cwd, typed).toLowerCase() === `home/user/${path}`.toLowerCase();
};

/** A long listing of the current directory, named or not: `ls -l`, `ls . -l`, `ls -l "$HOME"` from home. */
export const listsHereInFull: Reached = ({ command, env, state, lines }) => {
  const [program, ...words] = command.trim().split(/\s+/);
  if (env === 'windows' || program !== 'ls' || printedError(lines) || /[|;&<>]/.test(command)) return false;
  const options = words.filter((w) => w.startsWith('-'));
  const short = options.filter((o) => !o.startsWith('--')).join('');
  return short.includes('l') && !short.includes('d') && !options.includes('--directory') &&
    words.filter((w) => !w.startsWith('-')).every((w) => typedPath(state.cwd, w) === state.cwd.join('/'));
};

/** The list is on the screen and in `~/ma-liste.txt`, both from one command. */
export const listShownAndSaved: Reached = (ctx) => {
  if (!/^(?:ls|get-childitem|gci|dir)\b.*\|\s*tee(?:-object)?\s/i.test(ctx.command.trim())) return false;
  const list = shown(ctx).join('\n').trim();
  return list !== '' && linesOf(homeFileContent(ctx.state, 'ma-liste.txt') ?? '').join('\n').trim().endsWith(list);
};

/** `erreurs.txt` was read: its text is on the screen. */
export const showsErrorFile: Reached = (ctx) => /erreurs\.txt/i.test(ctx.command) && showsWholeFile('erreurs.txt')(ctx);

/** `fichier.zip` was downloaded from the address of the exercise into the current directory. */
export const zipDownloaded: Reached = ({ command, state }) =>
  /^(?:wget|curl(?:\.exe)?|iwr|invoke-webrequest)\s/i.test(command.trim()) &&
  /https?:\/\/example\.com\/fichier\.zip(?=["'\s]|$)/i.test(command) &&
  !/\s-(?:O|qO)\s*-(?:\s|$)|--spider|\s-P/.test(command) &&
  nodeAt(state.root, [...state.cwd, 'fichier.zip'])?.type === 'file';

/** `notes.txt` sent to the server, from any folder and with any way of writing its path. */
export const notesSent: Reached = ({ command, env, state, lines }) => {
  const [, source, target] = /^scp\s+(?:-[a-zA-Z]+\s+)*("[^"]+"|'[^']+'|\S+)\s+(\S+)$/.exec(command.trim()) ?? [];
  if (!source || printedError(lines)) return false;
  return typedPath(state.cwd, source).toLowerCase() === 'home/user/documents/notes.txt' && exerciseAccepts(validateScp, `scp Documents/notes.txt ${target}`, env);
};

/** The value of PATH, however it was printed: `echo "$PATH"`, `printenv PATH`, `Write-Output $env:PATH`. */
export const showsPathVariable: Reached = (ctx) => {
  const text = printed(ctx.lines).trim();
  if (ctx.env === 'windows') return /\$env:path\b/i.test(ctx.command) && /^C:\\Windows\\System32;/i.test(text);
  return /PATH/.test(ctx.command) && text !== '' && text === ctx.state.envVars.PATH;
};

/** The startup file of the learner's own shell. */
export const showsShellConfig: Reached = (ctx) =>
  ctx.env !== 'windows' && showsWholeFile(ctx.env === 'macos' ? '.zshrc' : '.bashrc')(ctx);

/** The folder an operand names, read as the shell would from here: `~`, `$HOME`, `..`, relative or full. */
const folderOf = (cwd: string[], operand: string): string[] => {
  const path = operand.replace(/["']/g, '').replace(/\\/g, '/')
    .replace(/^(?:~|\$home|\$\{home\}|\$env:userprofile)(?=\/|$)/i, '/home/user').replace(/^[a-z]:/i, '');
  const segments = path.startsWith('/') ? [] : [...cwd];
  for (const part of path.split('/')) {
    if (part === '..') segments.pop();
    else if (part && part !== '.') segments.push(part);
  }
  if (segments[0]?.toLowerCase() === 'users') segments[0] = 'home';
  return segments;
};

/** The listing names every file of the folder, the largest first: whatever the options, that was the goal. */
const largestFirst = (folder: FSNode | null, listing: string): boolean => {
  if (folder?.type !== 'directory') return false;
  const sizes = Object.entries(folder.children)
    .filter(([name]) => !name.startsWith('.'))
    .map(([name, node]) => {
      const at = new RegExp(`(?:^|\\s)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\\s*/]|$)`).exec(listing)?.index ?? -1;
      return { at, size: node.type === 'file' ? new TextEncoder().encode(node.content).length : 4096 };
    });
  if (!sizes.length || sizes.some((f) => f.at < 0)) return false;
  return sizes.sort((a, b) => a.at - b.at).every((f, i) => i === 0 || sizes[i - 1].size >= f.size);
};

/** command-anatomy, step 2: ~/Documents listed by size, or by name only under PowerShell. */
export const listsDocumentsAsAsked = ({ command, env, state, lines }: ExerciseCheckContext): boolean => {
  if (printedError(lines) || /[|;&<>]/.test(command)) return false;
  const [program, ...args] = command.trim().split(/\s+/);
  const operands = args.filter((a) => !a.startsWith('-'));
  const folders = operands.length ? operands.map((o) => folderOf(state.cwd, o)) : [state.cwd];
  if (!folders.every((f) => f.join('/').toLowerCase() === 'home/user/documents')) return false;
  if (env === 'windows') return /^(get-childitem|gci|dir|ls)$/i.test(program) && args.some((a) => /^-n(a(me?)?)?$/i.test(a));
  if (program !== 'ls') return false;
  // GNU's long spelling of -S: a right answer on Linux, though this terminal does not play it.
  if (args.includes('--sort=size')) return env === 'linux' && !args.some((a) => a === '--reverse' || /^-[a-zA-Z]*[rd]/.test(a));
  // In GNU ls the last sort option wins: `-St` sorts by date.
  const letters = args.filter((a) => /^-[a-zA-Z]+$/.test(a)).join('');
  if (!letters.includes('S') || letters.lastIndexOf('t') > letters.lastIndexOf('S')) return false;
  return largestFirst(nodeAt(state.root, ['home', 'user', 'Documents']), printed(lines));
};

/** ls-la: the full listing has to be of the colleague's folder, not of wherever one stands. */
export const listsAnotherFolder = ({ command, state }: ExerciseCheckContext): string | undefined => {
  const [program, ...args] = command.trim().split(/\s+/);
  if (!/^(ls|dir|gci|get-childitem)$/i.test(program)) return undefined;
  const target = args.find((a) => !a.startsWith('-'))?.replace(/["']/g, '');
  const folder = target ? target.replace(/[\\/]+$/, '').split(/[\\/]/).pop() : state.cwd[state.cwd.length - 1];
  const here = !target || /^\.$/.test(target.replace(/[\\/]+$/, ''));
  if ((here ? state.cwd[state.cwd.length - 1] : folder)?.toLowerCase() === 'projets') return undefined;
  return 'Ce n\'est pas le dossier à vérifier : celui que votre collègue vous a transmis s\'appelle `projets`.';
};
