/**
 * `whatis`, `apropos` and `Get-Command`: finding a command without knowing it.
 * The first lesson names them, so they answer (audit « élève débutant »,
 * 26/12/2026). The engine gives the descriptions: one table, its short help.
 */
import type { OutputLine } from './types';

export interface LookupAnswer { lines: OutputLine[]; status: number }

export type Descriptions = ReadonlyArray<readonly [name: string, description: string]>;

const out = (text: string): OutputLine => ({ text, type: 'output' });
const page = ([name, description]: readonly [string, string]) => out(`${name} (1)`.padEnd(22) + `- ${description}`);

/** `whatis ls`: one line per name asked. */
export function whatis(names: string[], known: Descriptions): LookupAnswer {
  if (!names.length) return { lines: [{ text: 'whatis what?', type: 'error' }], status: 1 };
  let status = 0;
  const lines = names.map((name) => {
    const found = known.find(([n]) => n === name);
    if (found) return page(found);
    status = 16;
    return { text: `${name}: nothing appropriate.`, type: 'error' as const };
  });
  return { lines, status };
}

/** `apropos dossier`: every command whose name or description holds the word. */
export function apropos(words: string[], known: Descriptions): LookupAnswer {
  if (!words.length) return { lines: [{ text: 'apropos what?', type: 'error' }], status: 1 };
  const found = known.filter(([name, description]) => words.some((w) => `${name} ${description}`.toLowerCase().includes(w.toLowerCase())));
  if (!found.length) return { lines: [{ text: `${words.join(' ')}: nothing appropriate.`, type: 'error' }], status: 16 };
  return { lines: found.map(page), status: 0 };
}

const named = (pattern: string) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`, 'i');

/** The other names PowerShell 7 gives, on Windows, to cmdlets of this course. */
const ALIASES: Record<string, string> = {
  ls: 'Get-ChildItem', dir: 'Get-ChildItem', gci: 'Get-ChildItem', cat: 'Get-Content', gc: 'Get-Content', type: 'Get-Content',
  cd: 'Set-Location', sl: 'Set-Location', chdir: 'Set-Location', pwd: 'Get-Location', gl: 'Get-Location',
  cp: 'Copy-Item', copy: 'Copy-Item', cpi: 'Copy-Item', mv: 'Move-Item', move: 'Move-Item', mi: 'Move-Item',
  rm: 'Remove-Item', del: 'Remove-Item', erase: 'Remove-Item', ri: 'Remove-Item', rmdir: 'Remove-Item', rd: 'Remove-Item',
  ni: 'New-Item', echo: 'Write-Output', write: 'Write-Output', ps: 'Get-Process', gps: 'Get-Process',
  kill: 'Stop-Process', spps: 'Stop-Process', sls: 'Select-String', sort: 'Sort-Object', cls: 'Clear-Host', clear: 'Clear-Host',
  select: 'Select-Object', where: 'Where-Object', '?': 'Where-Object', measure: 'Measure-Object', group: 'Group-Object',
  foreach: 'ForEach-Object', '%': 'ForEach-Object', history: 'Get-History', h: 'Get-History', man: 'help',
  iex: 'Invoke-Expression', iwr: 'Invoke-WebRequest', gcm: 'Get-Command',
};
const FUNCTIONS = ['help', 'mkdir'];
/** Programs, not cmdlets: files Windows finds on the PATH. */
const APPLICATIONS = [
  'curl', 'git', 'icacls', 'ipconfig', 'netstat', 'node', 'notepad', 'npm', 'ping', 'python', 'query',
  'more', 'ssh', 'ssh-keygen', 'ssh-keyscan', 'takeown', 'taskkill', 'tasklist', 'whoami',
];

/** What a name that is no cmdlet stands for, in the words of the `Get-Command` table. */
function otherCommand(name: string): string | null {
  const key = name.toLowerCase().replace(/\.(?:exe|com)$/, '');
  if (!name.toLowerCase().endsWith('.exe')) {
    if (Object.prototype.hasOwnProperty.call(ALIASES, key)) return `Alias           ${key} -> ${ALIASES[key]}`;
    if (FUNCTIONS.includes(key)) return `Function        ${key}`;
  }
  return APPLICATIONS.includes(key) ? `Application     ${key}.${key === 'more' ? 'com' : 'exe'}` : null;
}

/** `Get-Command`: the cmdlets this terminal knows, or those asked for, wildcards included. */
export function getCommand(args: string[], cmdlets: readonly string[]): LookupAnswer {
  const wanted: string[] = [];
  let verb = '*';
  let noun = '*';
  for (let i = 0; i < args.length; i++) {
    const flag = args[i].toLowerCase();
    if (flag === '-verb') verb = args[++i] ?? '*';
    else if (flag === '-noun') noun = args[++i] ?? '*';
    else if (flag === '-name') wanted.push(args[++i] ?? '*');
    else if (flag.startsWith('-')) return { lines: [{ text: `Get-Command ${args[i]} n'est pas simulé ici. Essayez -Name, -Verb ou -Noun.`, type: 'info' }], status: 0 };
    else wanted.push(args[i]);
  }
  const [verbs, nouns] = [named(verb), named(noun)];
  const found = cmdlets.filter((c) => {
    const [v, n = ''] = c.split('-');
    return verbs.test(v) && nouns.test(n) && (!wanted.length || wanted.some((w) => named(w).test(c)));
  });
  // Aliases, functions and programs answer to their name, not to a verb or a noun.
  const others = verb === '*' && noun === '*' ? wanted.flatMap((w) => otherCommand(w) ?? []) : [];
  const rows = [...others, ...found.map((c) => `Cmdlet          ${c}`)];
  // A pattern that matches nothing prints nothing; a name that is unknown is an error.
  if (wanted.length && !rows.length && !/[*?]/.test(wanted[0])) {
    return { lines: [
      { text: `Get-Command: The term '${wanted[0]}' is not recognized as a name of a cmdlet, function, script file, or executable program.`, type: 'error' },
      { text: "(Ce terminal d'entraînement ne connaît qu'une partie des commandes : un vrai PC peut en trouver d'autres.)", type: 'info' },
    ], status: 1 };
  }
  return { lines: [out(''), out('CommandType     Name'), out('-----------     ----'), ...rows.map(out), out('')], status: 0 };
}
