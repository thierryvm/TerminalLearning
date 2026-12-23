import { processesOf, processFigures, psFull, psRows, type SimProcess } from './processes';
import type { CommandOutput, OutputLine, TerminalState } from './types';

/**
 * Small Unix tools a learner reaches for: `tr`, `basename`, `dirname`, `pgrep`, `pidof`
 * and the columns of `ps -o`. Checked against GNU coreutils 9.4 and procps on 23 December 2026.
 */

export interface ToolResult { lines: OutputLine[]; status: number }

const out = (texts: string[]): ToolResult => ({ lines: texts.map((text) => ({ text, type: 'output' })), status: 0 });
const fail = (...texts: string[]): ToolResult => ({ lines: texts.map((text) => ({ text, type: 'error' })), status: 1 });
const note = (text: string): ToolResult => ({ lines: [{ text, type: 'info' }], status: 1 });
const help = (cmd: string): string => `Try '${cmd} --help' for more information.`;

const range = (from: string, to: string): string => {
  let all = '';
  for (let c = from.charCodeAt(0); c <= to.charCodeAt(0); c++) all += String.fromCharCode(c);
  return all;
};
const CLASSES: Record<string, string> = {
  upper: range('A', 'Z'), lower: range('a', 'z'), digit: range('0', '9'), alpha: range('A', 'Z') + range('a', 'z'), alnum: range('0', '9') + range('A', 'Z') + range('a', 'z'),
  space: '\t\n\v\f\r ', blank: '\t ', punct: range('!', '/') + range(':', '@') + range('[', '`') + range('{', '~'),
};
const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\\': '\\' };

/** `a-z`, `[:upper:]`, `\n`: the characters a set stands for; null when a range goes backwards. */
function characters(set: string): string | null {
  const plain = set.replace(/\[:(\w+):\]/g, (all, name: string) => CLASSES[name] ?? all).replace(/\\([0-7]{1,3})/g, (_, code: string) => String.fromCharCode(parseInt(code, 8) & 255));
  let found = '';
  for (let i = 0; i < plain.length; i++) {
    const one = plain[i] === '\\' && ESCAPES[plain[i + 1]] ? ESCAPES[plain[++i]] : plain[i];
    if (plain[i + 1] === '-' && i + 2 < plain.length) {
      if (plain[i + 2] < one) return null;
      found += range(one, plain[i + 2]);
      i += 2;
    } else found += one;
  }
  return found;
}

const LONG: Record<string, string> = { '--delete': '-d', '--squeeze-repeats': '-s', '--complement': '-c' };

/** `tr ';' ',' < f`, `tr -d ' '`, `tr -s ' '`, `tr a-z A-Z`. */
export function runTr(args: string[], stdin: string): ToolResult {
  const asked = new Set<string>();
  const sets: string[] = [];
  const end = args.indexOf('--');
  for (const [i, typed] of args.entries()) {
    if (i === end) continue;
    const options = !sets.length && (end < 0 || i < end);
    const a = options ? LONG[typed] ?? typed : typed;
    if (options && a.startsWith('--')) return /^--(?:help|version|truncate-set1)$/.test(a) ? note(`L'option ${a} de tr n'est pas simulée dans ce terminal d'entraînement.`) : fail(`tr: unrecognized option '${a}'`, help('tr'));
    if (options && /^-[a-zA-Z]+$/.test(a)) {
      for (const c of a.slice(1)) {
        if (!'dscC'.includes(c)) return fail(`tr: invalid option -- '${c}'`, help('tr'));
        asked.add(c.toLowerCase());
      }
    } else sets.push(a);
  }
  const [first, second, extra] = sets;
  const [removes, squeezes] = [asked.has('d'), asked.has('s')];
  if (first === undefined) return fail('tr: missing operand', help('tr'));
  if (second === undefined && !removes && !squeezes) return fail(`tr: missing operand after '${first}'`, 'Two strings must be given when translating.', help('tr'));
  if (extra !== undefined || (second !== undefined && removes && !squeezes)) return fail(`tr: extra operand '${extra ?? second}'`, ...(extra === undefined ? ['Only one string may be given when deleting without squeezing repeats.'] : []), help('tr'));
  // GNU tr works byte by byte: an accented letter is two bytes, and would come out broken.
  if (/[^\0-\x7f]/.test(sets.join(''))) return note('tr travaille octet par octet : avec une lettre accentuée, il abîme le texte. Pour remplacer un accent, prenez sed.');
  const unknown = sets.map((set) => /\[:(\w+):\]/.exec(set)?.[1]).find((name) => name !== undefined && !Object.prototype.hasOwnProperty.call(CLASSES, name));
  if (unknown !== undefined) return fail(`tr: invalid character class '${unknown}'`);
  if (sets.some((set) => /\[.\*\d*\]|\[=.=\]/.test(set))) return note("Cette écriture de tr n'est pas simulée dans ce terminal d'entraînement.");
  const [from, to] = [characters(first), second === undefined ? '' : characters(second)];
  if (from === null || to === null) return fail(`tr: range-endpoints of '${from === null ? first : second}' are in reverse collating sequence order`);
  if (second === '' && !removes) return fail('tr: when not truncating set1, string2 must be non-empty');
  const listed = (c: string): boolean => from.includes(c) !== asked.has('c');
  // An accented letter is outside every set: it goes through whole, or away with `-c`.
  const text = `${stdin}\n`;
  const squeezed = second === undefined ? listed : (c: string) => to.includes(c);
  let result = '';
  for (const c of text) {
    if (removes && listed(c)) continue;
    const at = from.lastIndexOf(c);
    const next = removes || second === undefined || !listed(c) ? c : asked.has('c') ? to[to.length - 1] : to[Math.min(at, to.length - 1)];
    if (squeezes && squeezed(next) && result.endsWith(next)) continue;
    result += next;
  }
  return result === '' ? out([]) : out(result.replace(/\n$/, '').split('\n'));
}

/** `basename a/b.txt .txt`, `basename -a a/b c/d`, `dirname a/b`. */
export function runPathName(cmd: 'basename' | 'dirname', args: string[]): ToolResult {
  const many = cmd === 'dirname' || args[0] === '-a';
  const names = args[0] === '-a' ? args.slice(1) : args;
  if (names[0]?.startsWith('-') && names[0].length > 1) return note(`L'option ${names[0]} de ${cmd} n'est pas simulée dans ce terminal d'entraînement.`);
  if (!names.length) return fail(`${cmd}: missing operand`, help(cmd));
  if (!many && names.length > 2) return fail(`${cmd}: extra operand '${names[2]}'`, help(cmd));
  const trimmed = (p: string) => p.replace(/(?<=.)\/+$/, '');
  if (cmd === 'dirname') return out(names.map((p) => (/\//.test(trimmed(p)) ? trimmed(p).replace(/\/+[^/]*$/, '') || '/' : '.')));
  const base = (p: string) => (/^\/+$/.test(p) ? '/' : trimmed(p).replace(/^.*\//, ''));
  if (many) return out(names.map(base));
  const [name, suffix = ''] = [base(names[0]), names[1]];
  return out([suffix && name !== suffix && name.endsWith(suffix) ? name.slice(0, -suffix.length) : name]);
}

/** `pgrep node`, `pgrep -l node`, `pidof node`. */
export function runPidSearch(cmd: 'pgrep' | 'pidof', args: string[], state: TerminalState): ToolResult {
  const flags = args.filter((a) => /^-./.test(a)).join('');
  const names = args.filter((a) => !/^-./.test(a));
  if (/[^-lafxi]/.test(flags) || (cmd === 'pidof' && flags)) return note(`Cette option de ${cmd} n'est pas simulée dans ce terminal d'entraînement.`);
  if (!names.length) return cmd === 'pidof' ? { lines: [], status: 1 } : { ...fail('pgrep: no matching criteria specified', "Try `pgrep --help' for more information."), status: 2 };
  // Anchors, `|` and `.` only: a pattern that cannot run away.
  if (names.some((n) => !/^[\w^$|.-]+$/.test(n))) return note(`Ce motif de ${cmd} n'est pas simulé dans ce terminal d'entraînement.`);
  const exact = cmd === 'pidof' || flags.includes('x');
  const found = processesOf(state).filter((p) => names.some((n) => (cmd === 'pidof' ? p.name === n : new RegExp(exact ? `^(?:${n})$` : n, flags.includes('i') ? 'i' : '').test(p.name))));
  if (!found.length) return { lines: [], status: 1 };
  if (cmd === 'pidof') return out([[...found].reverse().map((p) => p.pid).join(' ')]);
  return out(found.map((p) => (/[la]/.test(flags) ? `${p.pid} ${p.name}` : String(p.pid))));
}

const HEADS: Record<string, { head: string; width: number; left?: boolean }> = {
  pid: { head: 'PID', width: 5 }, user: { head: 'USER', width: 8, left: true }, pcpu: { head: '%CPU', width: 4 }, pmem: { head: '%MEM', width: 4 },
  tty: { head: 'TTY', width: 8, left: true }, time: { head: 'TIME', width: 8 }, comm: { head: 'COMMAND', width: 0, left: true }, cmd: { head: 'CMD', width: 0, left: true }, args: { head: 'COMMAND', width: 0, left: true }, rss: { head: 'RSS', width: 5 },
};
const NAMES: Record<string, string> = { '%cpu': 'pcpu', '%mem': 'pmem', command: 'args', cpu: 'pcpu', mem: 'pmem' };

/** `ps -u www-data`, `ps -fu root`, `ps -U root -o pid,comm`: the programs of these accounts. */
export function psOfAccount(args: string[], state: TerminalState): CommandOutput | null {
  const at = args.findIndex((a) => /^-[A-Za-z]*[uU]$/.test(a));
  const names = args[at + 1]?.split(',');
  // `ps -aux`: no name after the letters, that is the BSD form.
  if (at < 0 || !names || names[0].startsWith('-') || /x/.test(args[at])) return null;
  const known = new Set(['root', 'www-data', 'nobody', state.user, ...processesOf(state).map((p) => String(processFigures(p, state).user))]);
  const lost = names.find((n) => !known.has(n));
  if (lost) return { ...fail('error: user name does not exist'), newState: state };
  const own = { ...state, processes: processesOf(state).filter((p) => names.includes(String(processFigures(p, state).user))) };
  const letters = args[at].slice(1, -1);
  const rest = [...args.slice(0, at), ...args.slice(at + 2)];
  if (letters && !/^[ef]+$/.test(letters)) return null;
  const result = rest.some((a) => /^-?[A-Za-z]*o/.test(a)) ? psColumns(rest, own) : null;
  if (result) return { ...result, newState: state };
  const full = /f/.test(letters) || rest.includes('-f');
  // The `ps` that asks belongs to the learner: it is in the list only for their own account.
  const rows = full ? psFull(own, `ps ${args.join(' ')}`) : psRows(own, false, 'ps');
  const lines = names.includes(state.user) ? rows : rows.filter((l) => !/ ps(?: .*)?$/.test(l));
  return { ...out(lines), status: lines.length > 1 ? 0 : 1, newState: state };
}

/** `ps -eo pid,pcpu,comm --sort=-pcpu`, `ps -C node -o pid=`, `ps -p 2048`; null: another form of `ps`. */
export function psColumns(args: string[], state: TerminalState): CommandOutput | null {
  const text = args.join(' ');
  const asked = /(?:^|\s)(?:-[A-Za-z]*|a?x)o\s*([\w%,=]+(?:\s*,\s*[\w%=]+)*)/.exec(text);
  const by = /(?:^|\s)-([a-np-zA-BD-Z]*)(C|p)\s*([\w.,-]+)/.exec(text);
  if (!asked && !by) return null;
  const wanted = by?.[3].split(',');
  const isWanted = (p: SimProcess): boolean => !wanted || wanted.includes(by?.[2] === 'C' ? p.name : String(p.pid));
  if (!asked && /f/.test(by?.[1] ?? '')) {
    const [head, ...rows] = psFull(state, `ps ${text}`);
    const pids = processesOf(state).filter(isWanted).map((p) => String(p.pid));
    return { ...out([head, ...rows.filter((l) => pids.includes(l.trim().split(/\s+/)[1]))]), status: pids.length ? 0 : 1, newState: state };
  }
  const columns = (asked?.[1] ?? 'pid,tty,time,comm').split(',').map((c) => ({ key: NAMES[c.trim().replace(/=$/, '').toLowerCase()] ?? c.trim().replace(/=$/, '').toLowerCase(), bare: /=$/.test(c.trim()) }));
  if (columns.some((c) => !Object.prototype.hasOwnProperty.call(HEADS, c.key))) return { ...note("Cette colonne de ps n'est pas simulée dans ce terminal d'entraînement."), newState: state };
  const rows = processesOf(state)
    .filter(isWanted)
    .map((p) => ({ pid: p.pid, comm: p.name, cmd: p.name, args: p.name, ...processFigures(p, state) }) as Record<string, string | number>);
  const sort = /--sort[= ]([+-]?)([%\w]+)/.exec(text);
  const key = sort && (NAMES[sort[2].toLowerCase()] ?? sort[2].toLowerCase());
  if (key) rows.sort((a, b) => (typeof a[key] === 'number' ? Number(a[key]) - Number(b[key]) : String(a[key]).localeCompare(String(b[key]))) * (sort[1] === '-' ? -1 : 1));
  const cell = (value: string, key: string): string => { const h = HEADS[key]; return h.left ? value.padEnd(h.width) : value.padStart(h.width); };
  const line = (values: string[]): string => values.map((v, i) => cell(v, columns[i].key)).join(' ').trimEnd();
  const shown = rows.map((r) => line(columns.map((c) => (typeof r[c.key] === 'number' && /^p(?:cpu|mem)$/.test(c.key) ? Number(r[c.key]).toFixed(1) : String(r[c.key])))));
  const heads = columns.every((c) => c.bare) || /--no-?headers?\b/.test(text) ? [] : [line(columns.map((c) => (c.bare ? '' : !asked && c.key === 'comm' ? 'CMD' : HEADS[c.key].head)))];
  const result = out([...heads, ...shown]);
  return { ...result, status: rows.length ? 0 : 1, newState: state };
}
