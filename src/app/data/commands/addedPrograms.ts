import type { TextToolResult } from './textTools';
import type { FSNode, OutputLine, TerminalEnv, TerminalState } from './types';
import { isInstalled, PACKAGES } from './packages';

/**
 * Programs a new machine does not have: they answer once their package is
 * installed. `tree` 2.1.1 and `cowsay` 3.03 captured on Ubuntu 24.04 on 23
 * December 2026. `which` and `command -v` say where a program is.
 */
const out = (text: string): OutputLine => ({ text, type: 'output' });
const err = (text: string): OutputLine => ({ text, type: 'error' });

interface TreeDeps { at: (path: string) => string[]; refused: (node: FSNode) => boolean; list: (node: FSNode) => string[]; look: (path: string[]) => FSNode | null }
const MAX_LINES = 2000;

export function runTree(args: string[], { at, refused, look, list }: TreeDeps): TextToolResult {
  let [all, onlyFolders, marks, foldersFirst, report] = [false, false, false, false, true];
  let depth = Infinity;
  const paths: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--dirsfirst') foldersFirst = true;
    else if (a === '--noreport') report = false;
    else if (a.startsWith('--')) return { lines: [{ text: 'Ici, tree connaît -a, -d, -F, -L, --dirsfirst et --noreport.', type: 'info' }], status: 0 };
    else if (a.startsWith('-') && a.length > 1) {
      for (const c of a.slice(1)) {
        if (c === 'a') all = true;
        else if (c === 'd') onlyFolders = true;
        else if (c === 'F') marks = true;
        else if (c === 'L') {
          const level = args[++i];
          if (level === undefined) return { lines: [err('tree: Missing argument to -L option.')], status: 1 };
          depth = Number(level);
          if (!Number.isInteger(depth) || depth < 1) return { lines: [err('tree: Invalid level, must be greater than 0.')], status: 1 };
        } else if ('CNnhspugfiPI'.includes(c)) return { lines: [{ text: 'Ici, tree connaît -a, -d, -F, -L, --dirsfirst et --noreport.', type: 'info' }], status: 0 };
        else return { lines: [err(`tree: Invalid argument -\`${c}'.`)], status: 1 };
      }
    } else paths.push(a);
  }
  const lines: string[] = [];
  let [folders, files, wrong] = [0, 0, false];
  const walk = (node: FSNode, indent: string, level: number) => {
    if (node.type !== 'directory' || level > depth || lines.length > MAX_LINES) return;
    let names = list(node).filter((n) => (all || !n.startsWith('.')) && (!onlyFolders || node.children[n].type === 'directory'));
    if (foldersFirst) names = [...names.filter((n) => node.children[n].type === 'directory'), ...names.filter((n) => node.children[n].type === 'file')];
    names.forEach((name, i) => {
      const child = node.children[name];
      const last = i === names.length - 1;
      const folder = child.type === 'directory';
      if (folder) folders += 1; else files += 1;
      const closed = folder && level < depth && refused(child);
      lines.push(`${indent}${last ? '└── ' : '├── '}${name}${marks && folder ? '/' : marks && child.permissions[3] === 'x' ? '*' : ''}${closed ? '  [error opening dir]' : ''}`);
      if (!closed) walk(child, `${indent}${last ? '    ' : '│\u00a0\u00a0 '}`, level + 1);
    });
  };
  for (const path of paths.length ? paths : ['.']) {
    const node = look(at(path));
    if (node?.type !== 'directory' || refused(node)) {
      lines.push(`${path}  [error opening dir]`);
      wrong = true;
      if (node) files += 1;
      continue;
    }
    folders += 1;
    lines.push(`${path}${marks && !path.endsWith('/') ? '/' : ''}`);
    walk(node, '', 1);
  }
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (report) lines.push('', `${count(folders, 'directory', 'directories')}${onlyFolders ? '' : `, ${count(files, 'file', 'files')}`}`);
  return { lines: lines.map(out), status: wrong ? 2 : 0 };
}

const WIDTH = 39;
/** The words in lines of 39 characters at most, as cowsay folds them. */
function fold(text: string): string[] {
  const rows: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = rows[rows.length - 1];
    if (last !== undefined && last.length + 1 + word.length <= WIDTH) rows[rows.length - 1] = `${last} ${word}`;
    else for (let i = 0; i < word.length; i += WIDTH) rows.push(word.slice(i, i + WIDTH));
  }
  return rows.length ? rows : [''];
}

export function runCowsay(args: string[], piped?: string): TextToolResult {
  const rows = fold(args.length ? args.join(' ') : piped ?? '');
  const width = Math.max(...rows.map((r) => r.length));
  const edge = (i: number): [string, string] => (rows.length === 1 ? ['<', '>'] : i === 0 ? ['/', '\\'] : i === rows.length - 1 ? ['\\', '/'] : ['|', '|']);
  return { status: 0, lines: [
    ` ${'_'.repeat(width + 2)}`, ...rows.map((r, i) => `${edge(i)[0]} ${r.padEnd(width)} ${edge(i)[1]}`), ` ${'-'.repeat(width + 2)}`,
    '        \\   ^__^', '         \\  (oo)\\_______', '            (__)\\       )\\/\\', '                ||----w |', '                ||     ||',
  ].map(out) };
}

/** `sl` draws a train that crosses the screen: here it stands still. */
export const runSl = (): TextToolResult => ({ status: 0, lines: [
  '      ====        ________                ___________', '  _D _|  |_______/        \\__I_I_____===__|_________|', '   |(_)---  |   H\\________/ |   |        =|___ ___|', '   /     |  |   H  |  |     |   |         ||_| |_||',
  '  |      |  |   H  |__--------------------| [___] |', '  | ________|___H__/__|_____/[][]~\\_______|       |', '  |/ |   |-----------I_____I [][] []  D   |=======|__',
].map(out) });

/** Commands of the shell itself: `command -v` prints their name, `which` does not see them. */
const BUILT_IN = new Set(['cd', 'umask', 'echo', 'pwd', 'export', 'alias', 'unalias', 'history', 'jobs', 'fg', 'bg', 'source', 'type', 'command', 'read', 'exit', 'test', '[', 'printf', 'kill', 'help', 'true', 'false']);
const BOTH = new Set(['echo', 'pwd', 'test', '[', 'printf', 'kill', 'true', 'false']);
const IN_SBIN = new Set(['useradd', 'usermod', 'userdel', 'adduser', 'deluser', 'groupadd', 'groupdel', 'addgroup', 'delgroup', 'ufw', 'nginx', 'cron', 'sshd']);
const GAMES = new Set(['cowsay', 'sl']);
const MAC_BREW = new Set(['tree', 'cowsay', 'sl', 'jq', 'htop', 'ncdu', 'nginx']);

/** The package a command comes from, when it is not on every machine. */
const OWNERS = new Map(Object.entries(PACKAGES).flatMap(([name, p]) => (p.library ? [] : (p.programs ?? [name]).map((program): [string, string] => [program, name]))));
/** The package to install for this command to answer; undefined when it is there, or unknown. */
export function missingPackage(command: string, state: TerminalState, env: TerminalEnv): string | undefined {
  const owner = env === 'windows' ? undefined : OWNERS.get(command);
  if (!owner) return undefined;
  if (env === 'macos') return MAC_BREW.has(command) && command !== 'htop' && !state.packages?.installed[owner] ? owner : undefined;
  return isInstalled(state, owner) ? undefined : owner;
}

/** `known`: whether this terminal has the command. */
export function runWhich(tool: 'which' | 'command', names: string[], state: TerminalState, env: TerminalEnv, known: (name: string) => boolean): TextToolResult {
  const asked = names.filter((n) => !n.startsWith('-'));
  const where = (name: string): string | undefined => {
    if (tool === 'command' && BUILT_IN.has(name)) return name;
    if (tool === 'command' && state.aliases?.[name] !== undefined) return `alias ${name}='${state.aliases[name]}'`;
    if (BUILT_IN.has(name) && !BOTH.has(name)) return undefined;
    if (!known(name) || missingPackage(name, state, env)) return undefined;
    if (env === 'macos') return `${MAC_BREW.has(name) ? '/opt/homebrew/bin' : /^(ls|cat|cp|mv|rm|mkdir|chmod|ps|date|echo|pwd|kill|bash|zsh)$/.test(name) ? '/bin' : '/usr/bin'}/${name}`;
    return `${GAMES.has(name) ? '/usr/games' : IN_SBIN.has(name) ? '/usr/sbin' : '/usr/bin'}/${name}`;
  };
  const found = asked.map((name) => ({ name, path: where(name) }));
  // zsh's own `which` says so; Ubuntu's prints nothing.
  const lines = found.flatMap(({ name, path }) => (path ? [out(path)] : env === 'macos' && tool === 'which' ? [out(`${name} not found`)] : []));
  return { lines, status: found.length && found.every((f) => f.path) ? 0 : 1 };
}
