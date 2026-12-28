/**
 * Which commands have a full manual, under which name on each system. The
 * pages themselves are heavy: loader.ts fetches them when a line asks for one,
 * and store.ts keeps those that came.
 */
import type { TerminalEnv } from '../commands/types';
import { psCmdlet } from '../commands/psAliases';

const UNIX = [
  'awk', 'cat', 'cd', 'chmod', 'cp', 'cut', 'echo', 'find', 'grep', 'head', 'kill', 'ls', 'man', 'mkdir', 'mv', 'nano', 'ps', 'pwd', 'rm', 'sed', 'sort', 'tail', 'tee', 'touch', 'uniq', 'vim', 'wc',
];
/** The commands of git that this terminal plays: each has its page. */
export const GIT_COMMANDS = [
  'add', 'branch', 'check-ignore', 'checkout', 'cherry-pick', 'clone', 'commit', 'config', 'diff', 'fetch', 'init', 'log', 'merge', 'pull', 'push',
  'rebase', 'remote', 'reset', 'restore', 'revert', 'rm', 'show', 'stash', 'status', 'switch', 'tag',
];
/** The same programs on the three systems. */
const PROGRAMS = ['curl', 'git', ...GIT_COMMANDS.map((c) => `git-${c}`), 'scp', 'ssh', 'ssh-keygen', 'tar'];
const TOPICS = ['about_operators', 'about_pipelines', 'about_redirection'];
const CMDLETS = [
  'add-content', 'copy-item', 'foreach-object', 'get-childitem', 'get-content', 'get-help', 'get-location', 'get-process',
  'get-unique', 'group-object', 'measure-object', 'move-item', 'new-item', 'remove-item', 'rename-item', 'select-object',
  'select-string', 'set-content', 'set-location', 'sort-object', 'stop-process', 'tee-object', 'where-object',
];
/** The helps that open inside an editor (Ctrl+G, F1, `:help`). */
export const EDITOR_HELP = { nano: 'nanoKeys', pico: 'picoKeys', vim: 'vimKeys' } as const;

const NAMES: Record<TerminalEnv, readonly string[]> = {
  linux: [...UNIX, ...PROGRAMS, 'bash'], macos: [...UNIX, ...PROGRAMS, 'zsh'], windows: [...CMDLETS, ...PROGRAMS, ...TOPICS],
};
export const manualNames = (env: TerminalEnv): readonly string[] => NAMES[env];

/** The manual of zsh is cut in chapters; ours is one page. */
const ZSH_CHAPTERS = /^zsh(?:misc|expn|builtins|param|options)$/;

/** The page a name opens on this system: `gci` is Get-ChildItem, `vi` is vim. */
export function manualId(name: string, env: TerminalEnv): string | undefined {
  const word = env === 'windows' ? name.toLowerCase().replace(/^(curl|git|scp|ssh|ssh-keygen|tar)\.exe$/, '$1') : env === 'macos' ? name.toLowerCase().replace(ZSH_CHAPTERS, 'zsh') : name.toLowerCase();
  // PowerShell's mkdir is a function whose help is New-Item's, and `help` is Get-Help by pages.
  const id = env === 'windows' ? (word === 'mkdir' || word === 'md' ? 'new-item' : word === 'help' || word === 'man' ? 'get-help' : psCmdlet(word)) : word === 'vi' ? 'vim' : word;
  if (manualNames(env).includes(id)) return id;
  // `Get-Help pipe`: PowerShell looks for the word inside the names of its topics, and opens the page when it is alone.
  const topics = env === 'windows' && word.length > 3 ? TOPICS.filter((t) => t.includes(word)) : [];
  return topics.length === 1 ? topics[0] : undefined;
}

const ASKS = /(?:^|[\s;|&({`])(?:man|help|get-help|--?help|-\?)(?=$|[\s;|&)}<>`])/i;
/** Letters: `-H` and `-m` are ordinary options, typed far more often. `-M` is curl's manual only. */
const ASKS_SHORT = /\s-h(?=$|[\s;|&)}<>`])|\bcurl(?:\.exe)?\s(?:[^;|&]*\s)?(?:--manual|-M)(?=$|[\s;|&)}<>`])/;
/** The editors a line can open: their help must be there before Ctrl+G. */
const EDITORS = /(?:^|[\s;|&({`])(nano|pico|vim?)(?=$|\s)/gi;

/** Alone, they print their help; sed and awk on Linux only. */
const BARE = /(?:^|[\s;|&({`])(sed|awk|ssh|scp|git)\s*(?=$|[;|&)`])/g;

/** The pages to fetch before this line runs. Too many is harmless: what matters is that none is missing. */
export function manualsWanted(line: string, env: TerminalEnv): string[] {
  const wanted = new Set<string>();
  if (ASKS.test(line) || ASKS_SHORT.test(line)) {
    const words = line.split(/[\s;|&(){}<>`"']+/);
    // `git commit --help`, `git help commit`, `man git commit`: the page of git-commit.
    const git = words.some((word) => /^git(?:\.exe)?$/i.test(word));
    for (const word of words) {
      const ids = [manualId(word, env), git ? manualId(`git-${word}`, env) : undefined];
      for (const id of ids) if (id) wanted.add(id);
    }
  }
  for (const [, name] of line.matchAll(BARE)) if (env === 'linux' || !/^(?:sed|awk)$/.test(name)) wanted.add(name);
  for (const [, name] of line.matchAll(EDITORS)) {
    if (/^vi/i.test(name)) wanted.add(EDITOR_HELP.vim);
    else { wanted.add(EDITOR_HELP.nano); wanted.add(EDITOR_HELP.pico); }
  }
  return [...wanted];
}
