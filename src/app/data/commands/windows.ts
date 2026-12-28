import { bootDate, computerInfo, runSystemInfo, uptimeRecord } from './machine';
import { showColumns } from './psTable';
import { runTestConnection, runTestNetConnection } from './reach';
import { ACCOUNT_CMDLETS, runLocalAccounts } from './localAccounts';
import { runService, SERVICE_CMDLETS } from './services';
import { runWinget } from './softwareStores';
import { currentAccount } from './account';
import { nodeAt } from './gitTree';
import { UNIX_DEFAULT_PATH, varsForEnv } from './shellVars';
import { aclEntries, runIcacls } from './icacls';
import { runGetPsDrive } from './diskUsage';
import { runFirewallProfile } from './firewall';
import { runFirewallRule } from './firewallRules';
import { runNetAdapter } from './networkSwitch';
import { runFormatHex } from './hexdump';
import { runGetWinEvent } from './journal';
import { runQueryUser } from './logins';
import { runNetTcp, runNetstat } from './sockets';
import { runGetFileHash, type HashFiles } from './psCrypto';
import type { TerminalState, TerminalEnv, CommandOutput, OutputLine, DirectoryNode } from './types';
import { dotnetDateFormat, psDefaultDate, strftime } from './dateFormat';
import { COPY_ITEM, GET_ITEM, MOVE_ITEM, REMOVE_ITEM, RENAME_ITEM, parsePsArgs, psList, psNotSimulated } from './psParams';
import type { PsArgs } from './psParams';
import { getProcessRows, processSelector, stopProcesses, whatStops, tasklistRows } from './processes';

/** A list without the spaces around its commas. */
const tight = (list: string): string => list.replace(/\s*,\s*/g, ',');

/**
 * `Select-String user,pass`: the words of a list, which the shell joined in
 * one (`joined`). In quotes, `"user,pass"` is one text with a comma.
 */
export function patternList(line: string, joined: string): string[] | undefined {
  for (const [list] of line.matchAll(/(?:'[^']*'|"[^"]*"|[^\s,'"|]+)(?:\s*,\s*(?:'[^']*'|"[^"]*"|[^\s,'"|]+))*/g)) {
    const items = [...list.matchAll(/'([^']*)'|"([^"]*)"|[^\s,'"]+/g)].map((m) => m[1] ?? m[2] ?? m[0]);
    if (items.length > 1 && tight(items.join(',')) === tight(joined)) return items;
  }
  return undefined;
}

/** The files `Get-Item a.txt, b.txt` names, or what stops it. `"x, y.txt"` in quotes is a single one. */
export function itemPaths(line: string, args: string[]): { names: string[] } | { lines: OutputLine[] } {
  const parsed = parsePsArgs(GET_ITEM, args);
  if (!('switches' in parsed)) return { lines: [parsed] };
  const unplayed = psNotSimulated(GET_ITEM, parsed, ['Filter', 'Include', 'Exclude', 'Stream', 'Credential']);
  if (unplayed) return { lines: unplayed };
  const typed = parsed.values.LiteralPath ?? parsed.values.Path;
  if (typed === undefined) return { names: [] };
  const commaInQuotes = [...line.matchAll(/'[^']*'|"[^"]*"/g)].some(([text]) => text.includes(','));
  return { names: patternList(line, typed) ?? (commaInQuotes ? [typed] : psList(typed)) };
}

export interface WindowsCmdDeps {
  /** The files Get-Item names, from the words after it. */
  itemPaths: (args: string[]) => { names: string[] } | { lines: OutputLine[] };
  /** The words of the list a pattern was typed as, or undefined when it is one text. */
  patterns: (typed: string) => string[] | undefined;
  /** Compress-Archive and Expand-Archive, with the files they leave on disk. */
  archive: (state: TerminalState, cmdlet: 'compress-archive' | 'expand-archive', args: string[]) => CommandOutput;
  cmdPwd: (state: TerminalState, env: TerminalEnv) => OutputLine[];
  currentFolder: (state: TerminalState, env: TerminalEnv) => string;
  cmdCd: (state: TerminalState, args: string[], env?: TerminalEnv) => { lines: OutputLine[]; newCwd?: string[] };
  cmdLs: (state: TerminalState, args: string[]) => OutputLine[];
  /** Get-ChildItem as PowerShell prints it (a table per folder). */
  childItems: (state: TerminalState, args: string[]) => OutputLine[];
  cmdCat: (state: TerminalState, args: string[]) => OutputLine[];
  cmdMkdir: (state: TerminalState, args: string[]) => { lines: OutputLine[]; newRoot?: DirectoryNode };
  cmdTouch: (state: TerminalState, args: string[]) => { lines: OutputLine[]; newRoot?: DirectoryNode };
  cmdCp: (state: TerminalState, args: string[]) => { lines: OutputLine[]; newRoot?: DirectoryNode };
  cmdMv: (state: TerminalState, args: string[]) => { lines: OutputLine[]; newRoot?: DirectoryNode; newCwd?: string[] };
  cmdRm: (state: TerminalState, args: string[]) => { lines: OutputLine[]; newRoot?: DirectoryNode };
  cmdEcho: (args: string[]) => OutputLine[];
  cmdGrep: (state: TerminalState, args: string[]) => OutputLine[];
  cmdEnv: (state: TerminalState) => OutputLine[];
  /** How many items a folder holds, or undefined when the path is not a folder. */
  childCount: (state: TerminalState, path: string) => number | undefined;
  /** Content of a file, or why it cannot be read. */
  readFile: (state: TerminalState, path: string) => { content: string } | { error: 'missing' | 'directory' | 'denied' };
  /** Writes (or appends to) a file; `errors` explains a refusal. */
  writeFile: (state: TerminalState, path: string, content: string, append: boolean, cmdlet?: string) => { root: DirectoryNode; errors: OutputLine[] };
  /**
   * A -Path with PowerShell wildcards (`*.pdf`, `photo-?.jpg`), expanded
   * against the files: the matches, none when nothing matches. A path without
   * wildcard comes back as it is.
   */
  expandPath: (state: TerminalState, path: string) => string[];
  /** A typed path, as the list of folders of the simulated tree. */
  resolve: (state: TerminalState, path: string) => string[];
  /** Absolute Windows form of a path, as PowerShell messages show it (`C:\Users\user\Documents\x.txt`). */
  winPath: (state: TerminalState, path: string) => string;
}

/** Parameters Get-Content understands here, and whether each takes a value. */
const GET_CONTENT_PARAMS: Record<string, boolean> = {
  '-path': true, '-literalpath': true, '-totalcount': true, '-head': true, '-first': true,
  '-tail': true, '-last': true, '-encoding': true, '-raw': false, '-wait': false,
};

/** Get-Content (and its aliases cat, type, gc) with the parameters and messages of PowerShell 7. */
function getContent(state: TerminalState, args: string[], deps: WindowsCmdDeps): OutputLine[] {
  const fail = (text: string): OutputLine[] => [{ text, type: 'error' }];
  let file: string | undefined;
  let head: number | undefined;
  let tail: number | undefined;
  for (let i = 0; i < args.length; i++) {
    const name = args[i].toLowerCase();
    if (!name.startsWith('-')) {
      // `a.txt, b.txt` is one value, a list: the comma glues the words together.
      if (file === undefined || file.endsWith(',') || name.startsWith(',')) file = (file ?? '') + args[i];
      else return fail(`Get-Content: A positional parameter cannot be found that accepts argument '${args[i]}'.`);
      continue;
    }
    if (!(name in GET_CONTENT_PARAMS)) {
      return fail(`Get-Content: A parameter cannot be found that matches parameter name '${args[i].slice(1)}'.`);
    }
    if (!GET_CONTENT_PARAMS[name]) continue;
    const value = args[++i];
    if (value === undefined && ['-totalcount', '-head', '-first', '-tail', '-last'].includes(name)) {
      return fail(`Get-Content: Missing an argument for parameter '${args[i - 1].slice(1)}'. Specify a parameter of type 'System.Int64' and try again.`);
    }
    if (name === '-path' || name === '-literalpath') file = value;
    else if (['-totalcount', '-head', '-first'].includes(name)) head = parseInt(value ?? '', 10);
    else if (name === '-tail' || name === '-last') tail = parseInt(value ?? '', 10);
  }
  const numbers = [['TotalCount', '-totalcount', '-head', '-first'], ['Tail', '-tail', '-last']].map(([name, ...typed]) => [name, args[args.findIndex((a) => typed.includes(a.toLowerCase())) + 1]] as const).filter(([, v], i) => v !== undefined && (i ? tail : head) !== undefined);
  for (const [name, value] of numbers) {
    if (!/^[+-]?\d+$/.test(value)) return fail(`Get-Content: Cannot bind parameter '${name}'. Cannot convert value "${value}" to type "System.${name === 'Tail' ? 'Int32' : 'Int64'}". Error: "The input string '${value}' was not in a correct format."`);
    if (value.startsWith('-')) return fail(`Get-Content: Cannot validate argument on parameter '${name}'. The ${value} argument is less than the minimum allowed range of 0. Supply an argument that is greater than or equal to 0 and then try the command again.`);
  }
  if (numbers.length > 1) return fail('Get-Content: The parameters TotalCount and Tail cannot be used together. Please specify only one parameter.');
  if (numbers.length && args.some((a) => /^-raw$/i.test(a))) return fail(`Get-Content: The 'Raw' and '${numbers[0][0]}' parameters cannot be specified in the same command.`);
  if (!file) return fail('Get-Content: Cannot process command because of one or more missing mandatory parameters: Path.');
  // Each file of the list in turn: a missing one prints its error, the others are still read.
  // A wildcard reads the files it finds and passes over the folders; it finds nothing without an error.
  return readPaths(state, file, deps).flatMap(({ path, found }) => {
    const read = deps.readFile(state, path);
    return found && 'error' in read && read.error !== 'denied' ? [] : contentOf(state, path, head, tail, deps);
  });
}

/** The files `a.txt,copies/*.txt` names; `found` by a wildcard, they do exist. */
function readPaths(state: TerminalState, typed: string, deps: WindowsCmdDeps): { path: string; found: boolean }[] {
  return typed.split(',').filter(Boolean).flatMap((one): { path: string; found: boolean }[] => (/[*?]/.test(one) ? deps.expandPath(state, one).filter((p) => !/[*?]/.test(p)).map((path) => ({ path, found: true })) : [{ path: one, found: false }]));
}

/** `a.txt, b.txt` is one value: the comma glues the words together. */
function gluedList(args: string[]): string[] {
  const whole: string[] = [];
  for (const arg of args) {
    const last = whole.length - 1;
    if (last >= 0 && (whole[last].endsWith(',') || arg.startsWith(','))) whole[last] += arg; else whole.push(arg);
  }
  return whole;
}

/** What a Unix session starts with and a Windows one does not have, whatever the account is called. */
const UNIX_DEFAULTS: Record<string, string> = { SHELL: '/bin/bash', TERM: 'xterm-256color', LANG: 'en_US.UTF-8', EDITOR: 'nano', PATH: UNIX_DEFAULT_PATH };
const unixOnly = (name: string, value: string): boolean =>
  (name === 'HOME' && /^\/(home|Users)\//.test(value)) || (name === 'USER' && value === currentAccount()) || UNIX_DEFAULTS[name] === value;

/** `Get-ChildItem Env:`: the variables of a Windows session, not the Unix ones the session starts with. */
function envTable(vars: Record<string, string>): OutputLine[] {
  const shown = Object.entries(varsForEnv(vars, 'windows'))
    .filter(([name, value]) => !unixOnly(name, value))
    .sort(([a], [b]) => a.localeCompare(b));
  const width = Math.max(30, ...shown.map(([name]) => name.length));
  return ['', `${'Name'.padEnd(width)} Value`, `${'----'.padEnd(width)} -----`, ...shown.map(([name, value]) => `${name.padEnd(width)} ${value}`), '']
    .map((text) => ({ text, type: 'output' as const }));
}

/** The lines of one file, or the message of PowerShell 7. */
function contentOf(state: TerminalState, file: string, head: number | undefined, tail: number | undefined, deps: WindowsCmdDeps): OutputLine[] {
  const fail = (text: string): OutputLine[] => [{ text, type: 'error' }];
  const read = deps.readFile(state, file);
  if ('error' in read) {
    if (read.error === 'denied') return fail(`Get-Content: Access to the path '${deps.winPath(state, file)}' is denied.`);
    return fail(read.error === 'missing'
      ? `Get-Content: Cannot find path '${deps.winPath(state, file)}' because it does not exist.`
      : `Get-Content: Unable to get content because it is a directory: '${deps.winPath(state, file)}'. Please use 'Get-ChildItem' instead.`);
  }
  // PowerShell returns the lines without a final empty one for a trailing newline.
  let lines = read.content.split('\n');
  if (read.content.endsWith('\n')) lines.pop();
  if (head !== undefined && !Number.isNaN(head)) lines = lines.slice(0, Math.max(0, head));
  if (tail !== undefined && !Number.isNaN(tail)) lines = tail > 0 ? lines.slice(-tail) : [];
  return lines.map((text) => ({ text, type: 'output' as const }));
}

const WHAT_IF = /^-(?:wi|wh(?:a(?:t(?:if?)?)?)?)(?::\$?true)?$/i;
/** `-WhatIf`: PowerShell says what it would do, and does nothing. */
export const whatIf = (operation: string, target: string): OutputLine => ({ text: `What if: Performing the operation "${operation}" on target "${target}".`, type: 'info' });

/** `Copy-Item a, b dossier -WhatIf`: one line for each item, with the place it would take. */
function whatIfTo(state: TerminalState, cmdlet: 'Copy-Item' | 'Move-Item', words: string[], deps: WindowsCmdDeps): OutputLine[] {
  const [sources, destination] = words.length > 1 ? [words.slice(0, -1), words[words.length - 1]] : [words, '.'];
  const folder = (path: string) => deps.childCount(state, path) !== undefined;
  return sources.map((source) => {
    const from = deps.winPath(state, source);
    if (!folder(source) && 'error' in deps.readFile(state, source)) return { text: `${cmdlet}: Cannot find path '${from}' because it does not exist.`, type: 'error' };
    const to = deps.winPath(state, folder(destination) ? `${destination.replace(/[\\/]+$/, '')}/${from.split('\\').pop()}` : destination);
    return whatIf(`${cmdlet.split('-')[0]} ${folder(source) ? 'Directory' : 'File'}`, `Item: ${from} Destination: ${to}`);
  });
}

/** Set-Content / Add-Content: `Set-Content file 'text'` or `-Path file -Value text`. */
function setContent(state: TerminalState, cmdlet: string, args: string[], append: boolean, deps: WindowsCmdDeps): CommandOutput {
  const named = (names: string[]) => {
    const i = args.findIndex((a) => names.includes(a.toLowerCase()));
    return i >= 0 ? args[i + 1] : undefined;
  };
  // Values of named parameters are not positional; switches (-Force, -NoNewline) take no value.
  const takesValue = ['-path', '-literalpath', '-pspath', '-lp', '-value', '-encoding'];
  const positional = args.filter((a, i) => !a.startsWith('-') && !(i > 0 && takesValue.includes(args[i - 1].toLowerCase())));
  const file = named(['-path', '-literalpath', '-pspath', '-lp']) ?? positional.shift();
  const typed = named(['-value']) ?? positional.shift() ?? '';
  // `-NoNewline` adds nothing after a text that already ends its last line (Get-Content -Raw).
  const value = args.some((a) => /^-nonewline$/i.test(a)) ? typed.replace(/\r?\n$/, '') : typed;
  if (!file) {
    return { lines: [{ text: `${cmdlet}: Cannot process command because of one or more missing mandatory parameters: Path.`, type: 'error' }], newState: state };
  }
  // Files here hold their text without a final newline; appending adds the line break.
  const literal = args.some((a) => /^-(?:literalpath|pspath|lp)$/i.test(a));
  const files = literal ? [file] : deps.expandPath(state, file);
  if (!files.length) return { lines: [{ text: `${cmdlet}: An object at the specified path ${file} does not exist, or has been filtered by the -Include or -Exclude parameter.`, type: 'error' }], newState: state };
  const lines: OutputLine[] = [];
  let next = state;
  for (const one of files) {
    if (args.some((a) => WHAT_IF.test(a))) { lines.push(whatIf(append ? 'Add Content' : 'Set Content', `Path: ${deps.winPath(state, one)}`)); continue; }
    const { root, errors } = deps.writeFile(next, one, value, append, cmdlet);
    lines.push(...errors);
    if (errors.length) continue;
    next = { ...next, root };
    if (args.some((a) => /^-pa(?:s(?:s(?:t(?:h(?:ru?)?)?)?)?)?$/i.test(a))) lines.push(...typed.split('\n').map((text): OutputLine => ({ text, type: 'output' })));
  }
  return { lines, newState: next };
}

/** Get-History: the same Id / Duration / CommandLine table as PowerShell 7. */
function getHistory(state: TerminalState, args: string[]): OutputLine[] {
  // The command being run is not in PowerShell's history yet; our history already holds it.
  const all = state.commandHistory.slice(0, -1);
  // -Count N: the N most recent entries.
  const count = Number(psParam(args, '-count'));
  const first = Number.isInteger(count) && count >= 0 ? Math.max(0, all.length - count) : 0;
  const past = all.slice(first);
  if (!past.length) return [];
  const row = (id: string, duration: string, line: string) => `${id.padStart(4)} ${duration.padStart(12)} ${line}`;
  return [
    '',
    row('Id', 'Duration', 'CommandLine'),
    row('--', '--------', '-----------'),
    ...past.map((c, i) => row(String(first + i + 1), '0.010', c)),
    '',
  ].map((text) => ({ text, type: 'output' as const }));
}

/** New-Item's `-Force`, or a prefix of it (`-f` is enough: no other New-Item parameter starts with f). */
const FORCE_PARAM = /^-f(o(r(ce?)?)?)?$/i;

/** `Set-ExecutionPolicy` without `-Scope`, in a window that is not an administrator's. */
const LOCAL_MACHINE_DENIED = [
  "Set-ExecutionPolicy: Access to the path 'C:\\Program Files\\PowerShell\\7\\powershell.config.json' is denied.",
  'To change the execution policy for the default (LocalMachine) scope, start PowerShell with the "Run as administrator" option. To change the execution policy for the current user, run "Set-ExecutionPolicy -Scope CurrentUser".',
];
const EXECUTION_POLICIES = ['Restricted', 'AllSigned', 'RemoteSigned', 'Unrestricted', 'Bypass', 'Undefined', 'Default'];

/** A cmdlet's lines, failed when one of them is an error. */
const psResult = (lines: OutputLine[], newState: TerminalState): CommandOutput => ({
  lines, newState, status: lines.some((l) => l.type === 'error') ? 1 : 0,
});

/** What Get-FileHash needs to read files (also used by `(Get-FileHash file).Hash`). */
export const fileAccess = (state: TerminalState, deps: Pick<WindowsCmdDeps, 'readFile' | 'winPath' | 'expandPath'>): HashFiles => ({
  read: (p) => deps.readFile(state, p),
  winPath: (p) => deps.winPath(state, p),
  expand: (p) => deps.expandPath(state, p),
});

/** Value that follows a PowerShell parameter (`-Verb RunAs`), case-insensitive. */
function psParam(args: string[], name: string): string | undefined {
  const i = args.findIndex((a) => a.toLowerCase() === name);
  return i >= 0 ? args[i + 1] : undefined;
}

/** `-Path x`, `-LiteralPath x`, or the first positional argument. */
function psPath(args: string[]): string | undefined {
  const i = args.findIndex((a) => ['-path', '-literalpath'].includes(a.toLowerCase()));
  return i >= 0 ? args[i + 1] : args.find((a) => !a.startsWith('-'));
}

/** `Copy-Item a b`, `-Path a -Destination b` in any order, or `a.txt, b.txt docs` → the sources, then the destination. */
function psSourceAndDestination(sources: string[], { values }: PsArgs): string[] {
  return [...sources, ...(values.Destination !== undefined ? [values.Destination] : [])];
}

/**
 * The -Path items with their wildcards expanded (-LiteralPath keeps them as
 * typed). `Move-Item *.pdf factures` moves every PDF; a wildcard that matches
 * nothing ('none') moves nothing, without a message, like PowerShell 7.
 */
function psPaths({ values }: PsArgs, state: TerminalState, deps: WindowsCmdDeps): string[] | 'none' {
  if (values.Path === undefined) return psList(values.LiteralPath);
  const typed = psList(values.Path);
  const found = typed.flatMap((p) => deps.expandPath(state, p));
  return typed.length > 0 && found.length === 0 ? 'none' : found;
}

/**
 * The shared file commands answer like GNU tools; under PowerShell the same
 * failure reads differently. These are PowerShell 7.6's messages (en-US,
 * checked on 1 October 2026), with the full Windows path it shows.
 */
function psErrors(cmdlet: string, lines: OutputLine[], state: TerminalState, env: TerminalEnv, deps: WindowsCmdDeps): OutputLine[] {
  if (env !== 'windows') return lines;
  const win = (p: string) => deps.winPath(state, p);
  const err = (text: string): OutputLine => ({ text, type: 'error' });
  return lines.map((l) => {
    if (l.type !== 'error') return l;
    let m: RegExpMatchArray | null;
    if ((m = l.text.match(/cannot create directory ['‘](.+)['’]: File exists$/))) return err(`New-Item: An item with the specified name ${win(m[1])} already exists.`);
    if ((m = l.text.match(/^(?:mv|cp): cannot stat '(.+)': No such file or directory$/) ?? l.text.match(/^rm: cannot remove '(.+)': No such file or directory$/))) {
      return err(`${cmdlet}: Cannot find path '${win(m[1])}' because it does not exist.`);
    }
    if ((m = l.text.match(/^touch: cannot touch '(.+)': No such file or directory$/))) return err(`New-Item: Could not find a part of the path '${win(m[1])}'.`);
    if ((m = l.text.match(/^cp: '(.+)' and '.+' are the same file$/))) return err(`Copy-Item: Cannot overwrite the item ${win(m[1])} with itself.`);
    if ((m = l.text.match(/^\w+: (?:.*?['‘](.+?)['’](?: to '.+')?|(.+?)): (?:Permission denied|Operation not permitted)$/))) return err(`${cmdlet}: Access to the path '${win(m[1] ?? m[2])}' is denied.`);
    if (l.text === 'mv: Source and destination path must be different.') return err('Move-Item: Source and destination path must be different.');
    if (/^mv: cannot move '.+' to '.+': No such file or directory$/.test(l.text)) return err('Move-Item: Could not find a part of the path.');
    if ((m = l.text.match(/^cd: (.+): No such file or directory$/))) return err(`Set-Location: Cannot find path '${win(m[1])}' because it does not exist.`);
    return l;
  });
}

/**
 * Handles PowerShell aliases and Windows/macOS-specific commands.
 * Returns null if the command is not handled by this module (caller falls through to default).
 */
export function handleWindows(
  cmd: string,
  args: string[],
  newState: TerminalState,
  env: TerminalEnv,
  deps: WindowsCmdDeps,
): CommandOutput | null {
  if (env === 'windows' && ACCOUNT_CMDLETS.has(cmd)) {
    const { lines, state: after } = runLocalAccounts(newState, cmd, args);
    return psResult(lines, after);
  }
  switch (cmd) {
    // ── pwd equivalents ───────────────────────────────────────────────────────
    case 'get-location':
    case 'gl':
      return { lines: deps.cmdPwd(newState, env), newState };

    // ── cd equivalents ────────────────────────────────────────────────────────
    case 'set-location':
    case 'sl': {
      const { lines, newCwd } = deps.cmdCd(newState, args.filter((a) => !/^-(?:p\w*|literalpath)$/i.test(a)), env);
      if (newCwd) newState = { ...newState, cwd: newCwd, previousCwd: newState.cwd };
      return { lines: psErrors('Set-Location', lines, newState, env, deps), newState };
    }

    // ── ls equivalents ────────────────────────────────────────────────────────
    case 'get-childitem':
    case 'gci':
    case 'dir':
      if (args[0]?.toLowerCase() === 'env:') {
        return { lines: envTable(newState.envVars), newState };
      }
      return { lines: env === 'windows' ? deps.childItems(newState, args) : deps.cmdLs(newState, args), newState };

    // ── Get-Item: the item itself (not its content), or a "cannot find path" error ──
    case 'get-item':
    case 'gi': {
      if (env !== 'windows') return null;
      // `Get-Item a.txt, b.txt`: each one its turn.
      const asked = deps.itemPaths(args);
      if ('lines' in asked) return { lines: asked.lines, newState, status: 1 };
      if (!asked.names.length) return { lines: [{ text: 'Get-Item: indiquez un chemin, par exemple Get-Item Documents', type: 'error' }], newState };
      const cwd = deps.currentFolder(newState, env);
      const lines = asked.names.map((target): OutputLine => {
        if (!deps.cmdLs(newState, [target]).some((l) => l.type === 'error')) return { text: target, type: 'output' };
        const full = /^([a-z]:|[\\/~])/i.test(target) ? target : `${cwd}\\${target.replace(/\//g, '\\')}`;
        return { text: `Get-Item: Cannot find path '${full}' because it does not exist.`, type: 'error' };
      });
      return { lines, newState };
    }

    // ── Start-Process: opens a program in a new window (nothing to show here) ──
    case 'start-process':
    case 'saps':
    case 'start': {
      if (env !== 'windows') return null;
      const program = psParam(args, '-filepath') ?? args.find((a) => !a.startsWith('-'));
      if (!program) return { lines: [{ text: 'Start-Process: indiquez un programme, par exemple Start-Process notepad', type: 'error' }], newState };
      const asAdmin = args.some((a) => a.toLowerCase() === '-verb') && /runas/i.test(psParam(args, '-verb') ?? '');
      return {
        lines: [{
          text: asAdmin
            ? `(Windows demanderait une confirmation (UAC), puis ouvrirait « ${program} » en administrateur dans une nouvelle fenêtre.)`
            : `(« ${program} » s'ouvrirait dans une nouvelle fenêtre.)`,
          type: 'info',
        }],
        newState,
      };
    }

    // ── cat equivalents ───────────────────────────────────────────────────────
    case 'get-content':
    case 'gc':
      return { lines: getContent(newState, args, deps), newState };

    // (No `sc` alias: in PowerShell 7 `sc` runs sc.exe, the service tool.)
    case 'set-content':
    case 'add-content':
    case 'ac': {
      if (env !== 'windows') return null;
      const append = cmd !== 'set-content';
      return setContent(newState, append ? 'Add-Content' : 'Set-Content', args, append, deps);
    }

    // ── date, history, scheduled tasks ────────────────────────────────────────
    case 'get-date': {
      if (env !== 'windows') return null;
      const now = new Date();
      const format = psParam(args, '-format');
      const uformat = psParam(args, '-uformat');
      const text = format !== undefined ? dotnetDateFormat(now, format) : uformat !== undefined ? strftime(now, uformat) : psDefaultDate(now);
      return { lines: [{ text, type: 'output' }], newState };
    }

    case 'get-history':
    case 'ghy':
    case 'h':
      if (env !== 'windows') return null;
      return { lines: getHistory(newState, args), newState };

    case 'clear-history':
    case 'clhy':
      if (env !== 'windows') return null;
      // Empties the session's list (not PSReadLine's file). PowerShell adds a line to its history
      // once it has run, so Clear-History itself stays (SUPPOSED: pwsh not runnable interactively here).
      return { lines: [], newState: { ...newState, commandHistory: newState.commandHistory.slice(-1) } };

    case 'get-scheduledtask': {
      if (env !== 'windows') return null;
      const row = (path: string, name: string, state: string) => `${path.padEnd(47)}${name.padEnd(34)}${state}`;
      return {
        lines: [
          '',
          row('TaskPath', 'TaskName', 'State'),
          row('--------', '--------', '-----'),
          ...(newState.crontabRemoved ? [] : [row('\\', 'Sauvegarde du soir', 'Ready')]),
          row('\\Microsoft\\Windows\\Defrag\\', 'ScheduledDefrag', 'Ready'),
          row('\\Microsoft\\Windows\\WindowsUpdate\\', 'Scheduled Start', 'Ready'),
          '',
        ].map((text) => ({ text, type: 'output' as const })),
        newState,
      };
    }

    case 'tasklist': {
      if (env !== 'windows') return null;
      const row = (image: string, pid: string, session: string, num: string, mem: string) =>
        `${image.padEnd(25)} ${pid.padStart(8)} ${session.padEnd(16)} ${num.padStart(11)} ${mem.padStart(12)}`;
      return {
        lines: [
          '',
          row('Image Name', 'PID', 'Session Name', 'Session#', 'Mem Usage'),
          row('='.repeat(25), '='.repeat(8), '='.repeat(16), '='.repeat(11), '='.repeat(12)),
          row('System Idle Process', '0', 'Services', '0', '8 K'),
          row('System', '4', 'Services', '0', '7,484 K'),
          ...tasklistRows(newState).map((p) => row(p.image, p.pid, 'Console', '1', p.kb ? `${p.kb.toLocaleString('en-US')} K` : p.image === 'node.exe' ? '4,096 K' : p.image === 'pwsh.exe' ? '2,048 K' : '8,192 K')),
        ].map((text) => ({ text, type: 'output' as const })),
        newState,
      };
    }

    // ── New-Item: file or directory ───────────────────────────────────────────
    case 'new-item':
    case 'ni': {
      // The value of a named parameter is not the path: in
      // `New-Item -ItemType Directory .github/workflows` the path is the last word.
      const NAMED = ['-name', '-path', '-itemtype', '-type', '-value'];
      const valueOf = (names: string[]) => {
        const i = args.findIndex((a) => names.includes(a.toLowerCase()));
        return i >= 0 ? args[i + 1] : undefined;
      };
      const type = valueOf(['-itemtype', '-type'])?.toLowerCase();
      if (type && /^(?:symboliclink|hardlink|junction)$/.test(type)) return { lines: [{ text: `New-Item: les liens (-ItemType ${valueOf(['-itemtype', '-type'])}) ne sont pas simulés dans ce terminal d'entraînement.`, type: 'info' }], newState, status: 1 };
      // The start of the word is enough: `-ItemType dir`.
      const isDir = !!type && ['directory', 'container'].some((known) => known.startsWith(type));
      if (type && !isDir && !'file'.startsWith(type)) return { lines: [{ text: 'New-Item: The type is not a known type for the file system. Only "file","directory" or "symboliclink" can be specified.', type: 'error' }], newState };
      const named = args.findIndex((a) => a.toLowerCase() === '-path');
      const at = named >= 0 ? named + 1 : args.findIndex((a, i) => !a.startsWith('-') && !(i > 0 && NAMED.includes(args[i - 1].toLowerCase())));
      // `New-Item a, b` (or `a,b`) is a list of paths: one item each, like PowerShell 7.
      const words = at >= 0 && at < args.length ? [args[at]] : [];
      for (let j = at + 1; words.length && j < args.length && (words[words.length - 1].endsWith(',') || args[j].startsWith(',')); j++) words.push(args[j]);
      const paths = words.join(' ').split(',').map((w) => w.trim()).filter(Boolean);
      const leaf = valueOf(['-name']);
      const names = paths.length ? paths.map((p) => (leaf ? `${p}/${leaf}` : p)) : leaf ? [leaf] : [];
      if (!names.length) return { lines: [{ text: 'New-Item: -Name ou chemin requis', type: 'error' }], newState };
      // -Force accepts a folder that is already there and replaces a file with an empty one.
      const force = args.some((a) => FORCE_PARAM.test(a));
      const lines: OutputLine[] = [];
      for (const name of names) {
        if (args.some((a) => WHAT_IF.test(a))) {
          const taken = isDir && !force && deps.childCount(newState, name) !== undefined;
          lines.push(taken ? { text: `New-Item: An item with the specified name ${deps.winPath(newState, name)} already exists.`, type: 'error' } : whatIf(isDir ? 'Create Directory' : 'Create File', `Destination: ${deps.winPath(newState, name)}`));
          continue;
        }
        if (isDir) {
          const made = deps.cmdMkdir(newState, force ? ['-p', name] : [name]);
          if (made.newRoot) newState = { ...newState, root: made.newRoot };
          lines.push(...psErrors('New-Item', made.lines, newState, env, deps));
          continue;
        }
        if (env === 'windows' && force && 'content' in deps.readFile(newState, name)) {
          const { root: newRoot, errors } = deps.writeFile(newState, name, '', false, 'New-Item');
          newState = { ...newState, root: newRoot };
          lines.push(...errors);
          continue;
        }
        // Unlike touch, New-Item refuses a file that is already there.
        if (env === 'windows' && 'content' in deps.readFile(newState, name)) {
          lines.push({ text: `New-Item: The file '${deps.winPath(newState, name)}' already exists.`, type: 'error' });
          continue;
        }
        // -Force also creates the folders missing on the way (`New-Item $PROFILE -Force`).
        const folder = name.replace(/[\\/]?[^\\/]*$/, '');
        if (env === 'windows' && force && folder) {
          const made = deps.cmdMkdir(newState, ['-p', folder]);
          if (made.newRoot) newState = { ...newState, root: made.newRoot };
        }
        const touched = deps.cmdTouch(newState, [name]);
        if (touched.newRoot) newState = { ...newState, root: touched.newRoot };
        lines.push(...psErrors('New-Item', touched.lines, newState, env, deps));
      }
      return { lines, newState };
    }

    // ── Rename-Item: a new name, in the same folder ───────────────────────────
    case 'rename-item':
    case 'ren':
    case 'rni': {
      if (env !== 'windows') return null;
      const parsed = parsePsArgs(RENAME_ITEM, args);
      if (!('switches' in parsed)) return { lines: [parsed], newState };
      const skipped = psNotSimulated(RENAME_ITEM, parsed, ['Credential', 'Confirm']);
      if (skipped) return { lines: skipped, newState };
      const source = parsed.values.LiteralPath ?? parsed.values.Path;
      const newName = parsed.values.NewName;
      const fail = (text: string): CommandOutput => ({ lines: [{ text: `Rename-Item: ${text}`, type: 'error' }], newState, status: 1 });
      if (!source || !newName) return fail(`Cannot process command because of one or more missing mandatory parameters: ${[!source && 'Path', !newName && 'NewName'].filter(Boolean).join(' ')}.`);
      if (/[\\/]/.test(newName)) return fail('Cannot rename the specified target, because it represents a path or device name.');
      const missing = (p: string) => { const read = deps.readFile(newState, p); return 'error' in read && read.error === 'missing'; };
      if (missing(source)) return fail(`Cannot find path '${deps.winPath(newState, source)}' because it does not exist.`);
      const target = `${source.replace(/[^\\/]*[\\/]?$/, '')}${newName}`;
      const [from, to] = [deps.winPath(newState, source), deps.winPath(newState, target)];
      const caseOnly = from.toLowerCase() === to.toLowerCase();
      // `-WhatIf` says what would be renamed, and renames nothing: not even a name already taken stops it.
      if (parsed.switches.has('WhatIf')) {
        const what = deps.childCount(newState, source) === undefined ? 'File' : 'Directory';
        return { lines: [{ text: `What if: Performing the operation "Rename ${what}" on target "Item: ${from} Destination: ${to}".`, type: 'info' }], newState };
      }
      // A folder cannot take its own name, even in another case; a file that keeps its name is left alone.
      if (caseOnly && deps.childCount(newState, source) !== undefined) return fail('Source and destination path must be different.');
      if (caseOnly && from.split('\\').pop() === newName && source.split(/[\\/]/).pop() === newName) return { lines: [], newState };
      if (!caseOnly && !missing(target)) return fail('Cannot create a file when that file already exists.');
      const { lines, newRoot, newCwd } = deps.cmdMv(newState, ['--', source, target]);
      if (newRoot) newState = { ...newState, root: newRoot };
      if (newCwd) newState = { ...newState, cwd: newCwd };
      const errors = psErrors('Rename-Item', lines, newState, env, deps);
      return { lines: parsed.switches.has('PassThru') && !errors.length ? deps.childItems(newState, ['-Path', target]) : errors, newState };
    }

    // ── `cd..` and `cd\`: functions PowerShell defines ─────────────────────────
    case 'cd..':
    case 'cd\\':
      if (env !== 'windows') return null;
      return handleWindows('set-location', [cmd === 'cd..' ? '..' : '/'], newState, env, deps);

    // ── cp equivalents ────────────────────────────────────────────────────────
    case 'copy-item':
    case 'cpi':
    case 'copy': {
      const parsed = parsePsArgs(COPY_ITEM, args);
      if (!('switches' in parsed)) return { lines: [parsed], newState };
      const skipped = psNotSimulated(COPY_ITEM, parsed, ['Container', 'Filter', 'Include', 'Exclude', 'PassThru', 'Credential', 'Confirm', 'FromSession', 'ToSession']);
      if (skipped) return { lines: skipped, newState };
      if (parsed.values.Path === undefined && parsed.values.LiteralPath === undefined) {
        return { lines: [{ text: 'Copy-Item: Cannot process command because of one or more missing mandatory parameters: Path.', type: 'error' }], newState };
      }
      const cpSources = psPaths(parsed, newState, deps);
      if (cpSources === 'none') return { lines: [], newState };
      const cpArgs = psSourceAndDestination(cpSources, parsed);
      // Without a destination, Copy-Item copies into the current folder.
      if (parsed.values.Destination === undefined) cpArgs.push('.');
      if (parsed.switches.has('WhatIf')) return { lines: whatIfTo(newState, 'Copy-Item', cpArgs, deps), newState };
      // -Recurse copies a folder with its content, like `cp -r`. Without it,
      // Copy-Item still copies the folder, empty.
      const destination = cpArgs[cpArgs.length - 1] ?? '.';
      const isFolder = (path: string) => deps.childCount(newState, path) !== undefined;
      const into = isFolder(destination);
      const empty = parsed.switches.has('Recurse') || (cpArgs.length > 2 && !into) ? [] : cpArgs.slice(0, -1).filter(isFolder);
      const whole = cpArgs.slice(0, -1).filter((source) => !empty.includes(source));
      const lines: OutputLine[] = [];
      const copied = (result: { lines: OutputLine[]; newRoot?: TerminalState['root'] }) => {
        lines.push(...result.lines);
        if (result.newRoot) newState = { ...newState, root: result.newRoot };
      };
      for (const source of empty) copied(deps.cmdMkdir(newState, ['-p', into ? `${destination}/${source.replace(/[\\/]+$/, '').split(/[\\/]/).pop()}` : destination]));
      if (whole.length || !empty.length) copied(deps.cmdCp(newState, [...(parsed.switches.has('Recurse') ? ['-r'] : []), '--', ...whole, ...cpArgs.slice(-1)]));
      return { lines: psErrors('Copy-Item', lines, newState, env, deps), newState };
    }

    // ── mv equivalents ────────────────────────────────────────────────────────
    case 'move-item':
    case 'mi':
    case 'move': {
      const parsed = parsePsArgs(MOVE_ITEM, args);
      if (!('switches' in parsed)) return { lines: [parsed], newState };
      const skipped = psNotSimulated(MOVE_ITEM, parsed, ['Filter', 'Include', 'Exclude', 'PassThru', 'Credential', 'Confirm']);
      if (skipped) return { lines: skipped, newState };
      const mvSources = psPaths(parsed, newState, deps);
      if (mvSources === 'none') return { lines: [], newState };
      const mvArgs = psSourceAndDestination(mvSources, parsed);
      if (parsed.switches.has('WhatIf')) return { lines: whatIfTo(newState, 'Move-Item', mvArgs, deps), newState };
      const [source, destination] = mvArgs;
      if (env === 'windows' && mvArgs.length === 2 && source !== undefined && destination !== undefined) {
        const read = (p: string) => deps.readFile(newState, p);
        const isFile = (p: string) => 'content' in read(p);
        const is = (p: string, error: 'missing' | 'directory') => { const r = read(p); return 'error' in r && r.error === error; };
        // Move-Item does not overwrite a file without -Force.
        const onDisk = deps.winPath(newState, destination);
        // `Move-Item notes.txt Notes.txt`: the same file, whose name changes case.
        const caseOnly = deps.winPath(newState, source) === onDisk && !onDisk.endsWith(destination.split(/[\\/]/).pop() ?? '');
        if (!caseOnly && isFile(source) && isFile(destination) && !parsed.switches.has('Force')) {
          return { lines: [{ text: 'Move-Item: Cannot create a file when that file already exists.', type: 'error' }], newState };
        }
        // A missing `dir/` in an existing folder is no folder to move into: PowerShell renames the file to `dir`.
        const bare = destination.replace(/[\\/]+$/, '');
        const cut = Math.max(bare.lastIndexOf('/'), bare.lastIndexOf('\\'));
        if (bare !== destination && is(bare, 'missing') && is(cut >= 0 ? bare.slice(0, cut) || '/' : '.', 'directory')) mvArgs[1] = bare;
      }
      const { lines, newRoot, newCwd } = deps.cmdMv(newState, ['--', ...mvArgs]);
      if (newRoot) newState = { ...newState, root: newRoot };
      if (newCwd) newState = { ...newState, cwd: newCwd };
      return { lines: psErrors('Move-Item', lines, newState, env, deps), newState };
    }

    // ── rm equivalents ────────────────────────────────────────────────────────
    case 'remove-item':
    case 'ri':
    case 'del':
    case 'erase': {
      const parsed = parsePsArgs(REMOVE_ITEM, args);
      if (!('switches' in parsed)) return { lines: [parsed], newState };
      const skipped = psNotSimulated(REMOVE_ITEM, parsed, ['Filter', 'Include', 'Exclude', 'Credential', 'Confirm', 'Stream']);
      if (skipped) return { lines: skipped, newState };
      const rmArgs = psPaths(parsed, newState, deps);
      if (rmArgs === 'none') return { lines: [], newState };
      // `-WhatIf` says what would be removed, and removes nothing.
      if (parsed.switches.has('WhatIf')) {
        const lines = rmArgs.map((a): OutputLine => {
          const node = nodeAt(newState.root, deps.resolve(newState, a));
          const target = deps.winPath(newState, a);
          if (!node) return { text: `Remove-Item: Cannot find path '${target}' because it does not exist.`, type: 'error' };
          return { text: `What if: Performing the operation "Remove ${node.type === 'directory' ? 'Directory' : 'File'}" on target "${target}".`, type: 'info' };
        });
        return { lines, newState, status: lines.some((l) => l.type === 'error') ? 1 : 0 };
      }
      // -Recurse removes a folder with its content, like `rm -r`. An empty
      // folder goes without it; for one with content, PowerShell asks first.
      const recurse = parsed.switches.has('Recurse');
      if (!recurse && rmArgs.some((a) => (deps.childCount(newState, a) ?? 0) > 0)) {
        return { lines: [{ text: "PowerShell demande une confirmation avant de supprimer un dossier qui n'est pas vide. Ce terminal d'entraînement ne pose pas la question : ajoute -Recurse pour supprimer le dossier et tout son contenu.", type: 'info' }], newState };
      }
      const empty = rmArgs.some((a) => deps.childCount(newState, a) === 0);
      const { lines, newRoot } = deps.cmdRm(newState, recurse || empty ? ['-r', ...rmArgs] : rmArgs);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines: psErrors('Remove-Item', lines, newState, env, deps), newState };
    }

    // ── echo equivalents ──────────────────────────────────────────────────────
    case 'write-host':
    {
      // `-ForegroundColor Green`: the colour is not part of the text.
      const text = args.filter((a, i) => !a.startsWith('-') && !/^-(?:f\w*|b\w*|s\w*)$/i.test(args[i - 1] ?? ''));
      return { lines: deps.cmdEcho(text), newState, toHost: true, ...(args.some((a) => /^-non\w*$/i.test(a)) ? { openEnded: true } : {}) };
    }
    case 'write-output':
      // One object per argument, so one line each (`Write-Host` puts them side by side).
      return { lines: args.filter((a) => !a.startsWith('-')).flatMap((a) => deps.cmdEcho([a])), newState };

    // ── ps equivalents ────────────────────────────────────────────────────────
    case 'get-process':
    case 'gps':
      // `Get-Process node`, `Get-Process -Name node,pwsh`, `Get-Process -Id 2048`.
      return { lines: getProcessRows(newState, processSelector(args)), newState };

    // ── kill equivalents ──────────────────────────────────────────────────────
    case 'stop-process':
    case 'spps':
    case 'taskkill': {
      // `Stop-Process -Id 2048 -Force`, `Stop-Process -Name node`, `taskkill /PID 2048 /F`,
      // `taskkill /IM node.exe`. Without parameter name, Stop-Process reads an Id and taskkill nothing.
      const selector = processSelector(args, cmd === 'taskkill' ? 'ignored' : 'id');
      if (!selector.ids.length && !selector.names.length) {
        return { lines: [{ text: cmd === 'taskkill' ? 'ERROR: Invalid syntax. Neither /FI nor /PID nor /IM were specified.' : 'Stop-Process: Cannot process command because of one or more missing mandatory parameters: Id.', type: 'error' }], newState };
      }
      const whatIf = cmd !== 'taskkill' && args.some((a) => WHAT_IF.test(a));
      const notNumber = selector.ids.find((id) => !/^\d+$/.test(id));
      if (notNumber !== undefined) {
        return { lines: [{ text: args.some((a) => /^-id?$/i.test(a)) ? `Stop-Process: Cannot bind parameter 'Id'. Cannot convert value "${notNumber}" to type "System.Int32". Error: "The input string '${notNumber}' was not in a correct format."` : `Stop-Process: Cannot bind parameter 'InputObject'. Cannot convert the "${notNumber}" value of type "System.String" to type "System.Diagnostics.Process". Pour un nom : Stop-Process -Name ${notNumber}`, type: 'error' }], newState };
      }
      // `-WhatIf` says what would stop, and stops nothing.
      if (whatIf) return { lines: whatStops(selector, newState), newState };
      return stopProcesses(selector, newState, cmd === 'taskkill' ? 'taskkill' : 'stop-process');
    }

    // ── grep equivalents ──────────────────────────────────────────────────────
    case 'select-string':
    case 'sls': {
      const words = gluedList(args);
      const patternIdx = words.findIndex((a) => a.toLowerCase() === '-pattern');
      const pathIdx = words.findIndex((a) => a.toLowerCase() === '-path');
      let pattern: string;
      let filePath: string;
      if (patternIdx >= 0) {
        pattern = words[patternIdx + 1] ?? '';
        filePath = pathIdx >= 0 ? words[pathIdx + 1] : (words.find((a, i) => !a.startsWith('-') && i !== patternIdx + 1) ?? '');
      } else if (pathIdx >= 0) {
        // `Select-String -Path f.txt motif`: the pattern is the first word that is not the path.
        filePath = words[pathIdx + 1] ?? '';
        pattern = words.find((a, i) => !a.startsWith('-') && i !== pathIdx + 1) ?? '';
      } else {
        const nonFlags = words.filter((a) => !a.startsWith('-'));
        pattern = nonFlags[0] ?? '';
        filePath = nonFlags[1] ?? '';
      }
      if (!pattern || !filePath) {
        return { lines: [{ text: 'Select-String: Cannot process command because of one or more missing mandatory parameters: Path. Exemple : Select-String motif fichier.txt', type: 'error' }], newState, status: 1 };
      }
      // Case-insensitive unless -CaseSensitive; each match reads `<file>:<line>:<text>`, like PowerShell.
      const caseSensitive = words.some((a) => a.toLowerCase() === '-casesensitive');
      const invert = words.some((a) => /^-notm(a(t(ch?)?)?)?$/i.test(a));
      const simple = words.some((a) => /^-si(m(p(l(e(m(a(t(ch?)?)?)?)?)?)?)?)?$/i.test(a));
      const firstOnly = words.some((a) => /^-li(st?)?$/i.test(a));
      const searched = (deps.patterns(pattern) ?? [pattern]).map((p) => (simple ? p.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') : p)).join('|');
      const lines = readPaths(newState, filePath, deps).flatMap(({ path, found }): OutputLine[] => {
        const read = deps.readFile(newState, path);
        if ('error' in read && read.error === 'denied') return [{ text: `Select-String: The file ${deps.winPath(newState, path)} cannot be read: Access to the path '${deps.winPath(newState, path)}' is denied.`, type: 'error' as const }];
        if ('error' in read) return found ? [] : [{ text: `Select-String: Cannot find path '${deps.winPath(newState, path)}' because it does not exist.`, type: 'error' }];
        const shown = path.replace(/\//g, '\\');
        const matched = deps.cmdGrep(newState, [caseSensitive ? '-n' : '-in', ...(invert ? ['-v'] : []), searched, path]);
        // The search is grep's; the errors are Select-String's.
        return (firstOnly ? matched.slice(0, 1) : matched).map((l) => (l.type === 'output' ? { ...l, text: `${shown}:${l.text}` } : { ...l, text: l.text.replace(/^grep:/, 'Select-String:') }));
      });
      const failed = lines.filter((l) => l.type === 'error');
      return {
        lines: words.some((a) => /^-q(u(i(et?)?)?)?$/i.test(a)) ? [...failed, ...(failed.length ? [] : [{ text: lines.length ? 'True' : 'False', type: 'output' as const }])] : lines,
        newState,
        // No match is not a failure for a cmdlet ($? stays True); only grep returns 1.
        status: failed.length ? 1 : 0,
      };
    }

    // ── clear equivalents ─────────────────────────────────────────────────────
    case 'clear-host':
    case 'cls':
      return { lines: [], clear: true, newState };

    // ── mkdir alias ───────────────────────────────────────────────────────────
    case 'md': {
      // mkdir is New-Item in a function: -Force accepts a folder that is already there,
      // and `mkdir a, b` makes both folders.
      const dirs = args.flatMap((a) => (FORCE_PARAM.test(a) ? ['-p'] : a.split(',').map((w) => w.trim()).filter(Boolean)));
      const { lines, newRoot } = deps.cmdMkdir(newState, dirs);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines: psErrors('New-Item', lines, newState, env, deps), newState };
    }

    // ── script execution policy (PowerShell only) ─────────────────────────────
    case 'set-executionpolicy': {
      if (env !== 'windows') return null;
      let value: string | undefined;
      let scope = 'LocalMachine';
      for (let i = 0; i < args.length; i++) {
        const a = args[i].toLowerCase();
        if (a === '-executionpolicy') value = args[++i];
        else if (a === '-scope') scope = args[++i] ?? scope;
        else if (!a.startsWith('-') && value === undefined) value = args[i];
      }
      if (!value) {
        return { lines: [{ text: 'Set-ExecutionPolicy: indiquez une politique, par exemple Set-ExecutionPolicy -Scope CurrentUser RemoteSigned', type: 'error' }], newState };
      }
      const policy = EXECUTION_POLICIES.find((p) => p.toLowerCase() === value!.toLowerCase());
      if (!policy) {
        return {
          lines: [{ text: `Set-ExecutionPolicy: Cannot bind parameter 'ExecutionPolicy'. Cannot convert value "${value}" to type "Microsoft.PowerShell.ExecutionPolicy".`, type: 'error' }],
          newState,
        };
      }
      // The whole PC belongs to the administrator, and a simulated window never is one.
      if (/^localmachine$/i.test(scope)) return { lines: LOCAL_MACHINE_DENIED.map((text) => ({ text, type: 'error' })), newState, status: 1 };
      // Real PowerShell prints nothing on success; the info line says what changed.
      return {
        lines: [{ text: `Politique d'exécution définie sur ${policy} (portée ${scope}). Vérifiez avec Get-ExecutionPolicy.`, type: 'info' }],
        newState: { ...newState, executionPolicy: policy, executionPolicyScope: scope },
      };
    }

    case 'get-executionpolicy':
      if (env !== 'windows') return null;
      return { lines: [{ text: newState.executionPolicy ?? 'Restricted', type: 'output' }], newState };

    // ── permissions ───────────────────────────────────────────────────────────
    case 'get-acl':
    case 'icacls': {
      if (env !== 'windows') return null;
      if (args.length === 0) return { lines: [{ text: `Usage: ${cmd} fichier`, type: 'error' }], newState };
      if (cmd === 'icacls') {
        const run = (s: TerminalState, target: string) => runIcacls(s, [target, ...args.slice(1)], {
          resolve: (p) => deps.resolve(s, p),
          node: (p) => nodeAt(s.root, deps.resolve(s, p)),
        });
        // `icacls copies\*`: each file in its turn, named the way the folder was typed, one total at the end.
        const folder = args[0].slice(0, Math.max(args[0].lastIndexOf('\\'), args[0].lastIndexOf('/')) + 1);
        const found = /[*?]/.test(args[0]) ? deps.expandPath(newState, args[0]).filter((t) => !/[*?]/.test(t)) : [];
        const targets = found.length ? found.map((t) => folder + (t.split(/[\\/]/).pop() ?? t)) : [args[0]];
        let after = newState;
        let status = 0;
        const lines: OutputLine[] = [];
        for (const target of targets) {
          const result = run(after, target);
          status = result.status;
          // The same refusal or the same advice for every file: said once.
          if (targets.length > 1 && !result.lines.some((l) => /^Successfully processed 1 /.test(l.text))) return { lines: result.lines, newState: after, status };
          lines.push(...(targets.length > 1 ? result.lines.slice(0, -1) : result.lines));
          if (result.root) after = { ...after, root: result.root };
        }
        if (targets.length > 1) lines.push({ text: `Successfully processed ${targets.length} files; Failed processing 0 files`, type: 'output' });
        return { lines, newState: after, status };
      }
      const target = psPath(args) ?? args[0];
      const node = nodeAt(newState.root, deps.resolve(newState, target));
      // An ACL belongs to something that exists: a wrong path is refused.
      if (!node) {
        return { lines: [{ text: `Get-Acl: Cannot find path '${deps.winPath(newState, target)}' because it does not exist.`, type: 'error' }], newState, status: 1 };
      }
      return { lines: aclEntries(newState, node, deps.resolve(newState, target)).map((e, i) => ({ text: i ? `      ${e}` : `${target}  ${e}`, type: 'output' })), newState };
    }

    // ── Get-FileHash: the PowerShell sha256sum → psCrypto.ts ──────────────────
    case 'get-filehash':
      if (env !== 'windows') return null;
      return psResult(runGetFileHash(args, fileAccess(newState, deps)), newState);

    // ── Windows firewall → firewall.ts ────────────────────────────────────────
    case 'get-netfirewallprofile':
    case 'set-netfirewallprofile': {
      if (env !== 'windows') return null;
      const { lines, state: after } = runFirewallProfile(newState, cmd, args);
      return psResult(lines, after);
    }

    // ── Services → services.ts ────────────────────────────────────────────────
    case 'get-service':
    case 'gsv':
    case 'start-service':
    case 'sasv':
    case 'stop-service':
    case 'spsv':
    case 'restart-service':
    case 'set-service': {
      if (env !== 'windows') return null;
      const { lines, state: after } = runService(newState, cmd, args);
      return psResult(lines, after);
    }

    // ── Accounts and groups → localAccounts.ts ────────────────────────────────
    case 'net':
    case 'net.exe':
      if (env === 'windows' && /^(?:user|users|localgroup)$/i.test(args[0] ?? '')) {
        return psResult([{ text: 'net user et net localgroup ne sont pas simulés ici. En PowerShell : Get-LocalUser, New-LocalUser, Get-LocalGroup et Add-LocalGroupMember.', type: 'info' }], newState);
      }
      return env === 'windows' ? psResult([{ text: `${cmd} n'est pas simulé ici. Pour les services : Get-Service, Start-Service, Stop-Service et Set-Service.`, type: 'info' }], newState) : null;

    // ── The computer and its connection → machine.ts, reach.ts ────────────────
    case 'systeminfo':
      return env === 'windows' ? { ...runSystemInfo(newState, args), newState } : null;
    case 'sc.exe':
      if (env !== 'windows') return null;
      return psResult([{ text: `${cmd} n'est pas simulé ici. Pour les services : Get-Service, Start-Service, Stop-Service et Set-Service.`, type: 'info' }], newState);
    case 'gin':
    case 'get-computerinfo': {
      if (env !== 'windows') return null;
      const info = computerInfo(newState, args);
      if (!('record' in info)) return psResult([info], newState);
      const { record, whole } = info;
      const lines = record.row.length ? showColumns([record]) : [];
      return psResult([...lines.map((text): OutputLine => ({ text, type: 'output' })), ...(whole ? [{ text: '(simulation : un extrait, une vraie machine affiche plus de 150 lignes)', type: 'info' as const }] : [])], newState);
    }
    case 'get-uptime': {
      if (env !== 'windows') return null;
      const [option] = args;
      if (option && !/^-s(?:i(?:n(?:c(?:e)?)?)?)?$/i.test(option)) return psResult([{ text: 'Ici, Get-Uptime se tape seul, ou avec -Since.', type: 'info' }], newState);
      const { look } = uptimeRecord(newState);
      const lines = option ? ['', dotnetDateFormat(bootDate(newState), 'dddd, MMMM d, yyyy h:mm:ss tt'), ''] : [...look!.head, look!.line, ''];
      return psResult(lines.map((text): OutputLine => ({ text, type: 'output' })), newState);
    }
    case 'test-connection':
    case 'test-netconnection':
    case 'tnc':
      return env === 'windows' ? psResult((cmd === 'test-connection' ? runTestConnection : runTestNetConnection)(newState, args).lines, newState) : null;

    case 'get-netipaddress':
    case 'get-netipconfiguration':
      return env === 'windows' ? psResult([{ text: `${cmd === 'get-netipaddress' ? 'Get-NetIPAddress' : 'Get-NetIPConfiguration'} n'est pas simulé ici. Essayez : ipconfig`, type: 'info' }], newState) : null;

    case 'get-netfirewallrule':
    case 'new-netfirewallrule':
    case 'set-netfirewallrule':
    case 'enable-netfirewallrule':
    case 'disable-netfirewallrule':
    case 'remove-netfirewallrule': {
      if (env !== 'windows') return null;
      const { lines, state: after } = runFirewallRule(newState, cmd, args);
      return psResult(lines, after);
    }

    // ── The network cards, switched off and on → networkSwitch.ts ─────────────
    case 'get-netadapter':
    case 'disable-netadapter':
    case 'enable-netadapter': {
      if (env !== 'windows') return null;
      const { state: after, ...result } = runNetAdapter(newState, cmd, args);
      return { ...result, newState: after };
    }

    // ── Ports, sessions, logs, bytes → sockets.ts, logins.ts, journal.ts, hexdump.ts
    case 'get-nettcpconnection':
      return env === 'windows' ? psResult(runNetTcp(newState, args).lines, newState) : null;
    case 'get-winevent':
      return env === 'windows' ? psResult(runGetWinEvent(newState, args).lines, newState) : null;
    case 'format-hex':
    case 'fhx':
      return env === 'windows' ? psResult(runFormatHex(args, undefined, fileAccess(newState, deps).read, (p) => deps.winPath(newState, p)).lines, newState) : null;
    // ── Disk and archives → diskUsage.ts, psArchive.ts ────────────────────────
    case 'get-psdrive':
    case 'gdr':
      return env === 'windows' ? { ...runGetPsDrive(newState.root, args), newState } : null;
    case 'compress-archive':
    case 'expand-archive':
      return env === 'windows' ? deps.archive(newState, cmd, args) : null;
    case 'netstat':
      return env === 'windows' ? { ...runNetstat(newState, args), newState } : null;
    case 'quser':
    case 'query':
      if (env !== 'windows') return null;
      if (cmd === 'query' && !/^(user|session)$/i.test(args[0] ?? '')) return { lines: [{ text: 'Invalid parameter(s)', type: 'error' }, { text: 'QUERY { PROCESS | SESSION | TERMSERVER | USER }', type: 'error' }], newState, status: 1 };
      if (/^session$/i.test(args[0] ?? '')) return { lines: [{ text: "query session n'est pas simulé ici. Essayez query user.", type: 'info' }], newState, status: 0 };
      return { ...runQueryUser(newState), newState };

    case 'takeown': {
      if (env !== 'windows') return null;
      const named = args.findIndex((a) => /^\/f$/i.test(a));
      const fileArg = named < 0 ? undefined : args[named + 1];
      if (named < 0 && args[0] && !args[0].startsWith('/')) return { lines: [{ text: `ERROR: Invalid argument/option - '${args[0]}'.\nType "TAKEOWN /?" for usage.`, type: 'error' }], newState, status: 1 };
      if (!fileArg) return { lines: [{ text: 'ERROR: Invalid syntax. Mandatory option /F missing.\nType "TAKEOWN /?" for usage.', type: 'error' }], newState, status: 1 };
      if (!nodeAt(newState.root, deps.resolve(newState, fileArg))) return { lines: [{ text: 'ERROR: The system cannot find the file specified.', type: 'error' }], newState, status: 1 };
      if (newState.standardAccount && nodeAt(newState.root, deps.resolve(newState, fileArg))?.owner !== newState.user) return { lines: [{ text: 'ERROR: Access is denied.', type: 'error' }], newState, status: 1 };
      return { lines: [{ text: `SUCCESS: The file (or folder): "${fileArg}" now owned by "${newState.user}".`, type: 'success' }], newState };
    }

    // ── jobs equivalents ──────────────────────────────────────────────────────
    case 'get-job':
    case 'receive-job':
    case 'stop-job':
    case 'start-job':
      return {
        lines: [
          { text: 'Id     Name            PSJobTypeName   State         HasMoreData', type: 'output' },
          { text: '--     ----            -------------   -----         -----------', type: 'output' },
          { text: '(aucun job actif dans ce terminal simulé)', type: 'info' },
        ],
        newState,
      };

    // ── macOS-specific ────────────────────────────────────────────────────────
    case 'open': {
      if (!args.length) return { lines: [{ text: 'open: missing argument', type: 'error' }], newState };
      const target = args[args.length - 1];
      return { lines: [{ text: `Ouverture de '${target}'…`, type: 'success' }, { text: 'Ce terminal d\'entraînement n\'ouvre pas de fenêtre : pour lire un fichier ici, utilisez `cat` ; pour voir un dossier, `ls`.', type: 'info' }], newState };
    }

    case 'pbcopy':
      if (env !== 'macos') return null;
      return { lines: [{ text: '[contenu copié dans le presse-papiers]', type: 'success' }], newState };

    case 'pbpaste':
      if (env !== 'macos') return null;
      return { lines: [{ text: '[contenu du presse-papiers]', type: 'output' }], newState };

    case 'winget': {
      if (env !== 'windows') return null;
      const { state: after, ...result } = runWinget(newState, args);
      return { ...result, newState: after };
    }

    default:
      return null;
  }
}

export const WINDOWS_COMMANDS = new Set([
  'get-location', 'gl', 'set-location', 'sl',
  'get-childitem', 'gci', 'dir',
  'get-content', 'gc', 'ac',
  'get-item', 'gi',
  'start-process', 'saps', 'start',
  'new-item', 'ni',
  'copy-item', 'cpi', 'copy',
  'move-item', 'mi', 'move',
  'rename-item', 'ren', 'rni', 'cd..', 'cd\\',
  'remove-item', 'ri', 'del', 'erase',
  'write-host', 'write-output',
  'get-process', 'gps',
  'stop-process', 'spps', 'taskkill',
  'select-string', 'sls',
  'clear-host', 'cls',
  'md',
  'get-acl', 'icacls', 'takeown', 'get-filehash', 'get-netfirewallprofile', 'set-netfirewallprofile',
  'get-netadapter', 'disable-netadapter', 'enable-netadapter', 'get-netipaddress', 'get-netipconfiguration', 'get-netfirewallrule', 'new-netfirewallrule', 'set-netfirewallrule', 'enable-netfirewallrule', 'disable-netfirewallrule', 'remove-netfirewallrule',
  ...SERVICE_CMDLETS, ...ACCOUNT_CMDLETS,
  'get-computerinfo', 'systeminfo', 'net', 'net.exe', 'sc.exe', 'gin', 'get-uptime', 'test-connection', 'test-netconnection', 'tnc',
  'get-psdrive', 'gdr', 'compress-archive', 'expand-archive',
  'get-nettcpconnection', 'get-winevent', 'format-hex', 'fhx', 'netstat', 'quser', 'query',
  'get-job', 'receive-job', 'stop-job', 'start-job',
  'open', 'pbcopy', 'pbpaste', 'winget',
]);
