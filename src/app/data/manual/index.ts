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
const CMDLETS = [
  'add-content', 'copy-item', 'foreach-object', 'get-childitem', 'get-content', 'get-help', 'get-location', 'get-process',
  'get-unique', 'group-object', 'measure-object', 'move-item', 'new-item', 'remove-item', 'rename-item', 'select-object',
  'select-string', 'set-content', 'set-location', 'sort-object', 'stop-process', 'tee-object', 'where-object',
];
/** The helps that open inside an editor (Ctrl+G, F1, `:help`). */
export const EDITOR_HELP = { nano: 'nanoKeys', pico: 'picoKeys', vim: 'vimKeys' } as const;

export const manualNames = (env: TerminalEnv): readonly string[] => (env === 'windows' ? CMDLETS : UNIX);

/** The page a name opens on this system: `gci` is Get-ChildItem, `vi` is vim. */
export function manualId(name: string, env: TerminalEnv): string | undefined {
  const word = name.toLowerCase();
  // PowerShell's mkdir is a function whose help is New-Item's, and `help` is Get-Help by pages.
  const id = env === 'windows' ? (word === 'mkdir' || word === 'md' ? 'new-item' : word === 'help' || word === 'man' ? 'get-help' : psCmdlet(word)) : word === 'vi' ? 'vim' : word;
  return manualNames(env).includes(id) ? id : undefined;
}

const ASKS = /(?:^|[\s;|&({`])(?:man|help|get-help|--?help|-\?|-h)(?=$|[\s;|&)}<>`])/i;
/** The editors a line can open: their help must be there before Ctrl+G. */
const EDITORS = /(?:^|[\s;|&({`])(nano|pico|vim?)(?=$|\s)/gi;

/** Alone, they print their help. */
const BARE = /(?:^|[\s;|&({`])(sed|awk)\s*(?=$|[;|&)`])/g;

/** The pages to fetch before this line runs. Too many is harmless: what matters is that none is missing. */
export function manualsWanted(line: string, env: TerminalEnv): string[] {
  const wanted = new Set<string>();
  if (ASKS.test(line)) {
    for (const word of line.split(/[\s;|&(){}<>`"']+/)) {
      const id = manualId(word, env);
      if (id) wanted.add(id);
    }
  }
  for (const [, name] of env === 'linux' ? line.matchAll(BARE) : []) wanted.add(name);
  for (const [, name] of line.matchAll(EDITORS)) {
    if (/^vi/i.test(name)) wanted.add(EDITOR_HELP.vim);
    else { wanted.add(EDITOR_HELP.nano); wanted.add(EDITOR_HELP.pico); }
  }
  return [...wanted];
}
