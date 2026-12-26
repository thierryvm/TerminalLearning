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
  // A pattern that matches nothing prints nothing; a name that is unknown is an error.
  if (wanted.length && !found.length && !/[*?]/.test(wanted[0])) {
    return { lines: [{ text: `Get-Command: The term '${wanted[0]}' is not recognized as a name of a cmdlet, function, script file, or executable program.`, type: 'error' }], status: 1 };
  }
  return { lines: [out(''), out('CommandType     Name'), out('-----------     ----'), ...found.map((c) => out(`Cmdlet          ${c}`)), out('')], status: 0 };
}
