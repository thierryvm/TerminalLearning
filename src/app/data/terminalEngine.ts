// Types are defined in ./commands/types.ts and re-exported here for backward compatibility.
import type { TerminalEnv, FileNode, DirectoryNode, FSNode, GitCommit, GitState, TerminalState, CommandOutput, OutputLine, OutputPart } from './commands/types';
export type { TerminalEnv, FileNode, DirectoryNode, FSNode, GitCommit, GitState, TerminalState, CommandOutput, OutputLine };

// ─── Command module handlers ──────────────────────────────────────────────────
import { handleGit } from './commands/git';
import { handleNetwork } from './commands/network';
import type { NetworkIO, SaveDownload } from './commands/network';
import { fingerprintLine, keygenOptions, keygenType, sshKeygen } from './commands/sshKeygen';
import { handleAiHelp } from './commands/ai';
import { cmdEnv, handleEnv } from './commands/env';
import { nodeAt } from './commands/gitTree';
import { fileAccess, handleWindows } from './commands/windows';
import { GET_CHILD_ITEM, parsePsArgs, psNotSimulated } from './commands/psParams';
import type { PsCmdlet } from './commands/psParams';
import { GET_UNIQUE, GROUP_OBJECT, SORT_OBJECT, helpNote, psGetUnique, psGroupLines, psSortLines, runCut, runDiff, runSort, runUniq, runWc } from './commands/textTools';
import { compareLines, compareTable, psWhereObject } from './commands/psFilters';
import type { ReadText } from './commands/textTools';
import { runSshd } from './commands/sshd';
import { runGetFileHashValue, runPsBase64 } from './commands/psCrypto';
import { runBase64, runSha256sum, runShasum } from './commands/encoding';
import { runFind, runXargs } from './commands/find';
import { runHistory } from './commands/history';
import { runId } from './commands/identity';
import { applyChmod, ownerCanExecute } from './commands/modeBits';
import { expandGlob } from './commands/glob';
import type { FindDeps } from './commands/find';
import { parseCommandLine, isPlainCommand, isNullDevice, stripComment } from './commands/shellSyntax';
import type { Stage, Fd } from './commands/shellSyntax';
import { UNIX_DEFAULT_PATH, varsForEnv } from './commands/shellVars';
import { strftime } from './commands/dateFormat';
import { cmdKill, cmdKillall, processRunning, psRows, stopProcess } from './commands/processes';
import type { WindowsCmdDeps } from './commands/windows';

// ─── Initial Filesystem ───────────────────────────────────────────────────────

function makeFile(content: string, permissions = '-rw-r--r--', owner = 'user'): FileNode {
  return {
    type: 'file',
    content,
    permissions,
    owner,
    group: owner,
    size: content.length,
  };
}

function makeDir(
  children: Record<string, FSNode>,
  permissions = 'drwxr-xr-x',
  owner = 'user'
): DirectoryNode {
  return { type: 'directory', children, permissions, owner, group: owner };
}

export function createInitialState(): TerminalState {
  const root: DirectoryNode = makeDir(
    {
      home: makeDir(
        {
          user: makeDir({
            documents: makeDir({
              'notes.txt': makeFile(
                'Mes notes importantes\nTâches du jour:\n1. Apprendre les commandes bash\n2. Pratiquer la navigation\n3. Maîtriser les permissions\nFin du fichier'
              ),
              'rapport.md': makeFile(
                '# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.'
              ),
            }),
            downloads: makeDir({}),
            projets: makeDir({
              'script.sh': makeFile(
                '#!/bin/bash\necho "Bonjour le monde !"\necho "Ce script fonctionne !"',
                '-rwxr-xr-x'
              ),
              'README.md': makeFile(
                '# Mes Projets\n\nBienvenue dans mon répertoire de projets.\n\n## Projets actuels\n- script.sh : Script de démonstration'
              ),
              '.env': makeFile(
                '# Variables d\'environnement du projet\n# NE JAMAIS committer ce fichier !\nDB_HOST=localhost\nDB_PORT=5432\nDB_NAME=myapp\nDB_USER=admin\nDB_PASSWORD=EXAMPLE_PASSWORD_NOT_REAL\nAPI_KEY=EXAMPLE_API_KEY_NOT_REAL\nNODE_ENV=development'
              ),
            }),
            '.bashrc': makeFile(
              '# Configuration Bash\nalias ll="ls -la"\nalias la="ls -a"\nexport PATH=$PATH:/usr/local/bin\nexport EDITOR=nano'
            ),
            '.zshrc': makeFile(
              '# Configuration Zsh (Oh My Zsh)\nexport ZSH="$HOME/.oh-my-zsh"\nZSH_THEME="robbyrussell"\nplugins=(git node npm)\nalias ll="ls -la"\nalias la="ls -a"\nexport PATH=$PATH:/usr/local/bin'
            ),
            '.profile': makeFile(
              '# ~/.profile\n# Chargé lors de la connexion\nif [ -f ~/.bashrc ]; then\n  . ~/.bashrc\nfi'
            ),
          }),
        },
        'drwxr-xr-x',
        'root'
      ),
      tmp: makeDir({}, 'drwxrwxrwt', 'root'),
    },
    'drwxr-xr-x',
    'root'
  );

  return {
    root,
    cwd: ['home', 'user'],
    commandHistory: [],
    user: 'user',
    hostname: 'terminal-lab',
    envVars: {
      PATH: UNIX_DEFAULT_PATH,
      HOME: '/home/user',
      USER: 'user',
      SHELL: '/bin/bash',
      TERM: 'xterm-256color',
      LANG: 'en_US.UTF-8',
      EDITOR: 'nano',
    },
  };
}

// ─── Filesystem Helpers ───────────────────────────────────────────────────────

const getNode = nodeAt;


/** True while a command runs in the Windows environment (see processCommand). */
let windowsPaths = false;

/**
 * PowerShell accepts `\` as a separator and drive paths:
 * `documents\notes.txt`, `.\script.ps1`, `C:\Users\user\projets` (= /home/user/projets).
 */
function fromWindowsPath(input: string): string {
  const path = input.replace(/\\/g, '/');
  const drive = path.match(/^[A-Za-z]:(\/.*)?$/);
  return drive ? drive[1] ?? '/' : path;
}

/** The simulated /home is shown as C:\Users on Windows (see displayPathForEnv). */
function windowsName(parentPath: string[], name: string, windows: boolean): string {
  return windows && parentPath.length === 0 && name === 'home' ? 'Users' : name;
}

function resolvePath(state: TerminalState, rawInput: string): string[] {
  const path = resolveSegments(state, windowsPaths ? fromWindowsPath(rawInput) : rawInput);
  // `C:\Users`, `\Users` or `Users` from `C:\` all mean the simulated /home.
  if (windowsPaths && path[0]?.toLowerCase() === 'users') path[0] = 'home';
  return path;
}

function resolveSegments(state: TerminalState, input: string): string[] {
  if (!input || input === '~') return ['home', 'user'];
  // `.` and `..` are resolved the same way whatever the start: `cd /home/user/..`
  // and `cd ~/../user` work in bash, not only relative paths.
  let base: string[];
  let rest: string;
  if (input.startsWith('~/')) {
    base = ['home', 'user'];
    rest = input.slice(2);
  } else if (input.startsWith('/')) {
    base = [];
    rest = input;
  } else {
    base = [...state.cwd];
    rest = input;
  }
  for (const seg of rest.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (base.length > 0) base.pop();
    } else {
      base.push(seg);
    }
  }
  return base;
}

function displayPath(cwd: string[]): string {
  if (cwd.length >= 2 && cwd[0] === 'home' && cwd[1] === 'user') {
    const rest = cwd.slice(2);
    return rest.length === 0 ? '~' : '~/' + rest.join('/');
  }
  return '/' + cwd.join('/');
}

/**
 * Returns the current path formatted for the target environment.
 * Windows: C:\Users\user\Documents style
 * Linux/macOS: ~/documents style
 */
export function displayPathForEnv(cwd: string[], env: TerminalEnv = 'linux'): string {
  if (env === 'windows') {
    // The simulated /home is C:\Users on Windows (so /home/user is C:\Users\user).
    const parts = cwd[0] === 'home' ? ['Users', ...cwd.slice(1)] : cwd;
    return 'C:\\' + parts.join('\\');
  }
  return displayPath(cwd);
}

export function getPrompt(state: TerminalState, env: TerminalEnv = 'linux'): string {
  if (env === 'windows') {
    return `PS ${displayPathForEnv(state.cwd, 'windows')}>`;
  }
  if (env === 'macos') {
    const path = displayPath(state.cwd);
    return `${state.user}@${state.hostname} ${path} %`;
  }
  return `${state.user}@${state.hostname}:${displayPath(state.cwd)}$`;
}

// ─── Tab Completion ───────────────────────────────────────────────────────────

const COMPLETION_COMMANDS = [
  'pwd', 'ls', 'cd', 'mkdir', 'touch', 'cat', 'echo', 'rm', 'cp', 'mv',
  'grep', 'head', 'tail', 'wc', 'chmod', 'whoami', 'id', 'hostname', 'date',
  'uname', 'history', 'ps', 'kill', 'clear', 'help', 'man', 'exit', 'base64', 'sha256sum', 'shasum',
  'about', 'hall-of-fame',
  'export', 'env', 'printenv', 'source', 'crontab',
  'chown', 'chgrp', 'sudo', 'top', 'htop', 'jobs', 'fg', 'bg', 'tee',
  'git',
];

/**
 * Returns possible completions for the current input.
 * - No space: completes command names
 * - With space: completes filesystem paths (relative or absolute)
 */
export function getTabCompletions(input: string, state: TerminalState, env: TerminalEnv = 'linux'): string[] {
  const firstSpaceIdx = input.indexOf(' ');

  // No space yet → complete the command name
  if (firstSpaceIdx === -1) {
    return COMPLETION_COMMANDS.filter((c) => c.startsWith(input));
  }

  // Has space → complete a path argument (use last token as the partial path)
  const lastSpaceIdx = input.lastIndexOf(' ');
  const inputPrefix = input.slice(0, lastSpaceIdx + 1); // "cmd " or "cmd arg1 "
  const partial = input.slice(lastSpaceIdx + 1);        // partial path to complete

  let parentPath: string[];
  let namePrefix: string;
  let pathPrefix: string;

  // PowerShell also separates with `\` (`documents\n` → `documents\notes.txt`).
  const slashIdx = env === 'windows'
    ? Math.max(partial.lastIndexOf('/'), partial.lastIndexOf('\\'))
    : partial.lastIndexOf('/');
  const separator = slashIdx >= 0 ? partial[slashIdx] : '/';

  if (slashIdx >= 0) {
    pathPrefix = partial.slice(0, slashIdx + 1); // e.g. "documents/"
    namePrefix = partial.slice(slashIdx + 1);    // e.g. "n"
    const dirPart = pathPrefix.length > 1 ? pathPrefix.slice(0, -1) : '/';
    const wasWindows = windowsPaths;
    windowsPaths = env === 'windows';
    try {
      parentPath = resolvePath(state, dirPart);
    } finally {
      windowsPaths = wasWindows;
    }
  } else {
    pathPrefix = '';
    namePrefix = partial;
    parentPath = state.cwd;
  }

  const parentNode = getNode(state.root, parentPath);
  if (!parentNode || parentNode.type !== 'directory') return [];

  const shown = (name: string) => windowsName(parentPath, name, env === 'windows');
  const matches = Object.keys(parentNode.children).filter((n) => shown(n).startsWith(namePrefix));

  return matches.map((name) => {
    const node = (parentNode as DirectoryNode).children[name];
    const suffix = node.type === 'directory' ? separator : '';
    return inputPrefix + pathPrefix + shown(name) + suffix;
  });
}

/** Maximum number of filesystem nodes allowed in a single clone operation. */
const MAX_FS_NODES = 10_000;

/**
 * Recursively clones a filesystem node (file or directory).
 * Throws if the node count exceeds MAX_FS_NODES, guarding against CPU spikes
 * from pathologically large simulated filesystems.
 */
function cloneFSNode(node: FSNode, counter: { n: number }): FSNode {
  if (++counter.n > MAX_FS_NODES) {
    throw new Error('Filesystem too large to clone safely');
  }
  if (node.type === 'file') {
    return { ...node };
  }
  return {
    type: 'directory',
    permissions: node.permissions,
    owner: node.owner,
    group: node.group,
    children: Object.fromEntries(
      Object.entries(node.children).map(([k, v]) => [k, cloneFSNode(v, counter)])
    ),
  };
}

/**
 * Deep-clones the virtual filesystem root.
 * Includes a node-count guard to prevent CPU spikes from pathologically large
 * simulated filesystems (defensive measure — the curriculum FS is always small).
 */
function deepCloneRoot(root: DirectoryNode): DirectoryNode {
  return cloneFSNode(root, { n: 0 }) as DirectoryNode;
}

// ─── Argument Parser ──────────────────────────────────────────────────────────

/**
 * Splits a command line into words, removing quotes. With `expand`, variables
 * are replaced as the shell does it, outside single quotes only: `$env:NAME`
 * (any case), `$HOME` and `$PWD` under PowerShell; `$NAME`, `${NAME}`, `$1`…`$9`,
 * a leading `~` and `\$` (a literal dollar) under bash and zsh. An unset bash
 * variable expands to nothing.
 */
type Expansion = { vars: Record<string, string>; env: TerminalEnv; glob?: (word: string, meta: boolean[]) => string[] };

function parseArgs(input: string, expand?: Expansion): string[] {
  const result: string[] = [];
  let current = '';
  // One flag per character of `current`: true for a wildcard typed without quotes or backslash.
  let meta: boolean[] = [];
  const add = (text: string, active = false) => {
    current += text;
    for (let k = 0; k < text.length; k++) meta.push(active);
  };
  const pushWord = () => {
    const matches = expand?.glob && meta.some(Boolean) ? expand.glob(current, meta) : [];
    if (matches.length) result.push(...matches);
    else result.push(current);
    current = '';
    meta = [];
  };
  // `""` is an empty argument (`ssh-keygen -N ""`); an unquoted empty expansion is not.
  let quoted = false;
  let inQuote = false;
  let quoteChar = '';
  const windows = expand?.env === 'windows';
  const variable = windows
    // `$HOME` and `$PWD` are PowerShell automatic variables: USERPROFILE and the current folder.
    ? /^\$(?:env:([A-Za-z_][A-Za-z0-9_]*)|(home|pwd)(?![A-Za-z0-9_:]))/i
    // `$1`…`$9` are the (empty) positional parameters of an interactive shell.
    : /^\$(?:\{([A-Za-z_][A-Za-z0-9_]*)\}|([A-Za-z_][A-Za-z0-9_]*)|([1-9]))/;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const literal = inQuote && quoteChar === "'";
    if (expand && !windows && !literal && ch === '\\' && input[i + 1] === '$') {
      add('$');
      i++;
      continue;
    }
    // Outside quotes, bash drops a backslash and keeps the next character as typed (`find . -exec cat {} \;`,
    // `\(`, `\*`); inside double quotes, only before $ ` " and \. PowerShell's escape is the backtick:
    // there a backslash separates folders.
    if (expand && !windows && ch === '\\' && i + 1 < input.length && (!inQuote || (quoteChar === '"' && '`"\\'.includes(input[i + 1])))) {
      add(input[i + 1]);
      if (!inQuote) quoted = true;
      i++;
      continue;
    }
    // `~` at the start of an unquoted word is the home folder (`echo ~/documents`).
    if (expand && !windows && !inQuote && ch === '~' && !current && !quoted && /^(?:$|[/\s])/.test(input.slice(i + 1, i + 2))) {
      add(capValue(Object.prototype.hasOwnProperty.call(expand.vars, 'HOME') ? expand.vars.HOME : '/home/user'));
      continue;
    }
    if (expand && ch === '$' && !literal) {
      const m = variable.exec(input.slice(i));
      if (m) {
        const name = windows
          ? (m[2] ? (m[2].toLowerCase() === 'home' ? 'USERPROFILE' : 'PWD') : m[1])
          : m[1] ?? m[2] ?? m[3];
        const key = windows ? envKey(expand.vars, name) : name;
        add(Object.prototype.hasOwnProperty.call(expand.vars, key) ? capValue(expand.vars[key]) : '');
        i += m[0].length - 1;
        continue;
      }
    }
    if (inQuote) {
      if (ch === quoteChar) inQuote = false;
      else add(ch);
    } else if (ch === '"' || ch === "'") {
      inQuote = true;
      quoted = true;
      quoteChar = ch;
    } else if (ch === ' ' || ch === '\t') {
      if (current || quoted) { pushWord(); quoted = false; }
    } else {
      add(ch, ch === '*' || ch === '?' || ch === '[');
    }
  }
  if (current || quoted) pushWord();
  return result;
}

// ─── Format Helpers ───────────────────────────────────────────────────────────

function formatLongEntry(name: string, node: FSNode): string {
  const perm = node.permissions;
  const owner = node.owner;
  const group = node.group;
  // Bytes on disk, computed from the content (the stored `size` is not kept up to date on edits).
  const size = node.type === 'file' ? String(textCounts(node.content).bytes).padStart(6) : '  4096';
  const date = 'Mar 30 10:00';
  const links = node.type === 'directory' ? ' 2' : ' 1';
  return `${perm}${links} ${owner} ${group} ${size} ${date} ${name}`;
}

// ─── Command Handlers ─────────────────────────────────────────────────────────

/** The absolute path, as `pwd` prints it (the prompt shortens it to `~`, pwd never does). */
function absolutePath(cwd: string[], env: TerminalEnv): string {
  return env === 'windows' ? displayPathForEnv(cwd, env) : '/' + cwd.join('/');
}

function cmdPwd(state: TerminalState, env: TerminalEnv = 'linux'): OutputLine[] {
  return [{ text: absolutePath(state.cwd, env), type: 'output' }];
}

/** Long options of GNU ls the simulator knows, as their one-letter form. */
const LS_LONG_OPTIONS: Record<string, string> = {
  '--all': 'a', '--almost-all': 'A', '--directory': 'd', '--reverse': 'r', '--classify': 'F',
};

/** `ls` arguments as GNU ls reads them: bundled letters (`-la`), long names, and `--` before operands. */
function lsArgs(args: string[]): { opts: Set<string>; paths: string[] } {
  const opts = new Set<string>();
  const paths: string[] = [];
  let operandsOnly = false;
  for (const a of args) {
    if (operandsOnly || a === '-' || !a.startsWith('-')) paths.push(a);
    else if (a === '--') operandsOnly = true;
    else if (a.startsWith('--')) {
      if (Object.prototype.hasOwnProperty.call(LS_LONG_OPTIONS, a)) opts.add(LS_LONG_OPTIONS[a]);
    } else for (const c of a.slice(1)) opts.add(c);
  }
  return { opts, paths };
}

/** A name as `ls -F` marks it: `/` for a folder, `*` for an executable file. */
function lsClassify(name: string, node: FSNode, opts: Set<string>): string {
  if (!opts.has('F')) return name;
  if (node.type === 'directory') return `${name}/`;
  return ownerCanExecute(node.permissions) ? `${name}*` : name;
}

/** How a terminal colours a name in `ls`: folders in bold blue, executable files in bold green. */
function nameStyle(node: FSNode): OutputPart['style'] {
  if (node.type === 'directory') return 'directory';
  return ownerCanExecute(node.permissions) ? 'executable' : undefined;
}

/** A name as `ls` shows it: the name coloured, then the `-F` mark (`/`, `*`) uncoloured, as GNU ls does. */
function lsName(name: string, node: FSNode, opts: Set<string>, mark = true): OutputPart[] {
  const suffix = mark ? lsClassify(name, node, opts).slice(name.length) : '';
  return suffix ? [{ text: name, style: nameStyle(node) }, { text: suffix }] : [{ text: name, style: nameStyle(node) }];
}

/**
 * One line of output made of pieces. The colours are kept only on the screen:
 * into a pipe or a file a real `ls --color=auto` writes plain text.
 */
function partsLine(parts: OutputPart[]): OutputLine {
  const line: OutputLine = { text: parts.map((p) => p.text).join(''), type: 'output' };
  if (stdoutIsTerminal && parts.some((p) => p.style)) line.parts = parts;
  return line;
}

/** Names side by side, two spaces apart, as `ls` prints them on a terminal. */
const joinNames = (names: OutputPart[][]): OutputPart[] =>
  names.flatMap((n, i) => (i === 0 ? n : [{ text: '  ' }, ...n]));

function cmdLs(state: TerminalState, args: string[]): OutputLine[] {
  const { opts, paths } = lsArgs(args);
  const longFormat = opts.has('l');
  const dirsAsFiles = opts.has('d');

  if (paths.length <= 1 && !dirsAsFiles) {
    const targetPath = paths[0] ? resolvePath(state, paths[0]) : state.cwd;
    const node = getNode(state.root, targetPath);
    if (!node) return [{ text: `ls: cannot access '${paths[0]}': No such file or directory`, type: 'error' }];
    if (node.type === 'file') return listFiles([[paths[0] || '', node]], opts);
    return listDirectory(node, targetPath, opts);
  }

  // Several operands (often from a wildcard: `ls documents/*`), as GNU ls prints them
  // (captured on Ubuntu, 2 October 2026): errors first, then the files together,
  // then each folder under a "name:" header, separated by blank lines.
  const errors: OutputLine[] = [];
  const files: [string, FSNode][] = [];
  const dirs: [string, DirectoryNode, string[]][] = [];
  for (const p of paths.length ? paths : ['.']) {
    const target = resolvePath(state, p);
    const node = getNode(state.root, target);
    if (!node) errors.push({ text: `ls: cannot access '${p}': No such file or directory`, type: 'error' });
    else if (node.type === 'file' || dirsAsFiles) files.push([p, node]);
    else dirs.push([p, node, target]);
  }
  const byName = <T,>(a: [string, ...T[]], b: [string, ...T[]]) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  files.sort(byName);
  dirs.sort(byName);
  if (opts.has('r')) { files.reverse(); dirs.reverse(); }
  const out: OutputLine[] = [...errors];
  let printed = false;
  if (files.length) { out.push(...listFiles(files, opts)); printed = true; }
  for (const [name, node, target] of dirs) {
    if (printed) out.push({ text: '', type: 'output' });
    out.push({ text: `${name}:`, type: 'output' });
    out.push(...listDirectory(node, target, opts).filter((l) => l.text !== '' || longFormat));
    printed = true;
  }
  return out;
}

/** Files named on the command line: together on one line in a terminal, one per line otherwise. */
function listFiles(files: [string, FSNode][], opts: Set<string>): OutputLine[] {
  if (opts.has('l')) return files.map(([name, n]) => partsLine([{ text: formatLongEntry('', n) }, ...lsName(name, n, opts)]));
  const names = files.map(([name, n]) => lsName(name, n, opts));
  if (!stdoutIsTerminal || opts.has('1')) return names.map(partsLine);
  return [partsLine(joinNames(names))];
}

/** The contents of one folder, as `ls` lists it. */
function listDirectory(node: DirectoryNode, targetPath: string[], opts: Set<string>): OutputLine[] {
  // `-a` adds the hidden files and `.` and `..`; `-A` only the hidden files.
  const showAll = opts.has('a');
  const showHidden = showAll || opts.has('A');
  const longFormat = opts.has('l');

  // Like `ls` in the C locale: one alphabetical list, hidden files first, no directories-first.
  const entries = Object.entries(node.children)
    .map(([name, child]): [string, FSNode] => [windowsName(targetPath, name, windowsPaths), child])
    .filter(([name]) => showHidden || !name.startsWith('.'))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  if (showAll) {
    entries.unshift(['.', node], ['..', node]);
  }
  if (opts.has('r')) entries.reverse();

  // `-F` marks directories with `/` and executables with `*`; plain `ls` marks nothing.
  const shown = (name: string, n: FSNode) => lsName(name, n, opts, name !== '.' && name !== '..');
  if (!longFormat) {
    const names = entries.map(([name, n]) => shown(name, n));
    // Into a pipe or a file, a real `ls` writes one plain name per line
    // (that is what `ls | wc -l` counts); `-1` asks for it on screen too.
    if (!stdoutIsTerminal || opts.has('1')) return names.map(partsLine);
    return [partsLine(joinNames(names))];
  }

  const lines: OutputLine[] = [{ text: `total ${entries.length}`, type: 'output' }];
  for (const [name, n] of entries) {
    lines.push(partsLine([{ text: formatLongEntry('', n) }, ...shown(name, n)]));
  }
  return lines;
}

/** `*.md`, `?ote*` against a name, case-insensitive, as PowerShell wildcards. */
const psWildcard = (pattern: string) =>
  new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`, 'i');

/** One row of Get-ChildItem's table; every date is the one `ls -l` shows (30 March, 10:00). */
function childItemRow(name: string, node: FSNode, hidden: boolean): string {
  const mode = node.type === 'directory' ? `d--${hidden ? 'h' : '-'}-` : `-a-${hidden ? 'h' : '-'}-`;
  const length = node.type === 'file' ? String(new TextEncoder().encode(node.content).length) : '';
  return `${mode.padEnd(16)}${'3/30/2026 10:00 AM'.padStart(18)}${length.padStart(15)} ${name}`;
}

/**
 * Get-ChildItem (and its aliases `ls`, `dir`, `gci` under PowerShell), as
 * PowerShell 7.6 prints it (checked on 1 October 2026, en-US): a table per
 * directory under `Directory: C:\…`, folders first, then files, each sorted
 * by name. Only `.git` is hidden (git marks it so on Windows); a name that
 * starts with a dot is an ordinary file. Into a cmdlet that does not format
 * (see stdoutIsFormatted), one name per line, so `Get-ChildItem |
 * Measure-Object` counts the items as PowerShell does.
 */
function cmdChildItem(state: TerminalState, args: string[]): OutputLine[] {
  const fail = (text: string): OutputLine[] => [{ text: `Get-ChildItem: ${text}`, type: 'error' }];
  const parsed = parsePsArgs(GET_CHILD_ITEM, args);
  if (!('switches' in parsed)) return [parsed];
  const { switches: set, values } = parsed;
  if (values.Depth !== undefined && !/^\d+$/.test(values.Depth)) {
    return fail(`Cannot bind parameter 'Depth'. Cannot convert value "${values.Depth}" to type "System.UInt32". Error: "The input string '${values.Depth}' was not in a correct format."`);
  }
  const skipped = psNotSimulated(GET_CHILD_ITEM, parsed, ['Include', 'Exclude', 'Attributes', 'ReadOnly', 'System', 'FollowSymlink']);
  if (skipped) return skipped;

  let typedPath: string | undefined = values.Path ?? values.LiteralPath;
  let filter = values.Filter;
  // A wildcard in the last segment filters that folder: `Get-ChildItem *.md`.
  if (typedPath !== undefined && values.LiteralPath === undefined && /[*?]/.test(typedPath)) {
    const cut = Math.max(typedPath.lastIndexOf('/'), typedPath.lastIndexOf('\\'));
    filter = typedPath.slice(cut + 1);
    typedPath = cut >= 0 ? typedPath.slice(0, cut) || '/' : undefined;
  }
  const basePath = typedPath !== undefined ? resolvePath(state, typedPath) : state.cwd;
  const base = getNode(state.root, basePath);
  if (!base) return fail(`Cannot find path '${displayPathForEnv(basePath, 'windows')}' because it does not exist.`);

  const recurse = set.has('Recurse') || values.Depth !== undefined;
  const depth = values.Depth !== undefined ? Number(values.Depth) : Infinity;
  const matchesFilter = filter ? psWildcard(filter) : null;
  const shown = (name: string, node: FSNode, hidden: boolean) =>
    (set.has('Hidden') ? hidden : set.has('Force') || !hidden)
    && !(set.has('Directory') && node.type !== 'directory')
    && !(set.has('File') && node.type !== 'file')
    && (!matchesFilter || matchesFilter.test(name));

  // Each folder listed: its items, then each sub-folder in turn.
  type Item = { key: string; name: string; node: FSNode; hidden: boolean };
  const byName = (a: string, b: string) => {
    const x = a.toLowerCase();
    const y = b.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  };
  const groups: { path: string[]; items: Item[] }[] = [];
  const walk = (path: string[], dir: DirectoryNode, level: number) => {
    const children = Object.entries(dir.children)
      .map(([key, node]): Item => ({ key, name: windowsName(path, key, true), node, hidden: key === '.git' }))
      .sort((a, b) => (a.node.type === b.node.type ? byName(a.name, b.name) : a.node.type === 'directory' ? -1 : 1));
    groups.push({ path, items: children.filter((c) => shown(c.name, c.node, c.hidden)) });
    if (!recurse || level >= depth) return;
    for (const c of children) {
      if (c.node.type === 'directory' && (!c.hidden || set.has('Force') || set.has('Hidden'))) walk([...path, c.key], c.node, level + 1);
    }
  };
  if (base.type === 'file') {
    const key = basePath[basePath.length - 1];
    groups.push({ path: basePath.slice(0, -1), items: [{ key, name: key, node: base, hidden: false }] });
  } else {
    walk(basePath, base, 0);
  }

  const relative = (path: string[], name: string) => [...path.slice(basePath.length), name].join('\\');
  if (set.has('Name') || !stdoutIsFormatted) {
    return groups.flatMap((g) => g.items.map(({ name }) => ({
      text: set.has('Name') && base.type === 'directory' ? relative(g.path, name) : name,
      type: 'output' as const,
    })));
  }
  const lines: OutputLine[] = [];
  for (const g of groups) {
    if (!g.items.length) continue;
    lines.push(
      { text: '', type: 'output' },
      { text: `    Directory: ${displayPathForEnv(g.path, 'windows')}`, type: 'output' },
      { text: '', type: 'output' },
      { text: 'Mode                 LastWriteTime         Length Name', type: 'output' },
      { text: '----                 -------------         ------ ----', type: 'output' },
      // PowerShell 7 puts a folder's name on a blue background ($PSStyle.FileInfo.Directory).
      ...g.items.map(({ name, node, hidden }) => partsLine([
        { text: childItemRow('', node, hidden) },
        { text: name, style: node.type === 'directory' ? 'directory' : undefined },
      ])),
    );
  }
  if (lines.length) lines.push({ text: '', type: 'output' });
  return lines;
}

function cmdCd(state: TerminalState, args: string[], env: TerminalEnv = 'linux'): { lines: OutputLine[]; newCwd?: string[] } {
  // `cd d*` with two matches: bash refuses and stays where it is.
  if (env !== 'windows' && args.length > 1) return { lines: [{ text: 'bash: cd: too many arguments', type: 'error' }] };
  const target = args[0];
  if (target === '-') {
    // `cd -` returns to $OLDPWD; bash prints where it lands. PowerShell 6.2+ (the
    // simulated 7.x) goes back in its location history silently; 5.1 did not have it.
    if (!state.previousCwd) {
      return { lines: env === 'windows' ? [] : [{ text: 'bash: cd: OLDPWD not set', type: 'error' }] };
    }
    const lines: OutputLine[] = env === 'windows' ? [] : [{ text: absolutePath(state.previousCwd, env), type: 'output' }];
    return { lines, newCwd: state.previousCwd };
  }
  if (!target || target === '~') {
    return { lines: [], newCwd: ['home', 'user'] };
  }
  const resolved = resolvePath(state, target);
  const node = getNode(state.root, resolved);
  if (!node) {
    return {
      lines: [{ text: `cd: ${target}: No such file or directory`, type: 'error' }],
    };
  }
  if (node.type !== 'directory') {
    return { lines: [{ text: `cd: ${target}: Not a directory`, type: 'error' }] };
  }
  return { lines: [], newCwd: resolved };
}

/** `env`: refuses to create inside a folder of another account (not checked without it, e.g. PowerShell's own cmdlets). */
function cmdMkdir(state: TerminalState, args: string[], env?: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  const flags = args.filter((a) => a.startsWith('-'));
  const paths = args.filter((a) => !a.startsWith('-'));
  const makeParents = flags.some((f) => f.includes('p'));

  if (!paths.length) return { lines: [{ text: 'mkdir: missing operand', type: 'error' }] };

  const newRoot = deepCloneRoot(state.root);
  // Like GNU mkdir, a folder that cannot be made does not stop the others (`mkdir new documents`).
  const errors: OutputLine[] = [];

  for (const p of paths) {
    const resolved = resolvePath(state, p);
    // `/` (or `/..`) is the root, which always exists: without this the code
    // below would create a folder named `undefined`.
    if (resolved.length === 0) {
      if (!makeParents) errors.push({ text: `mkdir: cannot create directory ‘${p}’: File exists`, type: 'error' });
      continue;
    }
    if (makeParents) {
      let cur: DirectoryNode = newRoot;
      let refused = false;
      for (const seg of resolved) {
        if (!cur.children[seg]) {
          if (env && writeRefused(state, cur, env)) { refused = true; break; }
          cur.children[seg] = makeDir({});
        }
        const next = cur.children[seg];
        if (next.type !== 'directory') {
          return { lines: [{ text: `mkdir: cannot create directory ‘${p}’: Not a directory`, type: 'error' }] };
        }
        cur = next;
      }
      if (refused) errors.push({ text: `mkdir: cannot create directory ‘${p}’: Permission denied`, type: 'error' });
    } else {
      const parentPath = resolved.slice(0, -1);
      const name = resolved[resolved.length - 1];
      // PowerShell's mkdir (New-Item -ItemType Directory) creates missing parents.
      if (windowsPaths) {
        let cur: DirectoryNode = newRoot;
        for (const seg of parentPath) {
          if (!cur.children[seg]) cur.children[seg] = makeDir({});
          const next = cur.children[seg];
          if (next.type !== 'directory') break;
          cur = next;
        }
      }
      const parent = getNode(newRoot, parentPath) as DirectoryNode;
      if (!parent || parent.type !== 'directory') {
        errors.push({ text: `mkdir: cannot create directory ‘${p}’: No such file or directory`, type: 'error' });
        continue;
      }
      if (parent.children[name]) {
        errors.push({ text: `mkdir: cannot create directory ‘${p}’: File exists`, type: 'error' });
        continue;
      }
      if (env && writeRefused(state, parent, env)) {
        errors.push({ text: `mkdir: cannot create directory ‘${p}’: Permission denied`, type: 'error' });
        continue;
      }
      parent.children[name] = makeDir({});
    }
  }
  return { lines: errors, newRoot };
}

function cmdTouch(state: TerminalState, args: string[], env?: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  if (!args.length) return { lines: [{ text: 'touch: missing file operand', type: 'error' }] };
  const newRoot = deepCloneRoot(state.root);

  for (const p of args) {
    const resolved = resolvePath(state, p);
    // The root exists already and belongs to root: GNU touch run by a user says so.
    if (resolved.length === 0) {
      return { lines: [{ text: `touch: setting times of '${p}': Permission denied`, type: 'error' }] };
    }
    const parentPath = resolved.slice(0, -1);
    const name = resolved[resolved.length - 1];
    const parent = getNode(newRoot, parentPath) as DirectoryNode;
    if (!parent || parent.type !== 'directory') {
      return { lines: [{ text: `touch: cannot touch '${p}': No such file or directory`, type: 'error' }] };
    }
    if (!parent.children[name]) {
      if (env && writeRefused(state, parent, env)) {
        return { lines: [{ text: `touch: cannot touch '${p}': Permission denied`, type: 'error' }] };
      }
      parent.children[name] = makeFile('');
    }
  }
  return { lines: [], newRoot };
}

/**
 * Reading a file someone else owns takes the read bit of the class you fall in
 * (group when you share it, otherwise others). Not checked without an env, on Windows
 * (ACLs are not simulated) or under sudo.
 */
/**
 * Text one command line may read and write, in characters. A line such as
 * `cat a a a a > b; cat b b b b > a` multiplies its files eightfold at each step:
 * without a limit INSIDE the line, a few hundred characters took about 1 GB in the
 * server replay (api/verify-lesson), where the state is only measured between lines.
 */
export const MAX_LINE_CHARS = 512 * 1024;
let charged = 0;
let lineDepth = 0;

class LineTooLarge extends Error {}

/** Counts text read from or written to a file by the current line; stops the line past the limit. */
function charge(text: string): string {
  charged += text.length;
  if (charged > MAX_LINE_CHARS) throw new LineTooLarge();
  return text;
}

function readRefused(state: TerminalState, node: FSNode, env?: TerminalEnv): boolean {
  if (!env || env === 'windows' || runningAsRoot || node.owner === state.user) return false;
  // Every macOS account is in `staff`.
  const inGroup = node.group === state.user || (env === 'macos' && node.group === 'staff');
  return (inGroup ? node.permissions[4] : node.permissions[7]) !== 'r';
}

function cmdCat(state: TerminalState, args: string[], env?: TerminalEnv): OutputLine[] {
  // `-n` numbers the lines like GNU cat: width 6, a tab, and the count runs on across files.
  const options = args.filter((a) => /^-[^-]/.test(a));
  const files = args.filter((a) => !/^-[^-]/.test(a));
  const unknown = options.join('').replace(/-/g, '').replace(/n/g, '');
  if (unknown) {
    return [
      { text: `cat: invalid option -- '${unknown[0]}'`, type: 'error' },
      { text: "Try 'cat --help' for more information.", type: 'error' },
    ];
  }
  const numbered = options.length > 0;
  if (!files.length) return [{ text: 'cat: missing file operand', type: 'error' }];
  const lines: OutputLine[] = [];
  let lineNo = 0;
  for (const p of files) {
    const node = getNode(state.root, resolvePath(state, p));
    if (!node) {
      lines.push({ text: `cat: ${p}: No such file or directory`, type: 'error' });
    } else if (node.type === 'directory') {
      lines.push({ text: `cat: ${p}: Is a directory`, type: 'error' });
    } else if (readRefused(state, node, env)) {
      lines.push({ text: `cat: ${p}: Permission denied`, type: 'error' });
    } else {
      // An empty file prints nothing (splitting '' would give one blank line).
      if (node.content === '') continue;
      charge(node.content).split('\n').forEach((line) =>
        lines.push({ text: numbered ? `${String(++lineNo).padStart(6)}\t${line}` : line, type: 'output' }),
      );
    }
  }
  return lines;
}

const MAX_ENV_VAR_LENGTH = 1024;

/** Variables a command line expands: the session's, and PWD for the current folder. */
function expansionVars(state: TerminalState, env: TerminalEnv): Expansion {
  const shown = varsForEnv(state.envVars, env);
  const pwd = env === 'windows' ? displayPathForEnv(state.cwd, env) : '/' + state.cwd.join('/');
  // bash expands wildcards against the files; PowerShell leaves them to each cmdlet.
  const glob = env === 'windows' ? undefined : (word: string, meta: boolean[]) => expandGlob(word, meta, state.cwd, (parts) => {
    const node = getNode(state.root, parts);
    return node?.type === 'directory'
      ? Object.entries(node.children).map(([name, child]) => ({ name, isDir: child.type === 'directory' }))
      : null;
  });
  return { vars: { PWD: pwd, ...shown }, env, glob };
}

/** A variable value, cut at MAX_ENV_VAR_LENGTH so a huge variable cannot flood the terminal [H3]. */
function capValue(v: string): string {
  return v.length > MAX_ENV_VAR_LENGTH ? v.slice(0, MAX_ENV_VAR_LENGTH) + '…' : v;
}

/** The stored name of a PowerShell `$env:` variable, matched without regard to case. */
function envKey(vars: Record<string, string>, name: string): string {
  return Object.keys(vars).find((k) => k.toLowerCase() === name.toLowerCase()) ?? name;
}

/**
 * Variables are already expanded by parseArgs, which leaves `'$HOME'` literal
 * like the shell does. Each word is capped at MAX_ENV_VAR_LENGTH so a huge
 * variable cannot flood the terminal [H3].
 */
function cmdEcho(args: string[]): OutputLine[] {
  const text = args
    .map((a) => (a.length > MAX_ENV_VAR_LENGTH ? a.slice(0, MAX_ENV_VAR_LENGTH) + '…' : a))
    .join(' ');
  return [{ text, type: 'output' }];
}

function cmdRm(state: TerminalState, args: string[], env?: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  const flags = args.filter((a) => a.startsWith('-'));
  const paths = args.filter((a) => !a.startsWith('-'));
  const letters = flags.filter((f) => !f.startsWith('--')).join('');
  const recursive = /[rR]/.test(letters) || flags.includes('--recursive');
  // `-f` ignores missing files and says nothing (`rm -f *.tmp` when there is none).
  const force = letters.includes('f') || flags.includes('--force');

  if (!paths.length) return { lines: force ? [] : [{ text: 'rm: missing operand', type: 'error' }] };
  // GNU rm refuses to wipe the whole system (`rm -rf /`) unless forced explicitly.
  if (recursive && paths.some((p) => resolvePath(state, p).length === 0) && !flags.includes('--no-preserve-root')) {
    return { lines: [
      { text: "rm: it is dangerous to operate recursively on '/'", type: 'error' },
      { text: 'rm: use --no-preserve-root to override this failsafe', type: 'error' },
    ] };
  }

  const newRoot = deepCloneRoot(state.root);
  // GNU rm reports each operand it cannot remove and still removes the others (`rm *`).
  const errors: OutputLine[] = [];

  for (const p of paths) {
    const resolved = resolvePath(state, p);
    const parentPath = resolved.slice(0, -1);
    const name = resolved[resolved.length - 1];
    const parent = getNode(newRoot, parentPath) as DirectoryNode;

    if (!parent || parent.type !== 'directory' || !parent.children[name]) {
      if (!force) errors.push({ text: `rm: cannot remove '${p}': No such file or directory`, type: 'error' });
      continue;
    }
    const target = parent.children[name];
    if (target.type === 'directory' && !recursive) {
      errors.push({ text: `rm: cannot remove '${p}': Is a directory`, type: 'error' });
      continue;
    }
    // Removing an entry writes to its folder: someone else's folder needs its write bit.
    if (env && writeRefused(state, parent, env)) {
      errors.push({ text: `rm: cannot remove '${p}': Permission denied`, type: 'error' });
      continue;
    }
    delete parent.children[name];
  }
  return { lines: errors, newRoot };
}

// ─── cp / mv ──────────────────────────────────────────────────────────────────
// GNU coreutils semantics: when the destination is an existing directory, each
// source goes INSIDE it (`mv notes.txt .`, `cp -r docs backup/`); several
// sources need a directory destination; a directory never lands inside itself.

type TransferResult = { lines: OutputLine[]; newRoot?: DirectoryNode; newCwd?: string[] };

const TRANSFER_LONG_OPTIONS: Record<string, string> = {
  '--recursive': 'r', '--verbose': 'v', '--no-clobber': 'n', '--interactive': 'i', '--force': 'f',
};

function isInside(inner: string[], outer: string[]): boolean {
  return inner.length > outer.length && outer.every((seg, i) => inner[i] === seg);
}

/**
 * Copies every entry of `src` into `dst`, merging sub-directories like `cp -r`
 * does. With `noClobber` (`-n` / `-i`), files already there are kept, at any depth.
 */
function mergeDirInto(dst: DirectoryNode, src: DirectoryNode, noClobber: boolean): void {
  for (const [name, child] of Object.entries(src.children)) {
    const existing = dst.children[name];
    if (existing?.type === 'directory' && child.type === 'directory') mergeDirInto(existing, child, noClobber);
    else if (!existing || (existing.type === child.type && !noClobber)) dst.children[name] = cloneFSNode(child, { n: 0 });
  }
}

/** `env`: refuses to write in (or, for mv, take from) a folder of another account; not checked without it. */
function transfer(cmd: 'cp' | 'mv', state: TerminalState, args: string[], env?: TerminalEnv): TransferResult {
  const err = (text: string): OutputLine => ({ text: `${cmd}: ${text}`, type: 'error' });
  const flags = new Set<string>();
  const paths: string[] = [];
  let endOfOptions = false;
  for (const a of args) {
    if (!endOfOptions && a === '--') { endOfOptions = true; continue; }
    if (!endOfOptions && a.startsWith('--')) {
      const short = TRANSFER_LONG_OPTIONS[a];
      if (!short || (cmd === 'mv' && short === 'r')) {
        return { lines: [err(`unrecognized option '${a}'`), { text: `Try '${cmd} --help' for more information.`, type: 'error' }] };
      }
      flags.add(short);
      continue;
    }
    if (!endOfOptions && a.startsWith('-') && a.length > 1) {
      for (const f of a.slice(1)) {
        if (!(cmd === 'cp' ? 'rRavinf' : 'vinf').includes(f)) {
          return { lines: [err(`invalid option -- '${f}'`), { text: `Try '${cmd} --help' for more information.`, type: 'error' }] };
        }
        flags.add(f);
      }
      continue;
    }
    paths.push(a);
  }
  if (paths.length === 0) return { lines: [err('missing file operand')] };
  if (paths.length === 1) return { lines: [err(`missing destination file operand after '${paths[0]}'`)] };

  const recursive = cmd === 'mv' || flags.has('r') || flags.has('R') || flags.has('a');
  // -f overrides an earlier -i / -n, as in coreutils when it comes last; kept simple: -f wins.
  const noClobber = !flags.has('f') && (flags.has('n') || flags.has('i'));
  const dst = paths[paths.length - 1];
  const sources = paths.slice(0, -1);
  const newRoot = deepCloneRoot(state.root);
  const dstPath = resolvePath(state, dst);
  const intoDir = getNode(newRoot, dstPath)?.type === 'directory';
  if (sources.length > 1 && !intoDir) return { lines: [err(`target '${dst}' is not a directory`)] };

  const lines: OutputLine[] = [];
  let changed = false;
  let newCwd: string[] | undefined;
  for (const src of sources) {
    const srcPath = resolvePath(state, src);
    const typedName = src.replace(/\/+$/, '').split('/').pop() ?? src;
    const isDotName = typedName === '.' || typedName === '..' || srcPath.length === 0;
    const srcNode = getNode(newRoot, srcPath);
    if (!srcNode) { lines.push(err(`cannot stat '${src}': No such file or directory`)); continue; }
    if (srcNode.type === 'directory' && !recursive) { lines.push(err(`-r not specified; omitting directory '${src}'`)); continue; }

    // `cp -r . dir` copies the contents of `.` into `dir`; `mv .` is refused by the kernel.
    const name = srcPath[srcPath.length - 1];
    const targetPath = intoDir && !isDotName ? [...dstPath, name] : dstPath;
    const shown = intoDir && !isDotName ? `${dst.replace(/\/+$/, '')}/${name}` : dst;
    if (cmd === 'mv' && isDotName) { lines.push(err(`cannot move '${src}' to '${shown}': Device or resource busy`)); continue; }
    if (targetPath.join('/') === srcPath.join('/')) { lines.push(err(`'${src}' and '${shown}' are the same file`)); continue; }
    if (srcNode.type === 'directory' && isInside(targetPath, srcPath)) {
      lines.push(err(cmd === 'mv'
        ? `cannot move '${src}' to a subdirectory of itself, '${shown}'`
        : `cannot copy a directory, '${src}', into itself, '${shown}'`));
      continue;
    }
    const parent = getNode(newRoot, targetPath.slice(0, -1));
    const trailingSlashOnFile = !intoDir && dst.endsWith('/');
    // `dir/` names a directory: an existing file there cannot be one; a missing
    // one is not created by mv, and cp says the file it would create is no folder.
    if (trailingSlashOnFile && parent?.type === 'directory' && parent.children[targetPath[targetPath.length - 1]]) {
      lines.push(err(`failed to access '${dst}': Not a directory`));
      continue;
    }
    if (!parent || parent.type !== 'directory' || trailingSlashOnFile) {
      const reason = trailingSlashOnFile && parent && cmd === 'cp' ? 'Not a directory' : 'No such file or directory';
      lines.push(err(cmd === 'mv'
        ? `cannot move '${src}' to '${shown}': ${reason}`
        : `cannot create ${srcNode.type === 'directory' ? 'directory' : 'regular file'} '${shown}': ${reason}`));
      continue;
    }

    const targetName = targetPath[targetPath.length - 1];
    const existing = targetPath.length ? parent.children[targetName] : newRoot;
    // Creating an entry, or taking one away (mv), needs the write bit of its folder.
    const srcFolder = getNode(state.root, srcPath.slice(0, -1));
    const dstFolder = getNode(state.root, targetPath.slice(0, -1));
    if (env && ((!existing && writeRefused(state, dstFolder, env)) || (cmd === 'mv' && writeRefused(state, srcFolder, env)))) {
      lines.push(err(cmd === 'mv'
        ? `cannot move '${src}' to '${shown}': Permission denied`
        : `cannot create ${srcNode.type === 'directory' ? 'directory' : 'regular file'} '${shown}': Permission denied`));
      continue;
    }
    if (existing) {
      if (noClobber && !(cmd === 'cp' && existing.type === 'directory' && srcNode.type === 'directory')) {
        if (flags.has('i')) {
          lines.push({ text: `${cmd}: overwrite '${shown}'? n`, type: 'output' });
          lines.push({ text: '(simulateur : la réponse est « n », rien n\'est écrasé)', type: 'info' });
        }
        continue;
      }
      if (cmd === 'cp' && existing.type === 'file' && writeRefused(state, existing, 'linux')) {
        lines.push(err(`cannot create regular file '${shown}': Permission denied`));
        continue;
      }
      if (existing.type === 'directory' && srcNode.type === 'file') { lines.push(err(`cannot overwrite directory '${shown}' with non-directory`)); continue; }
      if (existing.type === 'file' && srcNode.type === 'directory') { lines.push(err(`cannot overwrite non-directory '${shown}' with directory '${src}'`)); continue; }
      if (existing.type === 'directory' && srcNode.type === 'directory') {
        if (cmd === 'mv' && Object.keys(existing.children).length) {
          lines.push(err(`cannot move '${src}' to '${shown}': Directory not empty`));
          continue;
        }
        if (cmd === 'cp') {
          mergeDirInto(existing, srcNode, noClobber);
          changed = true;
          if (flags.has('v')) lines.push({ text: `'${src}' -> '${shown}'`, type: 'output' });
          continue;
        }
      }
    }

    if (cmd === 'mv') {
      const srcParent = getNode(newRoot, srcPath.slice(0, -1)) as DirectoryNode;
      delete srcParent.children[name];
      parent.children[targetName] = srcNode;
      // Moving the directory you stand in (or one of its parents) takes you along.
      const cwd = newCwd ?? state.cwd;
      if (cwd.length >= srcPath.length && srcPath.every((seg, i) => cwd[i] === seg)) {
        newCwd = [...targetPath, ...cwd.slice(srcPath.length)];
      }
      if (flags.has('v')) lines.push({ text: `renamed '${src}' -> '${shown}'`, type: 'output' });
    } else {
      // A copy belongs to whoever made it.
      parent.children[targetName] = giveTo(cloneFSNode(srcNode, { n: 0 }), runningAsRoot ? 'root' : state.user);
      if (flags.has('v')) lines.push({ text: `'${src}' -> '${shown}'`, type: 'output' });
    }
    changed = true;
  }
  return { lines, newRoot: changed ? newRoot : undefined, newCwd };
}

function cmdCp(state: TerminalState, args: string[], env?: TerminalEnv): TransferResult {
  return transfer('cp', state, args, env);
}

function cmdMv(state: TerminalState, args: string[], env?: TerminalEnv): TransferResult {
  return transfer('mv', state, args, env);
}

const GREP_PATTERN_MAX_LEN = 200;

function buildGrepRegex(
  pattern: string,
  flagStr: string
): { ok: true; regex: RegExp } | { ok: false; error: OutputLine } {
  if (pattern.length > GREP_PATTERN_MAX_LEN) {
    return { ok: false, error: { text: 'grep: pattern too long (max 200 characters)', type: 'error' } };
  }
  try {
    return { ok: true, regex: new RegExp(pattern, flagStr) };
  } catch {
    return { ok: false, error: { text: `grep: invalid regular expression: ${pattern}`, type: 'error' } };
  }
}

/**
 * True when grep's option is on: the letter inside a bundle of short options
 * (`-in`) or its long name (`--ignore-case`). Testing the letter on every word
 * made `--ignore-case` turn on `-n` and `-c`.
 */
function grepOption(flags: string[], letter: string, long: string): boolean {
  return flags.some((f) => (/^-[^-]/.test(f) && f.slice(1).includes(letter)) || f === `--${long}`);
}

function cmdGrep(state: TerminalState, args: string[], env?: TerminalEnv): { lines: OutputLine[]; status?: number } {
  const flags = args.filter((a) => a.startsWith('-'));
  const rest = args.filter((a) => !a.startsWith('-'));
  if (rest.length < 2) return { lines: [{ text: 'grep: usage: grep [OPTIONS] PATTERN FILE', type: 'error' }], status: 2 };

  const [pattern, ...paths] = rest;
  const showLineNumbers = grepOption(flags, 'n', 'line-number');
  const ignoreCase = grepOption(flags, 'i', 'ignore-case');
  const recursive = flags.some((f) => /^-[^-]*[rR]/.test(f) || f === '--recursive');

  const regexResult = buildGrepRegex(pattern, ignoreCase ? 'i' : '');
  if (!regexResult.ok) return { lines: [regexResult.error], status: 2 };
  const regex = regexResult.regex;

  // Files to search, as grep names them: a directory given with -r expands to its
  // files, depth first in name order, each shown as `<dir>/<sub>/<file>`.
  const targets: { name: string; content: string }[] = [];
  const errors: OutputLine[] = [];
  const walk = (dir: DirectoryNode, shown: string) => {
    for (const [name, child] of Object.entries(dir.children).sort(([a], [b]) => a.localeCompare(b))) {
      const childName = `${shown.replace(/\/$/, '')}/${name}`;
      if (child.type === 'directory') walk(child, childName);
      else if (readRefused(state, child, env)) errors.push({ text: `grep: ${childName}: Permission denied`, type: 'error' });
      else targets.push({ name: childName, content: charge(child.content) });
    }
  };
  for (const p of paths) {
    const node = getNode(state.root, resolvePath(state, p));
    if (!node) errors.push({ text: `grep: ${p}: No such file or directory`, type: 'error' });
    else if (node.type === 'file' && readRefused(state, node, env)) errors.push({ text: `grep: ${p}: Permission denied`, type: 'error' });
    else if (node.type === 'file') targets.push({ name: p, content: charge(node.content) });
    else if (recursive) walk(node, p);
    else errors.push({ text: `grep: ${p}: Is a directory`, type: 'error' });
  }

  // Like grep: the file name prefixes each match as soon as several files can match.
  const withName = recursive || paths.length > 1;
  const invert = grepOption(flags, 'v', 'invert-match');
  const count = grepOption(flags, 'c', 'count');
  const listMatching = grepOption(flags, 'l', 'files-with-matches');
  const listOthers = grepOption(flags, 'L', 'files-without-match');
  const out: OutputLine[] = [];
  let selected = false;
  for (const { name, content } of targets) {
    const hits = content.split('\n').map((line, i) => ({ line, i })).filter(({ line }) => regex.test(line) !== invert);
    // -l / -L list file names (GNU grep 3.11, 2 October 2026), -c counts per file.
    if (listMatching || listOthers) {
      if ((hits.length > 0) === listMatching) out.push({ text: name, type: 'output' });
      // grep 3.11: with -L too, the exit status says whether a line matched, not whether a name was listed.
      if (hits.length) selected = true;
      continue;
    }
    if (hits.length) selected = true;
    if (count) { out.push({ text: `${withName ? `${name}:` : ''}${hits.length}`, type: 'output' }); continue; }
    for (const { line, i } of hits) {
      const prefix = `${withName ? `${name}:` : ''}${showLineNumbers ? `${i + 1}:` : ''}`;
      out.push({ text: `${prefix}${line}`, type: 'output' });
    }
  }
  // Exit status: 0 when a line (or file) was selected, 1 when none, 2 after an error.
  return { lines: [...out, ...errors], status: errors.length ? 2 : selected ? 0 : 1 };
}

/**
 * `head` and `tail` as GNU coreutils 9.4 prints them (captured on Ubuntu, 2 October
 * 2026): `-n 3`, `-n3` or the old `-3`; `head -n -3` drops the last 3 lines and
 * `tail -n +3` starts at line 3. With several files, each one under a
 * `==> name <==` header, blank lines between them, and an error for a missing one.
 */
function cmdHeadTail(state: TerminalState, args: string[], cmd: 'head' | 'tail', env?: TerminalEnv): OutputLine[] {
  let count = '10';
  const files: string[] = [];
  const parseN = (raw: string) => { if (/^[+-]?\d+$/.test(raw)) count = raw; };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-n' && args[i + 1]) { parseN(args[i + 1]); i++; }
    else if (args[i].startsWith('-n')) { parseN(args[i].slice(2)); }
    else if (/^-\d+$/.test(args[i])) { parseN(args[i].slice(1)); }
    else files.push(args[i]);
  }
  const k = Math.abs(Number(count));
  const pick = (lines: string[]): string[] => {
    if (cmd === 'head') return count.startsWith('-') ? lines.slice(0, Math.max(0, lines.length - k)) : lines.slice(0, k);
    if (count.startsWith('+')) return lines.slice(Math.max(0, k - 1));
    return k === 0 ? [] : lines.slice(-k);
  };
  const pfx = `${cmd}:`;
  if (!files.length) return [{ text: `${pfx} missing file operand`, type: 'error' }];
  const out: OutputLine[] = [];
  let headers = 0;
  for (const file of files) {
    const node = getNode(state.root, resolvePath(state, file));
    if (!node) {
      out.push({ text: `${pfx} cannot open '${file}' for reading: No such file or directory`, type: 'error' });
      continue;
    }
    if (node.type === 'file' && readRefused(state, node, env)) {
      out.push({ text: `${pfx} cannot open '${file}' for reading: Permission denied`, type: 'error' });
      continue;
    }
    if (files.length > 1) {
      if (headers++) out.push({ text: '', type: 'output' });
      out.push({ text: `==> ${file} <==`, type: 'output' });
    }
    if (node.type === 'directory') {
      out.push({ text: `${pfx} error reading '${file}': Is a directory`, type: 'error' });
      continue;
    }
    for (const line of pick(charge(node.content).split('\n'))) out.push({ text: line, type: 'output' });
  }
  return out;
}

function cmdHead(state: TerminalState, args: string[], env?: TerminalEnv): OutputLine[] {
  return cmdHeadTail(state, args, 'head', env);
}

function cmdTail(state: TerminalState, args: string[], env?: TerminalEnv): OutputLine[] {
  return cmdHeadTail(state, args, 'tail', env);
}

const utf8 = new TextEncoder();

/**
 * What `wc` counts. The simulator stores text without its final newline; a real
 * file (and a real pipe) ends with one, and `wc -c` counts bytes, not characters.
 */
function textCounts(text: string): { lines: number; words: number; bytes: number } {
  if (text === '') return { lines: 0, words: 0, bytes: 0 };
  return {
    lines: text.split('\n').length,
    words: text.split(/\s+/).filter(Boolean).length,
    bytes: utf8.encode(text).length + 1,
  };
}

function cmdWc(state: TerminalState, args: string[]): OutputLine[] {
  const flags = args.filter((a) => a.startsWith('-'));
  const paths = args.filter((a) => !a.startsWith('-'));
  if (!paths.length) return [{ text: 'wc: missing file operand', type: 'error' }];

  const lines: OutputLine[] = [];
  for (const p of paths) {
    const node = getNode(state.root, resolvePath(state, p));
    if (!node) { lines.push({ text: `wc: ${p}: No such file or directory`, type: 'error' }); continue; }
    if (node.type === 'directory') { lines.push({ text: `wc: ${p}: Is a directory`, type: 'error' }); continue; }
    const { lines: lc, words: wc, bytes: cc } = textCounts(node.content);
    if (flags.some((f) => f.includes('l'))) lines.push({ text: ` ${lc} ${p}`, type: 'output' });
    else if (flags.some((f) => f.includes('w'))) lines.push({ text: ` ${wc} ${p}`, type: 'output' });
    else if (flags.some((f) => f.includes('c'))) lines.push({ text: ` ${cc} ${p}`, type: 'output' });
    else lines.push({ text: ` ${lc} ${wc} ${cc} ${p}`, type: 'output' });
  }
  return lines;
}

function cmdChmod(state: TerminalState, rawArgs: string[], env: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  // `-R` (and `-v`, `-c`, `-f`, accepted without their messages) come before the mode; `-x`, `-w`… are modes.
  const recursive = rawArgs.some((a) => /^-[vcf]*R[vcf]*$/.test(a) || a === '--recursive');
  const args = rawArgs.filter((a) => !/^-[Rvcf]+$/.test(a) && a !== '--recursive');
  const usage = (text: string): OutputLine[] => [{ text, type: 'error' }, ...(env === 'macos' ? [] : [{ text: "Try 'chmod --help' for more information.", type: 'error' as const }])];
  if (args.length === 0) return { lines: usage('chmod: missing operand') };
  const [mode, ...files] = args;
  if (!applyChmod('-rw-r--r--', mode)) return { lines: usage(`chmod: invalid mode: '${mode}'`) };
  if (files.length === 0) return { lines: usage(`chmod: missing operand after '${mode}'`) };
  const newRoot = deepCloneRoot(state.root);
  // Every file gets the mode (`chmod +x documents/*`); a missing one is reported and skipped.
  // A real chmod prints nothing when it succeeds.
  const lines: OutputLine[] = [];
  const apply = (node: FSNode, shown: string) => {
    if (recursive && node.type === 'directory') {
      for (const [name, child] of Object.entries(node.children)) apply(child, `${shown.replace(/\/$/, '')}/${name}`);
    }
    // Only the owner (or root) changes the mode of a file.
    if (ownedByOther(state, node, env)) {
      lines.push({ text: env === 'macos' ? `chmod: ${shown}: Operation not permitted` : `chmod: changing permissions of '${shown}': Operation not permitted`, type: 'error' });
      return;
    }
    const result = applyChmod(node.permissions, mode);
    if (!result) return;
    node.permissions = result.perm;
    // GNU chmod warns when the umask kept a bit (`chmod -w` leaves group and others' w).
    if (result.umaskWarning && env !== 'macos') lines.push({ text: `chmod: ${shown}: ${result.umaskWarning}`, type: 'error' });
  };
  for (const filePath of files) {
    const node = getNode(newRoot, resolvePath(state, filePath));
    if (!node) {
      lines.push({ text: env === 'macos' ? `chmod: ${filePath}: No such file or directory` : `chmod: cannot access '${filePath}': No such file or directory`, type: 'error' });
      continue;
    }
    apply(node, filePath);
  }
  return { lines, newRoot };
}

// ─── Environment Variable Commands ───────────────────────────────────────────

// cmdExport, cmdEnv, cmdPrintenv, cmdSource → moved to ./commands/env.ts

// ─── Module 5/6 Commands ─────────────────────────────────────────────────────

/** Accounts and groups of the simulated machine (the lessons use alice and devs). */
const KNOWN_USERS = new Set(['root', 'alice', 'www-data', 'nobody']);
const KNOWN_GROUPS = new Set(['root', 'devs', 'www-data', 'staff', 'sudo', 'nogroup']);
/** Groups only one system has: root's group is `wheel` on macOS, `shadow` guards the password file on Linux. */
const systemGroups = (env: TerminalEnv) => (env === 'macos' ? ['wheel'] : ['shadow']);
const knownGroup = (name: string, env: TerminalEnv) => KNOWN_GROUPS.has(name) || systemGroups(env).includes(name);

/**
 * `chown [-R] [user][:group] file…` and `chgrp [-R] group file…`.
 *
 * The owner and the group really change (`ls -l` shows them). As on a real
 * system, only root gives a file to another user, and a user only sets a group
 * of their own on a file they own. Success prints nothing. Messages of GNU
 * coreutils 9 (captured on 14 December 2026); macOS uses the BSD wording.
 */
function cmdChown(tool: 'chown' | 'chgrp', rawArgs: string[], state: TerminalState, env: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  const bsd = env === 'macos';
  const fail = (text: string): OutputLine => ({ text, type: 'error' });
  const bsdUsage = `usage: ${tool} [-R] ${tool === 'chown' ? 'owner[:group]' : 'group'} file ...`;
  const usage = (text: string): OutputLine[] => (bsd ? [fail(bsdUsage)] : [fail(text), fail(`Try '${tool} --help' for more information.`)]);
  const options = rawArgs.filter((a) => /^-[A-Za-z]/.test(a) || a.startsWith('--'));
  for (const option of options) {
    if (option === '--recursive') continue;
    const unknown = option.startsWith('--') ? option : [...option.slice(1)].find((f) => !'Rvcfh'.includes(f));
    if (unknown) return { lines: usage(option.startsWith('--') ? `${tool}: unrecognized option '${option}'` : `${tool}: invalid option -- '${unknown}'`) };
  }
  const recursive = options.some((a) => a === '--recursive' || a.includes('R'));
  const args = rawArgs.filter((a) => !options.includes(a));
  if (!args.length) return { lines: usage(`${tool}: missing operand`) };
  const [spec, ...files] = args;
  if (!files.length) return { lines: usage(`${tool}: missing operand after '${spec}'`) };

  const sep = spec.indexOf(':');
  const user = tool === 'chgrp' ? '' : sep === -1 ? spec : spec.slice(0, sep);
  const group = tool === 'chgrp' ? spec : sep === -1 ? '' : spec.slice(sep + 1);
  if (user && user !== state.user && !KNOWN_USERS.has(user)) {
    return { lines: [fail(bsd ? `chown: ${user}: illegal user name` : `chown: invalid user: '${spec}'`)] };
  }
  if (group && group !== state.user && !knownGroup(group, bsd ? 'macos' : 'linux')) {
    return { lines: [fail(bsd ? `${tool}: ${group}: illegal group name` : `${tool}: invalid group: '${spec}'`)] };
  }

  const newRoot = deepCloneRoot(state.root);
  const lines: OutputLine[] = [];
  // GNU says "ownership" as soon as an owner is named, "group" for `:group` and chgrp.
  const what = user ? 'ownership' : 'group';
  const apply = (node: FSNode, shown: string) => {
    // Like GNU chown -R: what a directory contains first, then the directory, one message per refusal.
    if (recursive && node.type === 'directory') {
      for (const [name, child] of Object.entries(node.children)) apply(child, `${shown.replace(/\/$/, '')}/${name}`);
    }
    const ownerChanges = Boolean(user) && node.owner !== user;
    const groupChanges = Boolean(group) && node.group !== group;
    // Without root: no gift of a file to someone else, and only the owner sets one of their own groups.
    const allowed = runningAsRoot || (!ownerChanges && (!groupChanges || (node.owner === state.user && group === state.user)));
    if (!allowed) {
      lines.push(fail(bsd ? `${tool}: ${shown}: Operation not permitted` : `${tool}: changing ${what} of '${shown}': Operation not permitted`));
      return;
    }
    if (user) node.owner = user;
    if (group) node.group = group;
  };
  for (const filePath of files) {
    const node = getNode(newRoot, resolvePath(state, filePath));
    if (!node) lines.push(fail(bsd ? `${tool}: ${filePath}: No such file or directory` : `${tool}: cannot access '${filePath}': No such file or directory`));
    else apply(node, filePath);
  }
  return { lines, newRoot };
}

function cmdSudo(args: string[], state: TerminalState, env: TerminalEnv, piped?: { text: string; stdin: string }): CommandOutput {
  if (args.length === 0) {
    return { lines: [{ text: 'usage: sudo command [args...]', type: 'error' }], newState: state };
  }
  // The first sudo of a session asks for the password; later ones reuse it (sudo's credential cache).
  const result = cmdSudoRun(args, state, env, piped);
  if (state.sudoAuthenticated) return result;
  return {
    ...result,
    lines: [{ text: `[sudo] password for ${state.user}: ****`, type: 'info' }, ...result.lines],
    newState: { ...result.newState, sudoAuthenticated: true },
  };
}

function cmdSudoRun(args: string[], state: TerminalState, env: TerminalEnv, piped?: { text: string; stdin: string }): CommandOutput {
  if (args[0] === '-i' || args[0] === '-s') {
    return { lines: [{ text: `root@${state.hostname}:~# (session root simulée — tapez "exit" pour revenir)`, type: 'success' }], newState: state };
  }
  if (args[0] === '-l') {
    // sudo 1.9.15p5 with Ubuntu 24.04's /etc/sudoers, for a member of the sudo group
    // (captured 20 December 2026). macOS ships other Defaults: not checked, same text shown.
    return { lines: [
      `Matching Defaults entries for ${state.user} on ${state.hostname}:`,
      '    env_reset, mail_badpass,',
      '    secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\\:/snap/bin,',
      '    use_pty',
      '',
      `User ${state.user} may run the following commands on ${state.hostname}:`,
      '    (ALL : ALL) ALL',
    ].map((text) => ({ text, type: 'output' as const })), newState: state };
  }
  // Run the command as root — just delegate but mark it as sudo
  // Run the command as root. runLine, not processCommand: the history already
  // holds `sudo …`, the inner command must not be recorded a second time.
  const wasRoot = runningAsRoot;
  runningAsRoot = true;
  try {
    // `echo x | sudo tee f`: the command behind sudo reads the pipe.
    const result = piped ? runFilter(state, piped.text, piped.stdin, env) : runLine(state, args.join(' '), env);
    return result.newState.root === state.root ? result : { ...result, newState: { ...result.newState, root: rootOwnsNew(state.root, result.newState.root) } };
  } finally {
    runningAsRoot = wasRoot;
  }
}

/** True while `sudo` runs a command (apt refuses to change the system otherwise). */
let runningAsRoot = false;

const APT_NEEDS_ROOT = new Set(['update', 'upgrade', 'install', 'remove', 'purge', 'autoremove', 'full-upgrade']);

function cmdApt(cmd: string, args: string[]): OutputLine[] {
  const sub = args[0] ?? '';
  const pkgs = args.slice(1).filter((a) => !a.startsWith('-'));
  if (!sub) return [{ text: `Usage: ${cmd} update | upgrade | install <paquet> | remove <paquet> | search <mot>`, type: 'error' }];
  if (APT_NEEDS_ROOT.has(sub) && !runningAsRoot) {
    return [
      { text: 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)', type: 'error' },
      { text: 'E: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?', type: 'error' },
    ];
  }
  switch (sub) {
    case 'update':
      return [
        { text: 'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease', type: 'output' },
        { text: 'Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]', type: 'output' },
        { text: 'Reading package lists... Done', type: 'output' },
        { text: 'All packages are up to date.', type: 'success' },
      ];
    case 'upgrade':
    case 'full-upgrade':
      return [
        { text: 'Reading package lists... Done', type: 'output' },
        { text: '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.', type: 'success' },
      ];
    case 'install':
      if (!pkgs.length) return [{ text: 'E: Aucun paquet indiqué — par exemple : sudo apt install tree', type: 'error' }];
      return [
        { text: 'Reading package lists... Done', type: 'output' },
        { text: `The following NEW packages will be installed: ${pkgs.join(' ')}`, type: 'output' },
        ...pkgs.map((p) => ({ text: `Setting up ${p} ...`, type: 'success' as const })),
      ];
    case 'remove':
    case 'purge':
    case 'autoremove':
      return pkgs.map((p) => ({ text: `Removing ${p} ...`, type: 'success' as const }));
    case 'search':
    case 'show':
    case 'list':
      return [{ text: `(recherche simulée : ${pkgs.join(' ') || 'tous les paquets'} — sur une vraie machine, apt interroge les dépôts Ubuntu)`, type: 'info' }];
    default:
      return [{ text: `E: Invalid operation ${sub}`, type: 'error' }];
  }
}

function cmdTop(state: TerminalState): OutputLine[] {
  return [
    { text: `top - ${new Date().toLocaleTimeString()} up 2 days, 1 user, load average: 0.12, 0.08, 0.05`, type: 'output' },
    { text: 'Tasks:  95 total,   1 running,  94 sleeping,   0 stopped,   0 zombie', type: 'output' },
    { text: '%Cpu(s):  1.5 us,  0.5 sy,  0.0 ni, 97.8 id,  0.0 wa,  0.1 hi,  0.1 si', type: 'output' },
    { text: 'MiB Mem :   7900.0 total,   4200.0 free,   2400.0 used,   1300.0 buff/cache', type: 'output' },
    { text: '', type: 'output' },
    { text: '  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND', type: 'output' },
    ...(processRunning(state, 'node') ? [{ text: ` 2048 ${state.user}      20   0  450000  25000  10000 S   2.3   0.3   0:05.23 node`, type: 'output' as const }] : []),
    { text: '    1 root      20   0   22000   1500   1000 S   0.0   0.0   0:01.00 systemd', type: 'output' },
    { text: '  100 root      20   0   15000   1000    800 S   0.0   0.0   0:00.50 sshd', type: 'output' },
    { text: '', type: 'info' },
    { text: '[Simulation] top interactif non disponible — utilisez q pour quitter en vrai.', type: 'info' },
  ];
}

function cmdJobs(): OutputLine[] {
  return [{ text: '(aucun job en arrière-plan dans ce terminal simulé)', type: 'info' }];
}

function cmdBgFg(cmd: string, args: string[]): OutputLine[] {
  const job = args[0] ?? '%1';
  if (cmd === 'fg') {
    return [{ text: `${job}: aucun job correspondant (terminal simulé)`, type: 'error' }];
  }
  return [{ text: `${job}: aucun job correspondant (terminal simulé)`, type: 'error' }];
}

function cmdTee(args: string[]): OutputLine[] {
  const files = args.filter((a) => !a.startsWith('-'));
  if (files.length === 0) {
    return [{ text: 'tee: missing file operand\nUsage: tee [-a] file...', type: 'error' }];
  }
  return [{ text: `(tee: la sortie serait copiée vers ${files.join(', ')} — simulation sans stdin)`, type: 'info' }];
}

function cmdGetJob(): OutputLine[] {
  return [
    { text: 'Id     Name            PSJobTypeName   State         HasMoreData', type: 'output' },
    { text: '--     ----            -------------   -----         -----------', type: 'output' },
    { text: '(aucun job actif dans ce terminal simulé)', type: 'info' },
  ];
}

// cmdCrontab → moved to ./commands/env.ts

// ─── Scripts ──────────────────────────────────────────────────────────────────

/** PowerShell's $PROFILE for the simulated user (C:\Users\user = ~ in this filesystem). */
const PS_PROFILE_PATH = '~/documents/PowerShell/Microsoft.PowerShell_profile.ps1';
const PS_PROFILE_DISPLAY = 'C:\\Users\\user\\documents\\PowerShell\\Microsoft.PowerShell_profile.ps1';
const PSREADLINE_HISTORY = 'C:\\Users\\user\\AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt';

/**
 * A script that calls itself (or two that call each other) must not hang the
 * tab. Depth alone is not enough: N lines each calling an N-line script is N³
 * runs within the depth limit, so the whole call tree also shares a line budget.
 */
const MAX_SCRIPT_DEPTH = 3;
const MAX_SCRIPT_LINES = 500;
let scriptDepth = 0;
let scriptLinesRun = 0;
let scriptBudgetHit = false;

interface ScriptCall {
  /** As typed, for error messages (`./script.sh`, `.\script.sh`). */
  invoked: string;
  file: string;
  /** `./x` needs the execute bit; `bash x` does not — the lesson on chmod relies on it. */
  requireExec: boolean;
}

function scriptCall(parts: string[], env: TerminalEnv): ScriptCall | null {
  const [first = '', second] = parts;
  if (/^\.[\\/]./.test(first)) {
    return { invoked: first, file: first.slice(2).replace(/\\/g, '/'), requireExec: env !== 'windows' };
  }
  if (['bash', 'sh', 'zsh'].includes(first.toLowerCase()) && second && !second.startsWith('-')) {
    return { invoked: second, file: second.replace(/\\/g, '/'), requireExec: false };
  }
  return null;
}

function runScript(state: TerminalState, call: ScriptCall, env: TerminalEnv): CommandOutput {
  const prefix = env === 'windows' ? '' : 'bash: ';
  const fail = (reason: string): CommandOutput => ({
    lines: [{ text: `${prefix}${call.invoked}: ${reason}`, type: 'error' }],
    newState: state,
  });
  const node = getNode(state.root, resolvePath(state, call.file));
  if (!node) return fail('No such file or directory');
  if (node.type === 'directory') return fail('Is a directory');
  if (call.requireExec && !ownerCanExecute(node.permissions)) return fail('Permission denied');
  if (scriptDepth >= MAX_SCRIPT_DEPTH) return fail('trop de scripts imbriqués (limite du simulateur)');

  if (scriptDepth === 0) {
    scriptLinesRun = 0;
    scriptBudgetHit = false;
  }
  scriptDepth++;
  try {
    let s = state;
    let lines: OutputLine[] = [];
    let cleared = false;
    for (const raw of node.content.split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue; // comments and the #! shebang
      if (scriptBudgetHit) break;
      if (++scriptLinesRun > MAX_SCRIPT_LINES) {
        scriptBudgetHit = true;
        lines = [...lines, { text: `${prefix}${call.invoked}: script interrompu après ${MAX_SCRIPT_LINES} lignes exécutées (limite du simulateur)`, type: 'error' }];
        break;
      }
      const out = processCommand(s, line, env);
      if (out.clear) cleared = true;
      // `clear` wipes what the script printed so far; later lines still show.
      lines = out.clear ? [...out.lines] : [...lines, ...out.lines];
      s = out.newState;
    }
    // A script runs in a child shell: the files it writes stay, but its `cd`
    // and the variables it exports vanish with it (the difference with
    // `source`), and its lines never enter the caller's history.
    return { lines, clear: cleared || undefined, newState: { ...state, root: s.root, git: s.git } };
  } finally {
    scriptDepth--;
  }
}

// ─── Shell layer: lists, pipelines, redirections ─────────────────────────────

/**
 * Whether the command running now writes to the screen. Commands that format
 * for a person (like `ls` in columns) switch to one item per line otherwise.
 * Set around each command by runPipeline, restored after it.
 */
let stdoutIsTerminal = true;

/**
 * Whether PowerShell would format what the command running now outputs: on
 * the screen, into a file (`> liste.txt`), or into a cmdlet that formats
 * (`| Tee-Object`, `| Out-File`). Into any other cmdlet it passes objects,
 * which this simulator stands in for with one name per line.
 */
let stdoutIsFormatted = true;

/** Cmdlets whose output objects (files, processes) the simulator prints as text: filtering them by property is not simulated. */
const OBJECT_CMDLETS = new Set(['get-childitem', 'gci', 'dir', 'ls', 'get-item', 'gi', 'get-process', 'gps', 'ps', 'get-service', 'gsv']);
/** Cmdlets that pass the objects they receive along unchanged in kind. */
const OBJECT_PASSING_CMDLETS = new Set(['sort-object', 'sort', 'select-object', 'select', 'where-object', 'where', '?', 'tee-object', 'tee']);
/** True while the stage being run reads the output of one of OBJECT_CMDLETS. */
let stdinIsObjects = false;
/** Cmdlets that receive objects and write them as PowerShell shows them. */
const FORMATTING_CMDLETS = new Set(['tee-object', 'tee', 'out-file', 'out-string', 'out-host', 'oh', 'format-table', 'ft']);

/** Where a stream goes: the screen, the next command, a file, or nowhere. */
type Sink = { kind: 'screen' } | { kind: 'pipe' } | { kind: 'null' } | { kind: 'file'; key: string };

interface OpenFile { path: string[]; typed: string; append: boolean; chunks: string[] }

interface PipelineResult { lines: OutputLine[]; newState: TerminalState; ok: boolean; clear: boolean }

const outLines = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' as const }));

function openFailure(typed: string, reason: string, env: TerminalEnv, cmdlet = 'Out-File'): OutputLine {
  return env === 'windows'
    ? { text: `${cmdlet}: Could not find a part of the path '${typed}'.`, type: 'error' }
    : { text: `bash: ${typed}: ${reason}`, type: 'error' };
}

/**
 * The file a redirection names. bash expands the word like an argument (variables,
 * `~`, wildcards) and needs exactly one result: `> *` or `> $UNSET` is an
 * "ambiguous redirect" (bash 5.2, captured on Ubuntu, 2 October 2026).
 * PowerShell takes the path as typed.
 */
function redirectTarget(state: TerminalState, raw: string, unquoted: string, env: TerminalEnv): { target: string } | { error: OutputLine } {
  if (env === 'windows') return { target: unquoted };
  const words = parseArgs(raw, expansionVars(state, env));
  if (words.length !== 1) return { error: { text: `bash: ${raw}: ambiguous redirect`, type: 'error' } };
  if (words[0] === '') return { error: { text: 'bash: : No such file or directory', type: 'error' } };
  return { target: words[0] };
}

/**
 * The learner may not change the content or the mode of this file: it belongs
 * to someone else and "others" have no write bit. Root always may. (Simplified
 * on purpose: the learner's own files stay writable whatever their mode, and
 * PowerShell, where ownership is an ACL matter, is left alone.)
 */
function ownedByOther(state: TerminalState, node: FSNode | null | undefined, env: TerminalEnv): boolean {
  return Boolean(node) && env !== 'windows' && !runningAsRoot && node!.owner !== state.user;
}
const writeRefused = (state: TerminalState, node: FSNode | null | undefined, env: TerminalEnv): boolean =>
  ownedByOther(state, node, env) && node!.permissions[8] !== 'w';

/** Gives a node (and what it contains) to `owner`: what a copy made by that account looks like. */
function giveTo(node: FSNode, owner: string): FSNode {
  node.owner = owner;
  node.group = owner;
  if (node.type === 'directory') for (const child of Object.values(node.children)) giveTo(child, owner);
  return node;
}

/** What `sudo` created belongs to root: every path of `after` that `before` did not have. */
function rootOwnsNew(before: DirectoryNode, after: DirectoryNode): DirectoryNode {
  const mark = (old: FSNode | undefined, node: FSNode): FSNode => {
    if (!old) return giveTo(node, 'root');
    if (node.type === 'directory' && old.type === 'directory') {
      for (const [name, child] of Object.entries(node.children)) node.children[name] = mark(old.children[name], child);
    }
    return node;
  };
  return mark(before, deepCloneRoot(after)) as DirectoryNode;
}

/** Checks a redirection target the way the shell opens it: before the command runs. */
function checkWritable(state: TerminalState, typed: string, env: TerminalEnv, cmdlet?: string): { path: string[] } | { error: OutputLine } {
  const path = resolvePath(state, typed);
  // PowerShell names the full path in its message; bash repeats what was typed.
  const shown = env === 'windows' ? displayPathForEnv(path, env) : typed;
  const parent = getNode(state.root, path.slice(0, -1));
  if (!parent || parent.type !== 'directory' || path.length === 0) {
    return { error: openFailure(shown, 'No such file or directory', env, cmdlet) };
  }
  const existing = getNode(state.root, path);
  if (existing?.type === 'directory') return { error: openFailure(shown, 'Is a directory', env, cmdlet) };
  // `sudo echo x > f` fails too on a real system: the redirection is opened by the learner's shell, not by root.
  if (writeRefused(state, existing, env)) return { error: openFailure(shown, 'Permission denied', env, cmdlet) };
  // A new file needs the write bit of its folder.
  if (!existing && writeRefused(state, parent, env)) return { error: openFailure(shown, 'Permission denied', env, cmdlet) };
  return { path };
}

/** Writes (or appends) text to a file; the target was already checked. */
function writeFileAt(root: DirectoryNode, path: string[], content: string, append: boolean): DirectoryNode {
  const newRoot = deepCloneRoot(root);
  const parent = getNode(newRoot, path.slice(0, -1)) as DirectoryNode;
  const name = path[path.length - 1];
  const existing = parent.children[name];
  const before = existing?.type === 'file' ? existing.content : '';
  const text = charge(append ? before + (before && content ? '\n' : '') + content : content);
  parent.children[name] = existing?.type === 'file' ? { ...existing, content: text } : makeFile(text);
  return newRoot;
}

/**
 * `ssh-keygen`: writes the key pair (private 600, public 644), creating
 * `~/.ssh` (700) when it is missing, like OpenSSH does for the default path.
 * `-l` prints the fingerprint of an existing key; other modes are not simulated.
 */
function cmdSshKeygen(state: TerminalState, args: string[], env: TerminalEnv): CommandOutput {
  const parsed = keygenOptions(args);
  if ('missing' in parsed) {
    return { lines: [{ text: `ssh-keygen: option requires an argument -- ${parsed.missing}`, type: 'error' }], newState: state, status: 255 };
  }
  const { opts } = parsed;
  const fileArg = typeof opts.f === 'string' ? opts.f : undefined;
  const sshDir = ['home', 'user', '.ssh'];
  const sshDirShown = env === 'windows' ? `${displayPathForEnv(['home', 'user'], env)}/.ssh` : '/' + sshDir.join('/');

  if (opts.l) {
    // A private key is read through its .pub, as OpenSSH finds the public half.
    const typed = fileArg ?? `${sshDirShown}/id_ed25519`;
    const path = fileArg !== undefined ? resolvePath(state, fileArg) : [...sshDir, 'id_ed25519'];
    let node = getNode(state.root, path);
    if (node?.type === 'file' && node.content.startsWith('-----BEGIN')) {
      node = getNode(state.root, [...path.slice(0, -1), `${path[path.length - 1]}.pub`]);
    }
    if (!node) return { lines: [{ text: `ssh-keygen: ${typed}: No such file or directory`, type: 'error' }], newState: state, status: 255 };
    const line = node.type === 'file' ? fingerprintLine(node.content) : null;
    return line
      ? { lines: [{ text: line, type: 'output' }], newState: state }
      : { lines: [{ text: `${typed} is not a public key file.`, type: 'error' }], newState: state, status: 255 };
  }
  const otherMode = ['y', 'p', 'c', 'e', 'i', 'R', 'F', 'H', 'D', 'k', 'Q', 's', 'Y', 'A'].find((m) => opts[m] !== undefined);
  if (otherMode) {
    return { lines: [{ text: `ssh-keygen -${otherMode} n'est pas simulé dans ce terminal : essayez-le dans le terminal de votre ordinateur.`, type: 'info' }], newState: state };
  }

  const wanted = fileArg !== undefined ? resolvePath(state, fileArg) : [...sshDir, `id_${keygenType(opts)}`];
  const wantedPub = [...wanted.slice(0, -1), `${wanted[wanted.length - 1] ?? ''}.pub`];
  // The default folder is created on the way; a folder named with -f must exist.
  const folder = fileArg !== undefined ? getNode(state.root, wanted.slice(0, -1)) : getNode(state.root, ['home', 'user']);
  const result = sshKeygen({
    opts,
    sshDirShown,
    defaultComment: `${state.user}@${state.hostname}`,
    sshDirExists: getNode(state.root, sshDir)?.type === 'directory',
    keyExists: getNode(state.root, wanted)?.type === 'file',
    keyIsDirectory: wanted.length === 0 || [wanted, wantedPub].some((p) => getNode(state.root, p)?.type === 'directory'),
    folderMissing: folder?.type !== 'directory',
  });
  if ('error' in result) return { lines: result.error, newState: state, status: result.status };

  const root = deepCloneRoot(state.root);
  if (fileArg === undefined && getNode(root, sshDir)?.type !== 'directory') {
    (getNode(root, ['home', 'user']) as DirectoryNode).children['.ssh'] = makeDir({}, 'drwx------');
  }
  const parent = getNode(root, wanted.slice(0, -1)) as DirectoryNode;
  const name = wanted[wanted.length - 1];
  parent.children[name] = makeFile(result.privateKey, '-rw-------');
  parent.children[`${name}.pub`] = makeFile(result.publicKey, '-rw-r--r--');
  return { lines: result.lines, newState: { ...state, root } };
}

/** `wget`, `curl -o`, `Invoke-WebRequest -OutFile` write the downloaded file where the learner is; `wget -i` reads its list. */
function networkIO(env: TerminalEnv): NetworkIO {
  const save: SaveDownload = (state, file, content) => {
    const target = checkWritable(state, file, env);
    // Only the reason (« Permission denied »): each command words the failure its own way.
    if ('error' in target) return { error: target.error.text.split(': ').pop() ?? target.error.text };
    return { state: { ...state, root: writeFileAt(state.root, target.path, content, false) } };
  };
  const read = (state: TerminalState, file: string): string | null => {
    const node = getNode(state.root, resolvePath(state, file));
    return node?.type === 'file' ? node.content : null;
  };
  return { save, read, charge };
}

/** `tee`, `Tee-Object`, `Out-File`… : write the piped text to each file. */
function writeFromPipe(state: TerminalState, files: string[], text: string, append: boolean, env: TerminalEnv, cmdlet?: string): { root: DirectoryNode; errors: OutputLine[] } {
  let root = state.root;
  const errors: OutputLine[] = [];
  for (const f of files) {
    const target = checkWritable({ ...state, root }, f, env, cmdlet);
    if ('error' in target) errors.push(target.error);
    else root = writeFileAt(root, target.path, text, append);
  }
  return { root, errors };
}

/** Value that follows a PowerShell parameter (`-FilePath x`), case-insensitive. */
function psParam(args: string[], ...names: string[]): string | undefined {
  const i = args.findIndex((a) => names.includes(a.toLowerCase()));
  return i >= 0 ? args[i + 1] : undefined;
}

/** A table printed by the simulator (`Get-Process`, `ps aux`): header line + `----` line. */
function splitHeader(lines: string[]): { header: string[]; rows: string[] } {
  return lines.length >= 2 && /^[\s-]+$/.test(lines[1]) && lines[1].includes('--')
    ? { header: lines.slice(0, 2), rows: lines.slice(2) }
    : { header: [], rows: lines };
}

function compareValues(a: string, b: string, numeric: boolean): number {
  if (numeric) return (parseFloat(a) || 0) - (parseFloat(b) || 0);
  return a.localeCompare(b);
}

/** A number of lines from `-n 5`, `-n5`, `-5` (head/tail), or the default. */
function lineCount(args: string[], fallback: number): number {
  const i = args.findIndex((a) => a === '-n');
  if (i >= 0) return parseInt(args[i + 1] ?? '', 10) || fallback;
  const attached = args.find((a) => /^-n?\d+$/.test(a));
  return attached ? parseInt(attached.replace(/^-n?/, ''), 10) : fallback;
}

/**
 * `sort`, `uniq` and `cut` (GNU): from their files, from standard input, or
 * both (`-`). `sort -o` and `uniq in out` write a file instead of the screen.
 */
/** A file's text for the text tools, or why it cannot be read. */
function readerFor(state: TerminalState, env: TerminalEnv): ReadText {
  return (p) => {
    const node = getNode(state.root, resolvePath(state, p));
    if (!node) return { error: 'missing' };
    if (node.type === 'directory') return { error: 'directory' };
    return readRefused(state, node, env) ? { error: 'denied' } : { content: charge(node.content) };
  };
}

function runTextTool(state: TerminalState, cmd: 'sort' | 'uniq' | 'cut' | 'wc' | 'base64' | 'sha256sum' | 'shasum', args: string[], stdin: string | undefined, env: TerminalEnv): CommandOutput {
  const read = readerFor(state, env);
  const result = ({ sort: runSort, uniq: runUniq, cut: runCut, wc: runWc, base64: runBase64, sha256sum: runSha256sum, shasum: runShasum })[cmd](args, stdin, read);
  if (!result.writeTo) return { lines: result.lines, newState: state, status: result.status };
  const typed = result.writeTo.path;
  const path = resolvePath(state, typed);
  const parent = getNode(state.root, path.slice(0, -1));
  const why = !parent || parent.type !== 'directory' ? 'No such file or directory'
    : getNode(state.root, path)?.type === 'directory' ? 'Is a directory' : undefined;
  if (why) {
    const text = cmd === 'sort' ? `sort: open failed: ${typed}: ${why}` : `${cmd}: ${typed}: ${why}`;
    return { lines: [{ text, type: 'error' }], newState: state, status: cmd === 'sort' ? 2 : 1 };
  }
  return { lines: [], newState: { ...state, root: writeFileAt(state.root, path, result.writeTo.lines.join('\n'), false) }, status: 0 };
}

/** Builtins of bash with no program of the same name on Ubuntu (`ls /usr/bin/cd` fails). */
const SHELL_BUILTINS = new Set(['cd', 'export', 'alias', 'unalias', 'unset', 'source', '.', 'exit', 'set', 'history', 'pushd', 'popd', 'dirs', 'jobs', 'fg', 'bg', 'umask', 'read', 'eval', 'exec', 'shopt', 'declare', 'local', 'type', 'hash']);

/**
 * What `find -exec`, `find -delete` and `xargs` need: the node at a path and a
 * way to run one command, both in a state that changes as those commands run.
 */
function commandRunner(start: TerminalState, env: TerminalEnv): { deps: FindDeps; state: () => TerminalState } {
  let s = start;
  return {
    deps: {
      node: (typed) => getNode(s.root, resolvePath(s, typed)) ?? undefined,
      account: (kind, name) => {
        // A number is a uid or gid: GNU find accepts any, 0 is root and 1000 the learner.
        if (/^\d+$/.test(name)) return name === '0' ? 'root' : name === '1000' ? s.user : name;
        return name === s.user || (kind === 'user' ? KNOWN_USERS.has(name) : knownGroup(name, env)) ? name : undefined;
      },
      run: (line) => {
        const name = parseArgs(line, expansionVars(s, env))[0] ?? '';
        // find and xargs start programs: a shell builtin (cd, export…) is not one.
        if (SHELL_BUILTINS.has(name)) return { lines: [], ok: false, notFound: true };
        const result = runSimple(s, line, env);
        s = result.newState;
        const notFound = result.lines.length === 1 && result.lines[0].text.startsWith(`${name}: commande introuvable.`);
        const ok = result.status !== undefined ? result.status === 0 : !result.lines.some((l) => l.type === 'error');
        return { lines: result.lines, ok, notFound };
      },
    },
    state: () => s,
  };
}

const runHelpNote = (cmd: string, option: string) => {
  const note = helpNote(cmd, option === '--help' ? 'help' : 'version');
  return { lines: note.lines, status: note.status };
};

/** `rmdir`: removes empty folders only (GNU coreutils 9.4's messages, captured 2 October 2026). */
function cmdRmdir(state: TerminalState, args: string[], env: TerminalEnv = 'linux'): CommandOutput {
  const fail = (...texts: string[]): CommandOutput => ({ lines: texts.map((text) => ({ text, type: 'error' as const })), newState: state, status: 1 });
  const help = "Try 'rmdir --help' for more information.";
  let parents = false;
  let verbose = false;
  let ignoreNonEmpty = false;
  const dirs: string[] = [];
  let options = true;
  for (const a of args) {
    if (options && a === '--') { options = false; continue; }
    if (options && a.startsWith('--')) {
      if (a === '--parents') parents = true;
      else if (a === '--verbose') verbose = true;
      else if (a === '--ignore-fail-on-non-empty') ignoreNonEmpty = true;
      else if (a === '--help' || a === '--version') return { ...runHelpNote('rmdir', a), newState: state };
      else return fail(`rmdir: unrecognized option '${a}'`, help);
      continue;
    }
    if (options && a.startsWith('-') && a !== '-') {
      for (const c of a.slice(1)) {
        if (c === 'p') parents = true;
        else if (c === 'v') verbose = true;
        else return fail(`rmdir: invalid option -- '${c}'`, help);
      }
      continue;
    }
    dirs.push(a);
  }
  if (!dirs.length) return fail('rmdir: missing operand', help);

  let s = state;
  const lines: OutputLine[] = [];
  let status = 0;
  const remove = (dir: string, parent = false): boolean => {
    const node = getNode(s.root, resolvePath(s, dir));
    const last = dir.replace(/\/+$/, '').split('/').pop();
    const why = last === '.' || last === '..' ? 'Invalid argument'
      : !node ? 'No such file or directory'
      : node.type !== 'directory' ? 'Not a directory'
      : Object.keys(node.children).length ? 'Directory not empty' : undefined;
    if (why) {
      if (!(why === 'Directory not empty' && ignoreNonEmpty)) {
        // BSD rmdir (macOS) names the folder without quotes: `rmdir: documents: Directory not empty`.
        const text = env === 'macos' ? `rmdir: ${dir}: ${why}` : `rmdir: failed to remove ${parent ? 'directory ' : ''}'${dir}': ${why}`;
        lines.push({ text, type: 'error' });
        status = 1;
      }
      return false;
    }
    if (verbose) lines.push({ text: `rmdir: removing directory, '${dir}'`, type: 'output' });
    const { newRoot } = cmdRm(s, ['-r', '--', dir]);
    if (newRoot) s = { ...s, root: newRoot };
    return true;
  };
  for (const dir of dirs) {
    if (!remove(dir) || !parents) continue;
    // -p: then each parent named in the path, a/b/c → a/b → a.
    let path = dir.replace(/\/+$/, '');
    while (path.includes('/')) {
      path = path.slice(0, path.lastIndexOf('/'));
      if (!path || !remove(path, true)) break;
    }
  }
  return { lines, newState: s, status };
}

/** A PowerShell table as the simulator prints it, with the blank lines that frame it (`Group-Object`). */
function framedTable(input: string[]): { lead: boolean; header: string[]; rows: string[]; trail: boolean } {
  const lead = input[0] === '';
  const trail = input.length > 1 && input[input.length - 1] === '';
  const { header, rows } = splitHeader(input.slice(lead ? 1 : 0, trail ? -1 : undefined));
  return { lead, header, rows, trail };
}

/**
 * One cell of a simulated PowerShell table. Group-Object's Name can hold
 * spaces, so its columns are read by position (Count is 5 wide, Name 25);
 * other tables have one-word cells.
 */
function tableCell(row: string, columns: string[], column: number): string {
  if (columns[0] === 'count' && columns[1] === 'name') {
    if (column === 0) return row.slice(0, 5).trim();
    if (column === 1) return (columns.length === 2 ? row.slice(6) : row.slice(6, 31)).trim();
    return row.slice(32);
  }
  return row.trim().split(/\s+/)[column] ?? '';
}

/** `diff a b` (GNU diffutils): from two files, or a file and standard input (`-`). */
function runDiffTool(state: TerminalState, args: string[], stdin: string | undefined, env: TerminalEnv): CommandOutput {
  const read = readerFor(state, env);
  const isDirectory = (p: string) => getNode(state.root, resolvePath(state, p))?.type === 'directory';
  const result = runDiff(args, stdin, read, isDirectory);
  return { lines: result.lines, newState: state, status: result.status };
}

/**
 * `Compare-Object (Get-Content a.txt) (Get-Content b.txt)` and its Windows
 * aliases `compare` and `diff`. A bare word is a string, not a file: `diff
 * a.txt b.txt` compares the two names, as the real PowerShell does.
 */
/** Compare-Object's own parameters, in the order PowerShell 7.7 lists them. */
const COMPARE_PARAMS = ['ReferenceObject', 'DifferenceObject', 'SyncWindow', 'Property', 'ExcludeDifferent', 'IncludeEqual', 'PassThru', 'Culture', 'CaseSensitive'];
const COMMON_PARAMS = ['Verbose', 'Debug', 'ErrorAction', 'WarningAction', 'InformationAction', 'ProgressAction', 'ErrorVariable', 'WarningVariable', 'InformationVariable', 'OutVariable', 'OutBuffer', 'PipelineVariable'];

function runCompareObject(state: TerminalState, rest: string): CommandOutput {
  const same = (lines: OutputLine[], status = 0): CommandOutput => ({ lines, newState: state, status });
  const token = /\s*(?:\(\s*(?:get-content|gc|cat|type)\s+(?:-path\s+)?('[^']*'|"[^"]*"|[^\s)]+)\s*\)|('[^']*'|"[^"]*"|[^\s]+))/iy;
  const lists: { reference?: string[]; difference?: string[] } = {};
  const switches = new Set<string>();
  const positional: string[][] = [];
  let pending: 'reference' | 'difference' | undefined;
  let m: RegExpExecArray | null;
  token.lastIndex = 0;
  const trimmedRest = rest.trim();
  while (token.lastIndex < trimmedRest.length && (m = token.exec(trimmedRest))) {
    const unquote = (t: string) => t.replace(/^(['"])(.*)\1$/, '$2');
    if (m[1] !== undefined) {
      const path = unquote(m[1]);
      const node = getNode(state.root, resolvePath(state, path));
      if (!node || node.type === 'directory') {
        return same([{ text: `Get-Content: Cannot find path '${displayPathForEnv(resolvePath(state, path), 'windows')}' because it does not exist.`, type: 'error' }], 1);
      }
      const lines = node.content === '' ? [] : charge(node.content).split('\n');
      if (pending) { lists[pending] = lines; pending = undefined; } else positional.push(lines);
      continue;
    }
    const word = m[2];
    const param = /^-(\w+)$/.exec(word)?.[1].toLowerCase();
    if (param) {
      // PowerShell resolves a prefix among the cmdlet's own parameters first,
      // then the common ones (-ErrorAction…); several own matches are ambiguous.
      const own = COMPARE_PARAMS.filter((n) => n.toLowerCase().startsWith(param));
      const exact = own.find((n) => n.toLowerCase() === param);
      if (own.length > 1 && !exact) {
        const all = [...own, ...COMMON_PARAMS.filter((n) => n.toLowerCase().startsWith(param))];
        return same([{ text: `Compare-Object: Parameter cannot be processed because the parameter name '${word.slice(1)}' is ambiguous. Possible matches include: ${all.map((n) => `-${n}`).join(' ')}.`, type: 'error' }], 1);
      }
      const name = exact ?? own[0];
      if (name === 'ReferenceObject') { pending = 'reference'; continue; }
      if (name === 'DifferenceObject') { pending = 'difference'; continue; }
      if (name === 'IncludeEqual' || name === 'ExcludeDifferent' || name === 'CaseSensitive') { switches.add(name.toLowerCase()); continue; }
      if (name || COMMON_PARAMS.some((n) => n.toLowerCase().startsWith(param))) {
        return same([{ text: `Le paramètre -${name ?? word.slice(1)} de Compare-Object n'est pas simulé dans ce terminal d'entraînement.`, type: 'info' }]);
      }
      return same([{ text: `Compare-Object: A parameter cannot be found that matches parameter name '${word.slice(1)}'.`, type: 'error' }], 1);
    }
    if (/^[$(@]/.test(word)) {
      return same([{ text: "Ce terminal d'entraînement simule Compare-Object sur des fichiers lus par Get-Content, (Get-Content a.txt), ou sur des mots. Les variables et les sous-expressions ne sont pas simulées.", type: 'info' }]);
    }
    const value = [unquote(word)];
    if (pending) { lists[pending] = value; pending = undefined; } else positional.push(value);
  }
  for (const list of positional) {
    if (!lists.reference) lists.reference = list;
    else if (!lists.difference) lists.difference = list;
  }
  if (!lists.reference || !lists.difference) {
    const missing = !lists.reference ? 'ReferenceObject' : 'DifferenceObject';
    return same([{ text: `Compare-Object: Cannot process command because of one or more missing mandatory parameters: ${missing}.`, type: 'error' }], 1);
  }
  const rows = compareLines(lists.reference, lists.difference, switches.has('casesensitive'))
    // -ExcludeDifferent alone still lists the equal lines (real pwsh 7.7).
    .filter((r) => (r.side === '==' ? switches.has('includeequal') || switches.has('excludedifferent') : !switches.has('excludedifferent')));
  return same(outLines(compareTable(rows)));
}

/** Script blocks (`Sort-Object { [int]$_ }`) are not simulated: say so rather than print a false error. */
function scriptBlockNote(cmdlet: string, args: string[]): OutputLine[] | null {
  return args.some((a) => a.startsWith('{'))
    ? [{ text: `Les blocs de script { … } de ${cmdlet} ne sont pas simulés dans ce terminal d'entraînement.`, type: 'info' }]
    : null;
}

/**
 * `Sort-Object` (and `sort`, its alias in PowerShell): plain lines of text
 * through psSortLines; a table by one of its columns (`Get-Process |
 * Sort-Object CPU -Descending`). Ties keep their order, as in PowerShell.
 */
function psSortObject(args: string[], input: string[]): { lines: OutputLine[]; status?: number } {
  const scriptBlock = scriptBlockNote('Sort-Object', args);
  if (scriptBlock) return { lines: scriptBlock };
  const table = framedTable(input);
  // Nothing came down the pipe (the command before it failed): nothing to sort, nothing to say.
  if (input.every((l) => l === '')) {
    const parsed = parsePsArgs(SORT_OBJECT, args);
    return 'switches' in parsed ? { lines: [] } : { lines: [parsed], status: 1 };
  }
  if (!table.header.length) {
    const result = psSortLines(args, input);
    return { lines: result.lines, status: result.status };
  }
  const parsed = parsePsArgs(SORT_OBJECT, args);
  if (!('switches' in parsed)) return { lines: [parsed], status: 1 };
  const columns = table.header[0].trim().split(/\s+/).map((h) => h.toLowerCase());
  const prop = parsed.values.Property?.toLowerCase();
  // Get-Process's Name is an alias of its ProcessName column.
  const wanted = prop === 'name' && !columns.includes('name') && columns.includes('processname') ? 'processname' : prop;
  const column = wanted ? columns.indexOf(wanted) : -1;
  const cell = (row: string) => (column >= 0 ? tableCell(row, columns, column) : row);
  const rows = table.rows.filter(Boolean);
  const numeric = rows.length > 0 && rows.every((r) => !Number.isNaN(parseFloat(cell(r))));
  const direction = parsed.switches.has('Descending') ? -1 : 1;
  let sorted = [...rows].sort((a, b) => direction * compareValues(cell(a), cell(b), numeric));
  if (parsed.values.Top !== undefined) sorted = sorted.slice(0, parseInt(parsed.values.Top, 10) || 0);
  else if (parsed.values.Bottom !== undefined) sorted = sorted.slice(Math.max(0, sorted.length - (parseInt(parsed.values.Bottom, 10) || 0)));
  return { lines: outLines([...(table.lead ? [''] : []), ...table.header, ...sorted, ...(table.trail ? [''] : [])]) };
}

/**
 * A command that reads standard input (the right side of `|`, or `< file`).
 * Commands that do not read it run as usual; unknown readers pass the text through.
 */
function runFilter(state: TerminalState, text: string, stdin: string, env: TerminalEnv): CommandOutput {
  const parts = parseArgs(text, expansionVars(state, env));
  const cmd = (parts[0] ?? '').toLowerCase();
  const args = parts.slice(1);
  const flags = args.filter((a) => a.startsWith('-'));
  const operands = args.filter((a) => !a.startsWith('-'));
  const input = stdin === '' ? [] : stdin.split('\n');
  const same = (lines: OutputLine[], s: TerminalState = state): CommandOutput => ({ lines, newState: s });

  switch (cmd) {
    case 'wc': {
      if (env !== 'windows') return runTextTool(state, 'wc', args, stdin, env);
      const { lines, words, bytes } = textCounts(stdin);
      if (flags.some((f) => f.includes('l'))) return same(outLines([String(lines)]));
      if (flags.some((f) => f.includes('w'))) return same(outLines([String(words)]));
      if (flags.some((f) => f.includes('c'))) return same(outLines([String(bytes)]));
      return same(outLines([`${lines} ${words} ${bytes}`]));
    }

    case 'grep': {
      const pattern = operands[0] ?? '';
      const ignoreCase = grepOption(flags, 'i', 'ignore-case');
      const regexResult = buildGrepRegex(pattern, ignoreCase ? 'i' : '');
      if (!regexResult.ok) return same([regexResult.error]);
      const invert = grepOption(flags, 'v', 'invert-match');
      const matches = input.map((line, i) => ({ line, i })).filter(({ line }) => regexResult.regex.test(line) !== invert);
      const status = matches.length ? 0 : 1;
      if (grepOption(flags, 'c', 'count')) return { ...same(outLines([String(matches.length)])), status };
      const numbered = grepOption(flags, 'n', 'line-number');
      return { ...same(outLines(matches.map(({ line, i }) => (numbered ? `${i + 1}:${line}` : line)))), status };
    }

    case 'select-string':
    case 'sls':
    case 'findstr': {
      // Select-String ignores case by default; findstr only with /I.
      const pattern = psParam(args, '-pattern') ?? args.find((a) => !a.startsWith('-') && !a.startsWith('/')) ?? '';
      const ignoreCase = cmd !== 'findstr' || args.some((a) => a.toLowerCase() === '/i');
      const regexResult = buildGrepRegex(pattern, ignoreCase ? 'i' : '');
      if (!regexResult.ok) return same([regexResult.error]);
      const invert = cmd !== 'findstr' && args.some((a) => /^-notm(a(t(ch?)?)?)?$/i.test(a));
      const matches = input.filter((line) => regexResult.regex.test(line) !== invert);
      return { ...same(outLines(matches)), status: matches.length ? 0 : 1 };
    }

    case 'base64':
    case 'sha256sum':
    case 'shasum':
      // GNU coreutils; PowerShell has neither (it uses [Convert] and Get-FileHash).
      if (env !== 'windows') return runTextTool(state, cmd, args, stdin, env);
      return runSimple(state, text, env);

    case 'sort':
    case 'uniq':
    case 'cut':
      // Under PowerShell, sort is Sort-Object; uniq and cut do not exist there.
      if (env !== 'windows') return runTextTool(state, cmd, args, stdin, env);
      if (cmd !== 'sort') return runSimple(state, text, env);
      return { ...psSortObject(args, input), newState: state };

    case 'sort-object':
      return { ...psSortObject(args, input), newState: state };

    case 'get-unique':
    case 'gu': {
      const result = psGetUnique(args, input);
      return { lines: result.lines, newState: state, status: result.status };
    }

    case 'group-object':
    case 'group': {
      const scriptBlock = scriptBlockNote('Group-Object', args);
      if (scriptBlock) return same(scriptBlock);
      const result = psGroupLines(args, input);
      return { lines: result.lines, newState: state, status: result.status };
    }

    case 'head':
      return same(outLines(input.slice(0, lineCount(args, 10))));

    case 'tail': {
      const n = lineCount(args, 10);
      return same(outLines(input.slice(Math.max(0, input.length - n))));
    }

    case 'select-object': {
      // A table keeps its title and the blank lines around it; only its rows are picked.
      const table = framedTable(input);
      const { lead, header, trail } = table;
      const framed = header.length > 0;
      // Plain lines keep their blank lines: only a table's frame is set aside.
      const rows = framed ? table.rows : input;
      const first = psParam(args, '-first');
      const last = psParam(args, '-last');
      const skip = parseInt(psParam(args, '-skip') ?? '0', 10) || 0;
      let picked = rows.slice(skip);
      // -Last picks before -Unique (`-Unique -Last 1` is the last line); -First after it.
      if (last !== undefined && first === undefined) picked = picked.slice(Math.max(0, picked.length - (parseInt(last, 10) || 0)));
      // -Unique keeps the first of each line, case included (-CaseInsensitive ignores it).
      if (args.some((a) => /^-u(n(i(q(ue?)?)?)?)?$/i.test(a))) {
        const caseInsensitive = args.some((a) => /^-caseinsensitive$/i.test(a));
        const key = (l: string) => (caseInsensitive ? l.toLowerCase() : l);
        picked = picked.filter((line, i) => picked.findIndex((other) => key(other) === key(line)) === i);
      }
      if (first !== undefined) picked = picked.slice(0, parseInt(first, 10) || 0);
      return same(outLines([...(framed && lead ? [''] : []), ...header, ...picked, ...(framed && trail ? [''] : [])]));
    }

    case 'measure-object':
    case 'measure': {
      const items = input.filter((l) => l.trim() !== '');
      const lower = flags.map((f) => f.toLowerCase());
      if (lower.some((f) => ['-line', '-word', '-character'].includes(f))) {
        const out: string[] = [];
        if (lower.includes('-line')) out.push(`Lines      : ${items.length}`);
        if (lower.includes('-word')) out.push(`Words      : ${stdin.split(/\s+/).filter(Boolean).length}`);
        if (lower.includes('-character')) out.push(`Characters : ${stdin.length}`);
        return same(outLines(out));
      }
      // PowerShell 7.6's list (1 October 2026): a blank line, then every property, empty ones included.
      return same(outLines(['', `Count             : ${items.length}`, ...['Average', 'Sum', 'Maximum', 'Minimum', 'StandardDeviation', 'Property'].map((p) => `${p.padEnd(17)} : `), '']));
    }

    case 'tee':
    case 'tee-object': {
      const append = flags.some((f) => ['-a', '--append', '-append'].includes(f.toLowerCase()));
      const files = cmd === 'tee'
        ? operands
        : [psParam(args, '-filepath', '-path', '-literalpath') ?? (psParam(args, '-variable') ? undefined : operands[0])].filter((f): f is string => !!f);
      const { root, errors } = writeFromPipe(state, files, stdin, append, env);
      return same([...outLines(input), ...errors], { ...state, root });
    }

    case 'sudo':
      if (env === 'windows' || !args.length || args[0].startsWith('-') || parts[0] !== cmd) return runSimple(state, text, env);
      // The first word is `sudo`, however it is quoted (`"sudo"`, `\\sudo`).
      return cmdSudo(args, state, env, { text: text.trim().replace(/^\S+\s+/, ''), stdin });

    case 'out-file':
    case 'set-content':
    case 'add-content': {
      const file = psParam(args, '-filepath', '-path', '-literalpath') ?? operands[0];
      if (!file) return same([{ text: `${parts[0]}: indiquez un fichier, par exemple ${parts[0]} sortie.txt`, type: 'error' }]);
      const append = cmd === 'add-content' || flags.some((f) => f.toLowerCase() === '-append');
      const { root, errors } = writeFromPipe(state, [file], stdin, append, env);
      return same(errors, { ...state, root });
    }

    case 'out-null':
      return same([]);

    case 'kill':
    case 'stop-process':
    case 'spps': {
      // On Windows `kill` is an alias of Stop-Process; bash's kill does not read its input.
      if (cmd === 'kill' && env !== 'windows') return runSimple(state, text, env);
      // The processes arrive through the pipe (`Get-Process node | Stop-Process`). Nothing is printed on success.
      let next = state;
      const lines: OutputLine[] = [];
      for (const row of input) {
        // A row of Get-Process (six figures, then Id and name) or a bare Id (`| Select-Object -ExpandProperty Id`).
        const id = row.match(/^\s*(?:\d+\s+){5}[\d.]+\s+(\d+)\s+\S+\s*$/)?.[1] ?? row.match(/^\s*(\d+)\s*$/)?.[1];
        if (!id) continue;
        const result = stopProcess(id, next, 'stop-process');
        next = result.newState;
        lines.push(...result.lines);
      }
      return same(lines, next);
    }

    case 'cat':
    case 'get-content':
    case 'gc':
      // With a file argument they read the file and ignore standard input.
      return operands.length ? runSimple(state, text, env) : same(outLines(input));

    case 'where-object':
    case 'where':
    case '?': {
      if (env !== 'windows' && cmd !== 'where-object') return runSimple(state, text, env);
      const rest = text.trim().replace(/^\S+/, '');
      const result = psWhereObject(rest, input, stdinIsObjects || framedTable(input).header.length > 0);
      return { lines: result.lines, newState: state, status: result.status };
    }

    case 'diff':
      if (env === 'windows') return runSimple(state, text, env);
      return runDiffTool(state, args, stdin, env);

    case 'less':
    case 'more':
    case 'format-list':
    case 'fl':
    case 'format-table':
    case 'ft':
    case 'out-host':
    case 'out-string':
    case 'jq':
      // Displayed as received: the simulator does not filter objects or JSON.
      return same(outLines(input));

    case 'claude':
      // `git diff | claude "…"`: the lessons teach the pattern; the tool runs on the learner's machine.
      return same([{ text: `(claude reçoit ${input.length} ligne(s) par le pipe — Claude Code n'est pas simulé dans ce terminal, essayez-le sur votre machine.)`, type: 'info' }]);

    case 'xargs': {
      if (env === 'windows') return runSimple(state, text, env);
      const runner = commandRunner(state, env);
      const result = runXargs(args, stdin, runner.deps);
      return { lines: result.lines, newState: { ...state, root: runner.state().root, git: runner.state().git }, status: result.status };
    }

    case 'sed':
    case 'awk':
    case 'tr':
      // Not simulated yet: say so rather than pretend the text was transformed.
      return same([...outLines(input), { text: `(${cmd} n'est pas encore simulé : le texte passe tel quel.)`, type: 'info' }]);

    default:
      // A command that does not read standard input runs as usual (`echo x | mkdir d`).
      return runSimple(state, text, env);
  }
}

/** Runs `a | b | c` with its redirections; `ok` is the status of the last command. */
function runPipeline(state: TerminalState, stages: Stage[], env: TerminalEnv): PipelineResult {
  let s = state;
  let screen: OutputLine[] = [];
  let piped: string | undefined;
  let ok = true;
  let clear = false;

  // Objects from Get-ChildItem & co. stay objects through Sort-Object or
  // Select-Object, until a cmdlet turns them into text.
  let upstreamObjects = false;
  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    const isLast = i === stages.length - 1;
    // Every command of a pipeline starts in the caller's directory and variables;
    // only the files written by earlier commands are shared.
    const base: TerminalState = i === 0 ? state : { ...state, root: s.root, git: s.git, ...(s.processes ? { processes: s.processes } : {}) };
    const fds: Record<Fd, Sink> = { 1: isLast ? { kind: 'screen' } : { kind: 'pipe' }, 2: { kind: 'screen' } };
    const files = new Map<string, OpenFile>();
    let openError: OutputLine | undefined;

    for (const r of stage.redirects) {
      if (r.kind === 'dup') {
        fds[r.fd] = fds[r.to];
        continue;
      }
      const named = redirectTarget(base, r.raw, r.target, env);
      if ('error' in named) { openError = named.error; break; }
      let sink: Sink;
      if (isNullDevice(named.target, env)) {
        sink = { kind: 'null' };
      } else {
        const target = checkWritable(base, named.target, env);
        if ('error' in target) { openError = target.error; break; }
        const key = target.path.join('/');
        if (!files.has(key)) files.set(key, { path: target.path, typed: named.target, append: r.append, chunks: [] });
        sink = { kind: 'file', key };
      }
      if (r.fd === 'both') { fds[1] = sink; fds[2] = sink; } else fds[r.fd] = sink;
    }

    let stdin = piped;
    if (!openError && stage.stdinFile !== undefined) {
      const named = redirectTarget(base, stage.stdinRaw ?? stage.stdinFile, stage.stdinFile, env);
      if ('error' in named) openError = named.error;
      else {
        const node = getNode(base.root, resolvePath(base, named.target));
        if (node?.type === 'file') stdin = charge(node.content);
        else openError = openFailure(named.target, node ? 'Is a directory' : 'No such file or directory', env);
      }
    }

    piped = '';
    if (openError) {
      // Like bash: a redirection that cannot be opened stops this command only.
      screen.push(openError);
      ok = false;
      continue;
    }

    const outerTerminal = stdoutIsTerminal;
    const outerFormatted = stdoutIsFormatted;
    const nextCmd = isLast ? '' : (stages[i + 1].text.trim().split(/\s+/)[0] ?? '').toLowerCase();
    stdoutIsTerminal = outerTerminal && fds[1].kind === 'screen';
    stdoutIsFormatted = outerFormatted && (fds[1].kind !== 'pipe' || FORMATTING_CMDLETS.has(nextCmd));
    const stageCmd = (stage.text.trim().split(/\s+/)[0] ?? '').toLowerCase();
    stdinIsObjects = env === 'windows' && i > 0 && upstreamObjects;
    if (OBJECT_CMDLETS.has(stageCmd)) upstreamObjects = true;
    else if (!OBJECT_PASSING_CMDLETS.has(stageCmd)) upstreamObjects = false;
    let result: CommandOutput;
    try {
      result = stdin !== undefined ? runFilter(base, stage.text, stdin, env) : runSimple(base, stage.text, env);
    } finally {
      stdoutIsTerminal = outerTerminal;
      stdoutIsFormatted = outerFormatted;
      stdinIsObjects = false;
    }
    if (result.clear) { screen = []; clear = true; }
    ok = result.status !== undefined ? result.status === 0 : !result.lines.some((l) => l.type === 'error');

    const toPipe: string[] = [];
    for (const line of result.lines) {
      // Simulator notes are for the learner, never part of a stream.
      // Write-Host output goes to the host, past any `>` or `|`.
      const sink = line.type === 'info' || (result.toHost && line.type !== 'error') ? { kind: 'screen' as const } : fds[line.type === 'error' ? 2 : 1];
      if (sink.kind === 'screen') screen.push(line);
      else if (sink.kind === 'pipe') toPipe.push(line.text);
      else if (sink.kind === 'file') files.get(sink.key)!.chunks.push(line.text);
    }
    piped = toPipe.join('\n');

    s = result.newState;
    for (const f of files.values()) s = { ...s, root: writeFileAt(s.root, f.path, f.chunks.join('\n'), f.append) };
  }

  // Each command of a real pipeline runs in a subshell: only what it changes outside
  // the shell stays, files on disk and processes of the machine (`… | Stop-Process`).
  const newState = stages.length > 1 ? { ...state, root: s.root, git: s.git, ...(s.processes ? { processes: s.processes } : {}), ...(s.sudoAuthenticated ? { sudoAuthenticated: true } : {}) } : s;
  return { lines: screen, newState, ok, clear };
}

function syntaxError(message: string, env: TerminalEnv): OutputLine {
  return { text: env === 'windows' ? `ParserError: ${message}` : `bash: ${message}`, type: 'error' };
}

/** A full command line: `a && b; c | d > f`. */
function runLine(state: TerminalState, line: string, env: TerminalEnv): CommandOutput {
  const parsed = parseCommandLine(line, env);
  if (!parsed.ok) return { lines: [syntaxError(parsed.error, env)], newState: state };
  // Plain command: exactly the historical path, character for character.
  if (isPlainCommand(parsed.list)) return runSimple(state, line, env);

  let s = state;
  let screen: OutputLine[] = [];
  let lastOk = true;
  let clear = false;
  for (const item of parsed.list) {
    if (item.op === '&&' && !lastOk) continue;
    if (item.op === '||' && lastOk) continue;
    const r = runPipeline(s, item.stages, env);
    if (r.clear) { screen = []; clear = true; }
    screen = [...screen, ...r.lines];
    s = r.newState;
    lastOk = r.ok;
  }
  return { lines: screen, newState: s, clear: clear || undefined };
}

// ─── Help & Man (env-aware) ───────────────────────────────────────────────────

type CmdHelp = {
  synopsis: string;
  description: string;
  options?: string[];
  examples?: Partial<Record<TerminalEnv, string[]>>;
};

const CMD_HELP: Record<string, CmdHelp> = {
  pwd: {
    synopsis: 'pwd',
    description: 'Affiche le chemin absolu du répertoire courant.',
    examples: {
      linux: ['pwd  →  /home/user/documents'],
      macos: ['pwd  →  /Users/user/documents'],
      windows: ['Get-Location  →  C:\\Users\\user\\Documents', 'gl           (alias court)'],
    },
  },
  ls: {
    synopsis: 'ls [-la] [chemin]',
    description: 'Liste le contenu d\'un répertoire.',
    options: ['-l  format long (permissions, taille, date)', '-a  inclure les fichiers cachés'],
    examples: {
      linux: ['ls', 'ls -la', 'ls documents/'],
      macos: ['ls', 'ls -la', 'ls -G  (couleurs)'],
      windows: ['Get-ChildItem', 'dir', 'gci -Hidden  (fichiers cachés)'],
    },
  },
  cd: {
    synopsis: 'cd [répertoire]',
    description: 'Change le répertoire courant. Sans argument, retourne dans ~.',
    options: ['..   répertoire parent', '~    répertoire home', '/    racine'],
    examples: {
      linux: ['cd documents', 'cd ..', 'cd ~', 'cd /tmp'],
      macos: ['cd documents', 'cd ..', 'cd ~', 'cd /private/tmp'],
      windows: ['Set-Location documents', 'sl ..', 'cd ~'],
    },
  },
  mkdir: {
    synopsis: 'mkdir [-p] nom',
    description: 'Crée un ou plusieurs répertoires.',
    options: ['-p  crée les répertoires parents si nécessaire'],
    examples: {
      linux: ['mkdir projets', 'mkdir -p a/b/c'],
      macos: ['mkdir projets', 'mkdir -p a/b/c'],
      windows: ['New-Item -ItemType Directory -Name projets', 'md projets'],
    },
  },
  touch: {
    synopsis: 'touch fichier',
    description: 'Crée un fichier vide ou met à jour sa date.',
    examples: {
      linux: ['touch notes.txt', 'touch a.txt b.txt'],
      macos: ['touch notes.txt'],
      windows: ['New-Item -ItemType File -Name notes.txt', 'ni notes.txt'],
    },
  },
  cat: {
    synopsis: 'cat fichier [fichier2...]',
    description: 'Affiche le contenu d\'un ou plusieurs fichiers.',
    examples: {
      linux: ['cat notes.txt', 'cat a.txt b.txt'],
      macos: ['cat notes.txt'],
      windows: ['Get-Content notes.txt', 'gc notes.txt'],
    },
  },
  echo: {
    synopsis: 'echo texte',
    description: 'Affiche du texte dans le terminal. Supporte la redirection.',
    examples: {
      linux: ['echo "Bonjour"', 'echo "texte" > fichier.txt'],
      macos: ['echo "Bonjour"', 'echo "texte" > fichier.txt'],
      windows: ['Write-Host "Bonjour"', 'Write-Output "texte"'],
    },
  },
  rm: {
    synopsis: 'rm [-r] fichier',
    description: 'Supprime un fichier ou un répertoire.',
    options: ['-r  suppression récursive d\'un répertoire'],
    examples: {
      linux: ['rm notes.txt', 'rm -r dossier/'],
      macos: ['rm notes.txt', 'rm -r dossier/'],
      windows: ['Remove-Item notes.txt', 'del notes.txt', 'Remove-Item -Recurse dossier'],
    },
  },
  cp: {
    synopsis: 'cp [-r] source destination',
    description: 'Copie un fichier ou répertoire.',
    options: ['-r  copie récursive d\'un répertoire'],
    examples: {
      linux: ['cp a.txt b.txt', 'cp -r src/ dst/'],
      macos: ['cp a.txt b.txt', 'cp -r src/ dst/'],
      windows: ['Copy-Item a.txt b.txt', 'copy a.txt b.txt'],
    },
  },
  mv: {
    synopsis: 'mv source destination',
    description: 'Déplace ou renomme un fichier.',
    examples: {
      linux: ['mv a.txt b.txt', 'mv a.txt dossier/'],
      macos: ['mv a.txt b.txt'],
      windows: ['Move-Item a.txt b.txt', 'move a.txt b.txt'],
    },
  },
  grep: {
    synopsis: 'grep [-ni] motif fichier',
    description: 'Recherche les lignes correspondant à un motif dans un fichier.',
    options: ['-n  afficher les numéros de lignes', '-i  ignorer la casse'],
    examples: {
      linux: ['grep "erreur" log.txt', 'grep -ni "TODO" script.sh'],
      macos: ['grep "erreur" log.txt', 'grep -in "TODO" script.sh'],
      windows: ['Select-String "erreur" log.txt', 'sls -Pattern "TODO" -Path script.ps1'],
    },
  },
  head: {
    synopsis: 'head [-n N] fichier',
    description: 'Affiche les premières lignes d\'un fichier (10 par défaut).',
    options: ['-n N  afficher les N premières lignes'],
    examples: {
      linux: ['head notes.txt', 'head -n 5 notes.txt'],
      macos: ['head notes.txt', 'head -n 5 notes.txt'],
      windows: ['Get-Content notes.txt -TotalCount 10', 'gc notes.txt | Select-Object -First 5'],
    },
  },
  tail: {
    synopsis: 'tail [-n N] fichier',
    description: 'Affiche les dernières lignes d\'un fichier (10 par défaut).',
    options: ['-n N  afficher les N dernières lignes'],
    examples: {
      linux: ['tail notes.txt', 'tail -n 5 notes.txt'],
      macos: ['tail notes.txt', 'tail -n 5 notes.txt'],
      windows: ['Get-Content notes.txt -Tail 10', 'gc notes.txt | Select-Object -Last 5'],
    },
  },
  wc: {
    synopsis: 'wc [-lwc] fichier',
    description: 'Compte les lignes, mots et octets d\'un fichier.',
    options: ['-l  lignes seulement', '-w  mots seulement', '-c  octets seulement'],
    examples: {
      linux: ['wc notes.txt', 'wc -l notes.txt'],
      macos: ['wc notes.txt', 'wc -l notes.txt'],
      windows: ['(Get-Content notes.txt).Count  # lignes', 'gc notes.txt | Measure-Object -Word'],
    },
  },
  chmod: {
    synopsis: 'chmod mode fichier',
    description: 'Change les permissions d\'un fichier ou répertoire.',
    options: ['755  rwxr-xr-x (exécutable)', '644  rw-r--r-- (lecture)', '+x  ajouter l\'exécution'],
    examples: {
      linux: ['chmod 755 script.sh', 'chmod +x script.sh'],
      macos: ['chmod 755 script.sh', 'chmod +x script.sh'],
      windows: ['# Permissions gérées via ACL sous Windows', 'icacls fichier.txt /grant User:F'],
    },
  },
  whoami: {
    synopsis: 'whoami',
    description: 'Affiche le nom de l\'utilisateur courant.',
    examples: {
      linux: ['whoami  →  user'],
      macos: ['whoami  →  user'],
      windows: ['whoami', '$env:USERNAME'],
    },
  },
  ps: {
    synopsis: 'ps [aux]',
    description: 'Liste les processus en cours d\'exécution.',
    options: ['aux  afficher tous les processus avec détails'],
    examples: {
      linux: ['ps', 'ps aux', 'ps aux | grep node'],
      macos: ['ps', 'ps aux', 'ps aux | grep node'],
      windows: ['Get-Process', 'gps', 'Get-Process node'],
    },
  },
  kill: {
    synopsis: 'kill PID',
    description: 'Envoie un signal à un processus (par défaut SIGTERM).',
    examples: {
      linux: ['kill 2048', 'kill -9 2048  (SIGKILL)'],
      macos: ['kill 2048', 'kill -9 2048'],
      windows: ['Stop-Process -Id 2048', 'Stop-Process -Name node'],
    },
  },
  history: {
    synopsis: 'history',
    description: 'Affiche l\'historique des commandes de la session.',
    examples: {
      linux: ['history', 'history | grep cd'],
      macos: ['history', 'history | grep cd'],
      windows: ['Get-History', 'history'],
    },
  },
  clear: {
    synopsis: 'clear',
    description: 'Efface l\'écran du terminal.',
    examples: {
      linux: ['clear'],
      macos: ['clear'],
      windows: ['Clear-Host', 'cls', 'clear'],
    },
  },
  man: {
    synopsis: 'man commande',
    description: 'Affiche l\'aide d\'une commande. Équivalent de "help <commande>".',
    examples: {
      linux: ['man ls', 'man grep'],
      macos: ['man ls', 'man grep'],
      windows: ['Get-Help Get-ChildItem', 'help ls'],
    },
  },
  brew: {
    synopsis: 'brew install|update|list [paquet]',
    description: 'Gestionnaire de paquets Homebrew (macOS).',
    examples: {
      macos: ['brew install wget', 'brew update', 'brew list'],
    },
  },
  winget: {
    synopsis: 'winget install|list [paquet]',
    description: 'Gestionnaire de paquets Windows (winget).',
    examples: {
      windows: ['winget install git', 'winget list'],
    },
  },
  open: {
    synopsis: 'open fichier|dossier|URL',
    description: 'Ouvre un fichier, dossier ou URL avec l\'application par défaut (macOS).',
    examples: {
      macos: ['open notes.txt', 'open .', 'open https://example.com'],
    },
  },
  chown: {
    synopsis: 'chown [user][:group] fichier...',
    description: 'Change le propriétaire et/ou le groupe d\'un fichier (requiert sudo).',
    examples: {
      linux: ['sudo chown alice documents/notes.txt', 'sudo chown alice:devs documents/notes.txt', 'sudo chown -R user:user projets/'],
      macos: ['sudo chown alice documents/notes.txt', 'sudo chown -R user:staff projets/'],
    },
  },
  sudo: {
    synopsis: 'sudo commande [args...]',
    description: 'Exécute une commande avec les droits superutilisateur (root). Principe du moindre privilège.',
    options: [
      '-i  : ouvrir un shell root interactif',
      '-l  : lister les commandes autorisées',
      '-s  : shell root sans changer de répertoire',
    ],
    examples: {
      linux: ['sudo apt update', 'sudo chmod 600 ~/.ssh/id_rsa', 'sudo -i'],
      macos: ['sudo brew install htop', 'sudo dscacheutil -flushcache', 'sudo -i'],
    },
  },
  top: {
    synopsis: 'top',
    description: 'Affiche les processus en temps réel avec leur consommation CPU/mémoire. q=quitter, k=kill, M=tri mémoire.',
    examples: {
      linux: ['top', 'htop'],
      macos: ['top', 'top -o cpu'],
      windows: ['Get-Process | Sort-Object CPU -Descending | Select-Object -First 10'],
    },
  },
  tee: {
    synopsis: 'tee [-a] fichier...',
    description: 'Lit stdin et écrit simultanément vers stdout et vers un fichier. -a pour ajouter.',
    examples: {
      linux: ['ls -la | tee liste.txt', 'npm run build 2>&1 | tee build.log', 'cat fichier | tee -a log.txt'],
      macos: ['ls -la | tee liste.txt', 'make install 2>&1 | tee install.log'],
      windows: ['Get-ChildItem | Tee-Object -FilePath liste.txt', 'npm run build | Tee-Object -FilePath build.log'],
    },
  },
  jobs: {
    synopsis: 'jobs',
    description: 'Liste les processus lancés en arrière-plan dans le shell courant.',
    examples: {
      linux: ['jobs', 'npm run dev &  # puis jobs pour voir'],
      macos: ['jobs', 'python3 script.py & ; jobs'],
      windows: ['Get-Job', 'Start-Job { npm run dev } ; Get-Job'],
    },
  },
  export: {
    synopsis: 'export [NOM[=VALEUR]]',
    description: 'Définit ou affiche les variables d\'environnement exportées.',
    examples: {
      linux: ['export GREETING=Hello', 'export PATH=$PATH:/opt/bin', 'export'],
      macos: ['export GREETING=Hello', 'export NODE_ENV=development', 'export'],
    },
  },
  env: {
    synopsis: 'env',
    description: 'Affiche toutes les variables d\'environnement.',
    examples: {
      linux: ['env', 'env | grep PATH'],
      macos: ['env', 'env | grep USER'],
      windows: ['Get-ChildItem Env:', 'Get-ChildItem Env: | Where-Object { $_.Name -eq "PATH" }'],
    },
  },
  printenv: {
    synopsis: 'printenv [NOM...]',
    description: 'Affiche la valeur d\'une ou plusieurs variables d\'environnement.',
    examples: {
      linux: ['printenv PATH', 'printenv USER HOME', 'printenv'],
      macos: ['printenv PATH', 'printenv SHELL'],
    },
  },
  source: {
    synopsis: 'source fichier  ou  . fichier',
    description: 'Exécute un fichier de configuration dans le shell courant (recharge .bashrc, .zshrc, etc.).',
    examples: {
      linux: ['source ~/.bashrc', '. ~/.profile'],
      macos: ['source ~/.zshrc', '. ~/.profile'],
    },
  },
  crontab: {
    synopsis: 'crontab [-l] [-e] [-r]',
    description: 'Gère les tâches planifiées (cron jobs). -l liste, -e édite, -r supprime.',
    examples: {
      linux: ['crontab -l', 'crontab -e'],
      macos: ['crontab -l', 'crontab -e'],
    },
  },
  uname: {
    synopsis: 'uname [-a]',
    description: 'Affiche les informations du système (nom, version, architecture).',
    examples: {
      linux: ['uname', 'uname -a'],
    },
  },
  date: {
    synopsis: 'date',
    description: 'Affiche la date et l\'heure courante.',
    examples: {
      linux: ['date'],
      macos: ['date'],
    },
  },
  pbcopy: {
    synopsis: 'pbcopy / pbpaste',
    description: 'Copie stdin vers / colle depuis le presse-papiers (macOS).',
    examples: {
      macos: ['echo "texte" | pbcopy', 'pbpaste'],
    },
  },
};

// Alias map: maps PS cmdlet names / aliases back to CMD_HELP keys
const CMD_HELP_ALIASES: Record<string, string> = {
  'get-location': 'pwd', 'gl': 'pwd',
  'set-location': 'cd', 'sl': 'cd',
  'get-childitem': 'ls', 'gci': 'ls', 'dir': 'ls',
  'get-content': 'cat', 'gc': 'cat',
  'new-item': 'touch', 'ni': 'touch',
  'copy-item': 'cp', 'cpi': 'cp', 'copy': 'cp',
  'move-item': 'mv', 'mi': 'mv', 'move': 'mv',
  'remove-item': 'rm', 'ri': 'rm', 'del': 'rm', 'erase': 'rm',
  'write-host': 'echo', 'write-output': 'echo',
  'get-process': 'ps', 'gps': 'ps',
  'stop-process': 'kill', 'spps': 'kill', 'taskkill': 'kill',
  'select-string': 'grep', 'sls': 'grep',
  'clear-host': 'clear', 'cls': 'clear', 'md': 'mkdir',
  'tee-object': 'tee',
};

function toPascalCase(s: string): string {
  return s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('-');
}

function getHelpText(env: TerminalEnv = 'linux'): string {
  // Reverse alias map: CMD_HELP key → list of PS aliases (insertion order preserved)
  const reverseAliases: Record<string, string[]> = {};
  for (const [alias, key] of Object.entries(CMD_HELP_ALIASES)) {
    (reverseAliases[key] ??= []).push(alias);
  }

  const COL = 28;
  // Commands whose bash synopsis would be misleading in Windows context —
  // they are covered by the specialByEnv.windows entries instead
  const SKIP_WINDOWS = new Set(['jobs', 'export', 'env', 'printenv', 'source']);

  const cmdLines: string[] = [];
  for (const [key, entry] of Object.entries(CMD_HELP)) {
    if (!entry.examples?.[env]) continue;
    if (env === 'windows' && SKIP_WINDOWS.has(key)) continue;

    let synopsis: string;
    if (env === 'windows') {
      const aliases = reverseAliases[key] ?? [];
      const fullName = aliases.find((a) => a.includes('-'));
      const shortAlias = aliases.find((a) => !a.includes('-'));
      synopsis = fullName
        ? shortAlias ? `${toPascalCase(fullName)} (${shortAlias})` : toPascalCase(fullName)
        : entry.synopsis;
    } else {
      synopsis = entry.synopsis;
    }
    cmdLines.push(`  ${synopsis.padEnd(COL)}${entry.description}`);
  }

  const specialByEnv: Record<TerminalEnv, string[]> = {
    linux: [
      `  ${'man [commande]'.padEnd(COL)}Manuel d'une commande`,
      `  ${'help [commande]'.padEnd(COL)}Aide sur une commande`,
      `  ${'about'.padEnd(COL)}Informations sur le projet`,
      `  ${'hall-of-fame'.padEnd(COL)}Liste des contributeurs`,
    ],
    macos: [
      `  ${'help [commande]'.padEnd(COL)}Aide sur une commande`,
      `  ${'about'.padEnd(COL)}Informations sur le projet`,
    ],
    windows: [
      `  ${'$env:VAR = "val"'.padEnd(COL)}Définir une variable d'environnement`,
      `  ${'Get-ChildItem Env:'.padEnd(COL)}Lister toutes les variables d'env`,
      `  ${'Start-Job { ... }'.padEnd(COL)}Lancer un job en arrière-plan`,
      `  ${'Get-Job / Stop-Job'.padEnd(COL)}Gérer les jobs PowerShell`,
      `  ${'help [commande]'.padEnd(COL)}Aide sur une commande`,
      `  ${'about'.padEnd(COL)}Informations sur le projet`,
    ],
  };

  const HEADERS: Record<TerminalEnv, string> = {
    linux:   'Commandes disponibles — Linux / bash:',
    macos:   'Commandes disponibles — macOS / zsh:',
    windows: 'Commandes disponibles — PowerShell / Windows:',
  };

  const TIPS: Record<TerminalEnv, string> = {
    linux: `─────────────────────────────────────────────────────────────
💡 Dans un vrai terminal Linux, cherche de l'aide avec :
  man <commande>       # manuel complet (q pour quitter)
  <commande> --help    # aide rapide
  whatis <commande>    # description en une ligne
  apropos <mot-clé>    # trouver une commande par description`,
    macos: `─────────────────────────────────────────────────────────────
💡 Dans un vrai terminal macOS, cherche de l'aide avec :
  man <commande>       # manuel complet (q pour quitter)
  <commande> --help    # aide rapide
  whatis <commande>    # description en une ligne
  apropos <mot-clé>    # trouver une commande par description`,
    windows: `─────────────────────────────────────────────────────────────
💡 Dans un vrai PowerShell, cherche de l'aide avec :
  Get-Help <commande>   # aide complète (ex: Get-Help Get-ChildItem)
  <commande> -?         # aide rapide
  Get-Command           # lister toutes les commandes disponibles
  Get-Member            # explorer les propriétés et méthodes d'un objet`,
  };

  return [HEADERS[env], ...cmdLines, ...specialByEnv[env], '', TIPS[env]].join('\n');
}

function getCmdHelp(cmdName: string, env: TerminalEnv = 'linux'): OutputLine[] | null {
  const key = CMD_HELP_ALIASES[cmdName] ?? cmdName;
  const entry = CMD_HELP[key];
  if (!entry) return null;

  const lines: OutputLine[] = [
    { text: `${key.toUpperCase()} — ${entry.synopsis}`, type: 'info' },
    { text: '', type: 'output' },
    { text: entry.description, type: 'output' },
  ];

  if (entry.options?.length) {
    lines.push({ text: '', type: 'output' });
    lines.push({ text: 'Options :', type: 'info' });
    entry.options.forEach((o) => lines.push({ text: `  ${o}`, type: 'output' }));
  }

  const envExamples = entry.examples?.[env] ?? entry.examples?.linux;
  if (envExamples?.length) {
    lines.push({ text: '', type: 'output' });
    lines.push({ text: 'Exemples :', type: 'info' });
    envExamples.forEach((e) => lines.push({ text: `  ${e}`, type: 'output' }));
  }

  return lines;
}

// ─── Main Command Processor ───────────────────────────────────────────────────

export function processCommand(state: TerminalState, input: string, env: TerminalEnv = 'linux'): CommandOutput {
  let trimmed = input.trim();
  let expandedFrom: OutputLine | null = null;

  // Bash history expansion: `!!` is the previous command (`sudo !!`), outside single quotes.
  if (env !== 'windows' && hasHistoryBang(trimmed)) {
    const previous = state.commandHistory[state.commandHistory.length - 1];
    if (previous === undefined) return { lines: [{ text: 'bash: !!: event not found', type: 'error' }], newState: state };
    trimmed = expandHistoryBang(trimmed, previous);
    // Bash prints the expanded line before running it.
    expandedFrom = { text: trimmed, type: 'info' };
  }

  // Ubuntu's .bashrc sets HISTCONTROL=ignoreboth, Oh My Zsh hist_ignore_space and hist_ignore_dups:
  // a line typed with a leading space, or the same as the one before, stays out of the history.
  // PowerShell keeps everything.
  const unrecorded = env !== 'windows' && (/^\s/.test(input) || state.commandHistory[state.commandHistory.length - 1] === trimmed);
  const newHistory = trimmed && !unrecorded ? [...state.commandHistory, trimmed] : state.commandHistory;
  const newState: TerminalState = { ...state, commandHistory: newHistory };

  // History keeps the line as typed, comment included; only the code before `#` runs.
  // A trailing `;` ends the list with nothing after it (`echo c;`, `echo c;# note`); `\;` stays (find -exec).
  const stripped = stripComment(trimmed, env).replace(env === 'windows' ? /(?<!`);\s*$/ : /(?<!\\);\s*$/, '').trimEnd();
  // `(Get-PSReadLineOption).HistorySavePath`: where PSReadLine keeps its history file.
  const code = env === 'windows' ? stripped.replace(/\(\s*get-psreadlineoption\s*\)\.historysavepath\b/gi, PSREADLINE_HISTORY) : stripped;
  if (!code) return { lines: expandedFrom ? [expandedFrom] : [], newState };
  const wasWindows = windowsPaths;
  windowsPaths = env === 'windows';
  let result: CommandOutput;
  // A line can run others (`sudo`, `xargs`, scripts): they share its budget.
  if (lineDepth === 0) charged = 0;
  lineDepth++;
  try {
    result = runLine(newState, code, env);
  } catch (e) {
    if (!(e instanceof LineTooLarge) || lineDepth > 1) throw e;
    // Nothing the line did is kept: half-written files would be harder to explain.
    result = { lines: [{ text: "Ce terminal d'entraînement s'arrête là : la commande produit trop de texte.", type: 'error' }], newState, status: 1 };
  } finally {
    lineDepth--;
    windowsPaths = wasWindows;
  }
  return expandedFrom && !result.clear ? { ...result, lines: [expandedFrom, ...result.lines] } : result;
}

/** `!!` outside single quotes. */
function hasHistoryBang(line: string): boolean {
  return splitSingleQuoted(line).some((part, i) => i % 2 === 0 && part.includes('!!'));
}

function expandHistoryBang(line: string, previous: string): string {
  return splitSingleQuoted(line).map((part, i) => (i % 2 === 0 ? part.split('!!').join(previous) : `'${part}'`)).join('');
}

/** Even indexes: outside single quotes; odd indexes: the quoted text, quotes removed. */
function splitSingleQuoted(line: string): string[] {
  return line.split("'");
}

/** PowerShell aliases whose cmdlet behaves differently from the Unix command of the same name. */
const PS_ALIASES: Record<string, string> = {
  ls: 'get-childitem',
  cp: 'copy-item',
  mv: 'move-item',
  rm: 'remove-item',
  rmdir: 'remove-item',
  rd: 'remove-item',
  cd: 'set-location',
  chdir: 'set-location',
  mkdir: 'md',
  cat: 'get-content',
  type: 'get-content',
  history: 'get-history',
  h: 'get-history',
};

/** PowerShell cmdlets that only work on piped input, by every name they answer to. */
const INPUT_CMDLETS = new Map<string, PsCmdlet>([
  ['sort', SORT_OBJECT], ['sort-object', SORT_OBJECT], ['get-unique', GET_UNIQUE], ['gu', GET_UNIQUE],
  ['group-object', GROUP_OBJECT], ['group', GROUP_OBJECT],
]);

/** The command name as typed (not lower-cased): that is what a real shell repeats. */
function commandNotFound(typed: string, state: TerminalState): CommandOutput {
  return { lines: [{ text: `${typed}: commande introuvable. Tapez 'help' pour la liste des commandes.`, type: 'error' }], newState: state };
}

/** One command, without list, pipe or redirection — the shell layer handles those. */
function runSimple(state: TerminalState, trimmed: string, env: TerminalEnv): CommandOutput {
  let newState = state;

  // PowerShell $env: assignment: `$env:VAR = "value"`, or `+=` to append (`$env:Path += ";C:\outils"`).
  // Like PowerShell, an assignment prints nothing.
  const psEnvSet = trimmed.match(/^\$env:([A-Za-z_][A-Za-z0-9_]*)\s*(\+?=)\s*(.*)$/);
  if (psEnvSet) {
    const [, varName, operator, rawValue] = psEnvSet;
    // Double quotes expand `$env:X` (`"$env:PATH;C:\outils"`); single quotes keep it literal.
    const shown = varsForEnv(newState.envVars, env);
    const unquoted = rawValue.replace(/^["']|["']$/g, '');
    const varValue = rawValue.startsWith("'")
      ? unquoted
      : unquoted.replace(/\$env:([A-Za-z_][A-Za-z0-9_]*)/g, (_, ref: string) => {
          const k = envKey(shown, ref);
          return Object.prototype.hasOwnProperty.call(shown, k) ? shown[k] : '';
        });
    // Environment variable names are case-insensitive on Windows: `$env:Path` is PATH.
    const existing = envKey(shown, varName);
    const before = Object.prototype.hasOwnProperty.call(shown, existing) ? shown[existing] : '';
    const value = capValue(operator === '+=' ? before + varValue : varValue);
    return { lines: [], newState: { ...newState, envVars: { ...newState.envVars, [existing]: value } } };
  }

  // Handle PowerShell standalone $env:VAR read
  const psEnvGet = trimmed.match(/^\$env:([A-Za-z_][A-Za-z0-9_]*)$/);
  if (psEnvGet) {
    const [, varName] = psEnvGet;
    const shown = varsForEnv(newState.envVars, env);
    const value = shown[envKey(shown, varName)];
    return {
      lines: value !== undefined
        ? [{ text: value, type: 'output' }]
        : [{ text: `La variable $env:${varName} n'est pas définie.`, type: 'error' }],
      newState,
    };
  }

  if (env === 'windows') {
    // `$PROFILE` alone prints the path of the profile script, like PowerShell.
    if (/^\$profile$/i.test(trimmed)) {
      return { lines: [{ text: PS_PROFILE_DISPLAY, type: 'output' }], newState };
    }
    // `(Get-Content file).Count` — number of lines, the PowerShell `wc -l`.
    const psCount = trimmed.match(/^\(\s*(?:get-content|gc|cat)\s+([^|]+?)\s*\)\.count$/i);
    if (psCount) {
      const target = parseArgs(psCount[1], expansionVars(newState, env))
        .map((p) => (/^\$profile$/i.test(p) ? PS_PROFILE_PATH : p));
      const out = cmdCat(newState, target);
      const errors = out.filter((l) => l.type === 'error');
      return { lines: errors.length ? errors : [{ text: String(out.length), type: 'output' }], newState };
    }
    // `(Select-String motif fichier).Count`, `(… | Measure-Object).Count`,
    // `(Get-Content fichier | Select-String motif).Count` — the number of
    // objects the pipeline yields: one per matching line (PowerShell 7.7.1).
    const pipeCount = trimmed.match(/^\(\s*((?:select-string|sls|get-content|gc|cat)\s+.+?)\s*\)\.count$/i);
    if (pipeCount && /select-string|sls|\|/i.test(pipeCount[1])) {
      const inner = pipeCount[1].replace(/\s*\|\s*(?:measure-object|measure)\s*$/i, '');
      const out = processCommand(newState, inner, env).lines;
      const errors = out.filter((l) => l.type === 'error');
      return {
        lines: errors.length ? errors : [{ text: String(out.filter((l) => l.type === 'output').length), type: 'output' }],
        newState,
      };
    }
    // `[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("…"))` and its reverse.
    const base64 = runPsBase64(trimmed);
    if (base64) return { lines: base64, newState, status: base64.some((l) => l.type === 'error') ? 1 : 0 };
  }

  if (env === 'windows') {
    const compare = trimmed.match(/^(?:compare-object|compare|diff)(?=\s|$)(.*)$/is);
    if (compare) return runCompareObject(newState, compare[1]);
  }

  // Parse command; variables expand here, once, for every command (`cd $HOME`).
  let parts = parseArgs(trimmed, expansionVars(newState, env));
  // `curl.exe` is how Windows PowerShell 5.1 reaches the real curl (`curl` is an
  // alias of Invoke-WebRequest there); PowerShell 7 resolves both to curl.exe.
  const typed = parts[0]?.toLowerCase();
  const cmd = env === 'windows' && typed === 'curl.exe' ? 'curl' : typed;
  if (env === 'windows') {
    // `$PROFILE` as an argument: a readable path for echo, the file itself otherwise.
    const shown = ['echo', 'write-output', 'write-host'].includes(cmd ?? '');
    parts = parts.map((p) => (/^\$profile$/i.test(p) ? (shown ? PS_PROFILE_DISPLAY : PS_PROFILE_PATH) : p));
  }
  const args = parts.slice(1);

  // Linux looks commands up case-sensitively: `LS` is not `ls`. (macOS disks and
  // PowerShell ignore case; names with a dash are PowerShell cmdlets.)
  // Only bare names: a path (`./README.md`) keeps its case and is a file, not a command.
  if (env === 'linux' && parts[0] !== cmd && !/[-/\\]/.test(parts[0])) return commandNotFound(parts[0], newState);

  const script = scriptCall(parts, env);
  if (script) return runScript(newState, script, env);

  // Dependencies for Windows/macOS alias handler
  const winDeps: WindowsCmdDeps = {
    cmdPwd, cmdCd, cmdLs, childItems: cmdChildItem, cmdCat, cmdMkdir, cmdTouch,
    cmdCp, cmdMv, cmdRm, cmdEcho, cmdGrep: (s, a) => cmdGrep(s, a).lines, cmdEnv,
    childCount: (s, p) => {
      const node = getNode(s.root, resolvePath(s, p));
      return node?.type === 'directory' ? Object.keys(node.children).length : undefined;
    },
    readFile: (s, p) => {
      const node = getNode(s.root, resolvePath(s, p));
      if (!node) return { error: 'missing' };
      return node.type === 'directory' ? { error: 'directory' } : { content: charge(node.content) };
    },
    writeFile: (s, p, content, append, cmdlet) => writeFromPipe(s, [p], content, append, env, cmdlet),
    expandPath: (s, p) => {
      if (!/[*?[]/.test(p)) return [p];
      // `C:\Users\user\downloads\*.pdf` = /home/user/downloads/*.pdf, like resolvePath.
      const word = fromWindowsPath(p).replace(/^\/users(?=\/|$)/i, '/home');
      const meta = word.split('').map((c) => c === '*' || c === '?' || c === '[');
      return expandGlob(word, meta, s.cwd, (parts) => {
        const node = getNode(s.root, parts);
        return node?.type === 'directory'
          ? Object.entries(node.children).map(([name, child]) => ({ name, isDir: child.type === 'directory' }))
          : null;
      }, { powershell: true });
    },
    resolve: resolvePath,
    winPath: (s, p) => displayPathForEnv(resolvePath(s, p), 'windows'),
  };

  if (env === 'windows') {
    // `(Get-FileHash fichier).Hash`: the fingerprint alone, or compared.
    const lines = runGetFileHashValue(trimmed, (text) => parseArgs(text, expansionVars(newState, env)), fileAccess(newState, winDeps));
    if (lines) return { lines, newState, status: lines.some((l) => l.type === 'error') ? 1 : 0 };
  }

  // Under PowerShell these names are aliases of cmdlets: same parameters, same messages.
  if (env === 'windows') {
    const cmdlet = PS_ALIASES[cmd];
    if (cmdlet) {
      const result = handleWindows(cmdlet, args, newState, env, winDeps);
      if (result) return result;
    }
  }

  if ((cmd === 'sort' || cmd === 'uniq' || cmd === 'cut') && env !== 'windows') return runTextTool(newState, cmd, args, undefined, env);
  if ((cmd === 'base64' || cmd === 'sha256sum' || cmd === 'shasum') && env !== 'windows') return runTextTool(newState, cmd, args, undefined, env);
  if (cmd === 'diff' && env !== 'windows') return runDiffTool(newState, args, undefined, env);
  if ((cmd === 'find' || cmd === 'xargs') && env !== 'windows') {
    const runner = commandRunner(newState, env);
    const result = cmd === 'find' ? runFind(args, runner.deps) : runXargs(args, undefined, runner.deps);
    // The commands they start are other processes: only the files they change come back.
    return { lines: result.lines, newState: { ...newState, root: runner.state().root, git: runner.state().git }, status: result.status };
  }
  if (cmd === 'rmdir' && env !== 'windows') return cmdRmdir(newState, args, env);
  if (cmd === 'find' && env === 'windows') {
    // In PowerShell, find is Windows' find.exe, a text search: a Linux-style call fails, exit 2.
    // Captured on a French Windows: `find . -name "*.md"` takes *.md for a file to search
    // (« Fichier introuvable - *.md »); other forms give « FIND : format incorrect de paramètre ».
    const nameAt = args.findIndex((a) => /^-i?name$/i.test(a));
    const missing = nameAt >= 0 ? args[nameAt + 1] : undefined;
    return {
      lines: [
        { text: missing ? `File not found - ${missing}` : 'FIND: Parameter format not correct', type: 'error' },
        { text: "Dans PowerShell, find est find.exe, l'outil de recherche de texte de Windows. Pour chercher des fichiers : Get-ChildItem -Recurse -Filter *.txt", type: 'info' },
      ],
      newState,
      status: 2,
    };
  }
  // With nothing piped in, these cmdlets have nothing to sort or group: PowerShell prints nothing
  // (`sort fruits.txt` is Sort-Object -Property fruits.txt), unless a parameter is wrong.
  // A Map, not an object literal: a typed `constructor` must not find Object's own.
  const inputCmdlet = env === 'windows' ? INPUT_CMDLETS.get(cmd) : undefined;
  if (inputCmdlet) {
    const parsed = parsePsArgs(inputCmdlet, args);
    return { lines: 'switches' in parsed ? [] : [parsed], newState };
  }

  switch (cmd) {
    case 'pwd':
      return { lines: cmdPwd(newState, env), newState };

    case 'ls': {
      // GNU ls exits with 2 when an operand cannot be read.
      const lines = cmdLs(newState, args);
      return { lines, newState, status: lines.some((l) => l.type === 'error') ? 2 : 0 };
    }

    case 'cd': {
      const { lines, newCwd } = cmdCd(newState, args, env);
      if (newCwd) newState = { ...newState, cwd: newCwd, previousCwd: newState.cwd };
      return { lines, newState };
    }

    case 'mkdir': {
      const { lines, newRoot } = cmdMkdir(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    case 'touch': {
      const { lines, newRoot } = cmdTouch(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    case 'cat':
      return { lines: cmdCat(newState, args, env), newState };

    case 'echo':
      return { lines: cmdEcho(args), newState };

    // ── Environment & scripts → commands/env.ts ───────────────────────────────
    case 'export':
    case 'env':
    case 'printenv':
    case 'source':
    case '.':
    case 'crontab':
      return handleEnv(cmd, args, newState, env);

    case 'chown':
    case 'chgrp': {
      if (env === 'windows') return { lines: [{ text: `${cmd} n'est pas disponible sur Windows. Utilisez icacls ou takeown.`, type: 'info' }], newState };
      const { lines, newRoot } = cmdChown(cmd, args, newState, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    case 'systemctl':
      if (env !== 'linux') return commandNotFound(parts[0], newState);
      return { lines: [{ text: "systemctl n'est pas simulé : il pilote les services d'une vraie machine. Ici, vos réglages comptent dès qu'ils sont écrits.", type: 'info' }], newState, status: 0 };

    case 'sshd': {
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return { ...runSshd(newState, args, runningAsRoot), newState };
    }

    case 'sudo': {
      if (env === 'windows') return { lines: [{ text: 'sudo n\'est pas disponible sur Windows. Utilisez "Exécuter en tant qu\'administrateur" ou Start-Process -Verb RunAs.', type: 'info' }], newState };
      return cmdSudo(args, newState, env);
    }

    case 'top':
    case 'htop':
      return { lines: cmdTop(newState), newState };

    case 'jobs':
      return { lines: cmdJobs(), newState };

    case 'fg':
    case 'bg':
      return { lines: cmdBgFg(cmd, args), newState };

    case 'tee':
    case 'tee-object':
      return { lines: cmdTee(args), newState };

    case 'takeown': {
      const fileArg = args.find((a) => !a.startsWith('/'));
      return { lines: [{ text: `SUCCESS: The file (or folder): "${fileArg ?? '.'}" now owned by "${newState.user}".`, type: 'success' }], newState };
    }

    case 'get-job':
    case 'receive-job':
    case 'stop-job':
    case 'start-job':
      return { lines: cmdGetJob(), newState };

    case 'rm': {
      const { lines, newRoot } = cmdRm(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    case 'cp': {
      const { lines, newRoot } = cmdCp(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    case 'mv': {
      const { lines, newRoot, newCwd } = cmdMv(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      if (newCwd) newState = { ...newState, cwd: newCwd };
      return { lines, newState };
    }

    case 'grep': {
      // Exit 1 when nothing matched, so `grep x f || …` works.
      return { ...cmdGrep(newState, args, env), newState };
    }

    case 'head':
      return { lines: cmdHead(newState, args, env), newState };

    case 'tail':
      return { lines: cmdTail(newState, args, env), newState };

    case 'wc':
      if (env !== 'windows') return runTextTool(newState, 'wc', args, undefined, env);
      return { lines: cmdWc(newState, args), newState };

    case 'chmod': {
      const { lines, newRoot } = cmdChmod(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState, status: lines.some((l) => l.type === 'error') ? 1 : 0 };
    }

    case 'whoami':
      // Under sudo the command runs as root: that is what `sudo whoami` demonstrates.
      return { lines: [{ text: runningAsRoot ? 'root' : newState.user, type: 'output' }], newState };

    case 'id': {
      if (env === 'windows') return commandNotFound(parts[0], newState);
      const passwd = getNode(newState.root, ['etc', 'passwd']);
      return { ...runId(args, newState.user, env, runningAsRoot, passwd?.type === 'file' ? passwd.content : undefined), newState };
    }

    case 'hostname':
      return { lines: [{ text: newState.hostname, type: 'output' }], newState };

    case 'date': {
      // `date +"%Y-%m-%d"` formats; without a format, the C-locale default of GNU and BSD date.
      const format = args.find((a) => a.startsWith('+'));
      return { lines: [{ text: strftime(new Date(), format ? format.slice(1) : '%a %b %e %H:%M:%S %Z %Y'), type: 'output' }], newState };
    }

    case 'uname':
      if (env === 'macos') {
        return { lines: [{ text: args.includes('-a') ? `Darwin ${newState.hostname} 23.0.0 Darwin Kernel Version 23.0.0 arm64` : 'Darwin', type: 'output' }], newState };
      }
      if (env === 'windows') {
        return { lines: [{ text: `uname: commande non disponible. Utilisez 'Get-ComputerInfo' sous PowerShell.`, type: 'error' }], newState };
      }
      if (args.includes('-a')) {
        return { lines: [{ text: `Linux ${newState.hostname} 5.15.0 #1 SMP x86_64 GNU/Linux`, type: 'output' }], newState };
      }
      return { lines: [{ text: 'Linux', type: 'output' }], newState };

    case 'history': {
      // In PowerShell, `history` is an alias of Get-History.
      if (env === 'windows') return handleWindows('get-history', args, newState, env, winDeps) ?? { lines: [], newState };
      const result = runHistory(newState.commandHistory, args, env);
      if (result.history) newState = { ...newState, commandHistory: result.history };
      return { lines: result.lines, newState, status: result.status };
    }

    case 'ps': {
      // In PowerShell 7, `ps` is an alias of Get-Process, not the Unix ps.
      if (env === 'windows') return handleWindows('get-process', args, newState, env, winDeps) ?? { lines: [], newState };
      const long = args.includes('aux');
      return { lines: psRows(newState, long, ['ps', ...args].join(' ')).map((t) => ({ text: t, type: 'output' as const })), newState };
    }

    case 'apt':
    case 'apt-get':
      // Debian / Ubuntu package manager: Linux only.
      if (env !== 'linux') return commandNotFound(parts[0], newState);
      return { lines: cmdApt(cmd, args), newState };

    case 'killall':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return cmdKillall(args, newState, runningAsRoot);

    case 'kill': {
      // PowerShell's `kill` is an alias of Stop-Process.
      if (env === 'windows') {
        return handleWindows('stop-process', args, newState, env, winDeps) ?? { lines: [], newState };
      }
      return cmdKill(args, newState, runningAsRoot);
    }

    case 'clear':
      return { lines: [], clear: true, newState };

    case 'help': {
      if (args.length) {
        const target = args[0].toLowerCase();
        const helpLines = getCmdHelp(target, env);
        if (helpLines) return { lines: helpLines, newState };
        return { lines: [{ text: `help: pas d'aide disponible pour '${args[0]}'`, type: 'error' }], newState };
      }
      return {
        lines: getHelpText(env).split('\n').map((t) => ({ text: t, type: 'output' as const })),
        newState,
      };
    }

    case 'man': {
      if (!args.length) return { lines: [{ text: 'man: quelle commande voulez-vous ?', type: 'error' }], newState };
      const target = args[0].toLowerCase();
      const manLines = getCmdHelp(target, env);
      if (manLines) return { lines: manLines, newState };
      return { lines: [{ text: `man: pas de page de manuel pour '${args[0]}'`, type: 'error' }], newState };
    }

    case 'get-help': {
      if (env !== 'windows') return commandNotFound(parts[0], newState);
      const name = args.find((a) => !a.startsWith('-'));
      if (!name) return { lines: getHelpText(env).split('\n').map((t) => ({ text: t, type: 'output' as const })), newState };
      const entry = CMD_HELP[CMD_HELP_ALIASES[name.toLowerCase()] ?? name.toLowerCase()];
      if (!entry) {
        return { lines: [{ text: `Get-Help: Get-Help could not find ${name} in a help file in this session.`, type: 'error' }], newState };
      }
      // PowerShell's layout: NAME, SYNOPSIS (one sentence), then EXAMPLES with -Examples.
      // The name as typed: the simulator does not know every cmdlet's official casing.
      // The help entries carry a bash syntax line (`ls [-la]`), so it is not shown here.
      const lines = ['NAME', `    ${name}`, '', 'SYNOPSIS', `    ${entry.description}`, ''];
      if (args.some((a) => a.toLowerCase() === '-examples')) {
        lines.push('EXAMPLES', ...(entry.examples?.windows ?? entry.examples?.linux ?? []).map((e) => `    ${e}`));
      } else {
        lines.push('REMARKS', `    Aide abrégée du simulateur. Pour des exemples, tapez « Get-Help ${name} -Examples ».`);
      }
      return { lines: lines.map((text) => ({ text, type: 'output' as const })), newState };
    }

    case 'exit':
    case 'logout':
      return { lines: [{ text: 'logout', type: 'output' }], newState };

    case 'about':
      return {
        lines: [
          { text: '╔══════════════════════════════════════════════════╗', type: 'info' },
          { text: '║           Terminal Learning  v0.1.0              ║', type: 'info' },
          { text: '╠══════════════════════════════════════════════════╣', type: 'info' },
          { text: '║  Application interactive d\'apprentissage         ║', type: 'info' },
          { text: '║  du terminal pour débutants.                     ║', type: 'info' },
          { text: '║                                                  ║', type: 'info' },
          { text: '║  Licence   : MIT                                 ║', type: 'info' },
          { text: '║  Auteur    : Thierry Vanmeeteren                 ║', type: 'info' },
          { text: '║  GitHub    : github.com/thierryvm/TerminalLearning ║', type: 'info' },
          { text: '║  Live      : terminallearning.dev        ║', type: 'info' },
          { text: '║                                                  ║', type: 'info' },
          { text: '║  Stack     : React 18 · Vite 6 · Tailwind 4     ║', type: 'info' },
          { text: '╚══════════════════════════════════════════════════╝', type: 'info' },
        ],
        newState,
      };

    case 'hall-of-fame':
      return {
        lines: [
          { text: '╔══════════════════════════════════════════════════╗', type: 'info' },
          { text: '║           Hall of Fame — Contributeurs           ║', type: 'info' },
          { text: '╠══════════════════════════════════════════════════╣', type: 'info' },
          { text: '║  Aucun contributeur pour le moment.              ║', type: 'info' },
          { text: '║  Star le repo GitHub pour soutenir le projet.    ║', type: 'info' },
          { text: '╚══════════════════════════════════════════════════╝', type: 'info' },
        ],
        newState,
      };


    // ── GitHub CLI: talks to github.com with your account, nothing to simulate faithfully ──
    case 'gh':
      return {
        lines: [{ text: "gh (GitHub CLI) n'est pas simulé dans ce terminal : il agit sur votre compte GitHub. Installez-le sur votre ordinateur (https://cli.github.com), puis connectez-vous avec gh auth login.", type: 'info' }],
        newState,
        status: 1,
      };

    // ── Network & SSH (Module 8) → commands/network.ts ──────────────────────
    case 'ssh-keygen':
      return cmdSshKeygen(newState, args, env);

    case 'ping':
    case 'curl':
    case 'wget':
    case 'invoke-webrequest':
    case 'iwr':
    case 'nslookup':
    case 'dig':
    case 'resolve-dnsname':
    case 'ssh':
    case 'ssh-copy-id':
    case 'scp':
      return handleNetwork(cmd, args, newState, env, networkIO(env));

    // ── Git (Modules 9 & 10) → commands/git.ts ───────────────────────────────
    case 'git': {
      // `git init <dir>` creates the directory and initialises the repository inside it.
      // The value of `-b main` or `--template dir` is not the directory.
      let initAt = -1;
      if (args[0]?.toLowerCase() === 'init') {
        for (let i = 1; i < args.length && initAt < 0; i++) {
          if (['-b', '--initial-branch', '--template', '--separate-git-dir', '--object-format'].includes(args[i])) i++;
          else if (!args[i].startsWith('-')) initAt = i;
        }
      }
      const initDir = initAt > 0 ? args[initAt] : undefined;
      if (initDir) {
        const made = cmdMkdir(newState, ['-p', initDir]);
        if (!made.newRoot) return { lines: made.lines, newState };
        const inside = { ...newState, root: made.newRoot, cwd: resolvePath(newState, initDir) };
        const r = handleGit(inside, args.filter((_, i) => i !== initAt), env);
        return { ...r, newState: { ...r.newState, cwd: newState.cwd } };
      }
      return handleGit(newState, args, env, (p) => resolvePath(newState, p));
    }

    // ── IA (Module 11) → commands/ai.ts ──────────────────────────────────────
    case 'ai-help':
      return handleAiHelp(args, newState);

    // ── Windows/macOS aliases & platform commands → commands/windows.ts ───────
    default: {
      const winResult = handleWindows(cmd, args, newState, env, winDeps);
      if (winResult !== null) return winResult;
      return commandNotFound(parts[0], newState);
    }
  }
}
