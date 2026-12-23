import type { OutputLine, TerminalState } from './types';
import { activityOf, type JournalEntry, type WindowsEvent } from './activity';
import { strftime } from './dateFormat';
import { grepPattern } from './grepPattern';
import { parsePsArgs, psList, type PsCmdlet } from './psParams';
import { getopt, type OptionSpec, type TextToolResult } from './textTools';

/**
 * The system's logs: `journalctl` (systemd 255, Ubuntu 24.04, captured on
 * 21 December 2026 from a hand-made journal) and `Get-WinEvent` (layout from
 * Microsoft's documentation).
 */
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const failed = (text: string): TextToolResult => ({ lines: [{ text, type: 'error' }], status: 1 });

const SPEC: OptionSpec = {
  flags: 'rexqakf',
  valued: 'nuptgoSUb',
  unsupported: 'mMDNFicT',
  long: {
    reverse: { key: 'r', valued: false }, 'pager-end': { key: 'e', valued: false }, catalog: { key: 'x', valued: false }, quiet: { key: 'q', valued: false },
    all: { key: 'a', valued: false }, boot: { key: 'b', valued: true }, dmesg: { key: 'k', valued: false }, follow: { key: 'f', valued: false },
    'no-pager': { key: 'q-', valued: false }, lines: { key: 'n', valued: true }, unit: { key: 'u', valued: true }, priority: { key: 'p', valued: true },
    identifier: { key: 't', valued: true }, grep: { key: 'g', valued: true }, output: { key: 'o', valued: true }, since: { key: 'S', valued: true }, until: { key: 'U', valued: true },
  },
  unsupportedLong: ['system', 'user', 'merge', 'directory', 'file', 'root', 'cursor', 'user-unit', 'facility', 'utc', 'no-hostname', 'no-full', 'disk-usage', 'vacuum-size', 'vacuum-time', 'vacuum-files', 'verify', 'list-boots', 'fields', 'field', 'rotate', 'flush', 'sync', 'header', 'output-fields', 'case-sensitive', 'no-tail'],
};
/** `ss*` in `-u ss*`: matched by hand, so that a long pattern stays cheap. */
function globMatch(pattern: string, text: string): boolean {
  let p = 0;
  let star = -1;
  let from = 0;
  for (let t = 0; t < text.length;) {
    if (pattern[p] === '*') { star = p++; from = t; }
    else if (p < pattern.length && (pattern[p] === '?' || pattern[p] === text[t])) { p++; t++; }
    else if (star >= 0) { p = star + 1; t = ++from; }
    else return false;
  }
  return /^\**$/.test(pattern.slice(p));
}

const LEVELS = ['emerg', 'alert', 'crit', 'err', 'warning', 'notice', 'info', 'debug'];
const MINUTE = 60_000;
const UNITS: Array<[RegExp, number]> = [
  [/^(s|secs?|seconds?)$/, 1000], [/^(m|mins?|minutes?)$/, MINUTE], [/^(h|hr|hours?)$/, 60 * MINUTE], [/^(d|days?)$/, 1440 * MINUTE], [/^(w|weeks?)$/, 7 * 1440 * MINUTE],
  // systemd's month and year: 30.44 and 365.25 days.
  [/^months?$/, 2_629_800_000], [/^(y|years?)$/, 31_557_600_000],
];

/** `today`, `1 hour ago`, `-30min`, `2026-12-21 10:00`, `10:00`: a moment, or undefined. */
function parseMoment(text: string, now: number): number | undefined {
  const t = text.trim().toLowerCase();
  const midnight = (shift: number) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + shift); return d.getTime(); };
  if (t === 'now') return now;
  if (t === 'today' || t === 'yesterday' || t === 'tomorrow') return midnight(t === 'today' ? 0 : t === 'yesterday' ? -1 : 1);
  // `-1h30min`, `1 hour 5 min ago`: any number of parts.
  const span = t.startsWith('-') ? t.slice(1) : t.endsWith(' ago') ? t.slice(0, -4) : undefined;
  if (span !== undefined) {
    const parts = span.replace(/\s/g, '').match(/\d+[a-z]+/g) ?? [];
    if (!parts.length || parts.join('') !== span.replace(/\s/g, '')) return undefined;
    let total = 0;
    for (const part of parts) {
      const digits = parseInt(part, 10);
      const unit = UNITS.find(([name]) => name.test(part.replace(/^\d+/, '')))?.[1];
      if (unit === undefined || digits > 1_000_000) return undefined;
      total += digits * unit;
    }
    return now - total;
  }
  const m = /^(?:(\d{4})-(\d{1,2})-(\d{1,2}))?(?:(?:^|[ t])(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
  if (!t || !m) return undefined;
  const d = new Date(now);
  if (m[1]) {
    if (Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[3]) < 1 || Number(m[3]) > 31) return undefined;
    d.setFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  if (Number(m[4] ?? 0) > 23 || Number(m[5] ?? 0) > 59 || Number(m[6] ?? 0) > 59) return undefined;
  d.setHours(Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0), 0);
  return d.getTime();
}

/** `err` (0 to 3), `3`, or a range `3..5`; the unknown name otherwise. */
function parseLevels(text: string): [number, number] | string {
  const one = (word: string) => (/^[0-7]$/.test(word) ? Number(word) : LEVELS.indexOf(word));
  const [from, to] = text.split('..', 2);
  if (one(from) < 0) return from;
  if (to === undefined) return [0, one(from)];
  if (one(to) < 0) return to;
  return [Math.min(one(from), one(to)), Math.max(one(from), one(to))];
}

const FORMATS: Record<string, string> = { short: '%b %d %H:%M:%S', 'short-iso': 'iso', cat: '' };

/** `2026-12-21T23:06:00+01:00`. */
function isoTime(d: Date): string {
  const offset = -d.getTimezoneOffset();
  const two = (n: number) => String(Math.floor(Math.abs(n))).padStart(2, '0');
  return `${strftime(d, '%FT%T')}${offset < 0 ? '-' : '+'}${two(offset / 60)}:${two(offset % 60)}`;
}

/** A field of an entry, as `journalctl _PID=812` matches it; undefined when not simulated. */
function field(entry: JournalEntry, name: string): string | undefined {
  switch (name) {
    case '_PID': return String(entry.pid);
    case '_SYSTEMD_UNIT': return entry.unit;
    case 'SYSLOG_IDENTIFIER': case '_COMM': return entry.program;
    case 'PRIORITY': return String(entry.priority);
    default: return undefined;
  }
}

export function runJournalctl(state: TerminalState, args: string[], asRoot: boolean): TextToolResult {
  // The values of `-n` (10 lines) and `-b` (this start of the machine) are optional.
  const words = args.map((a, i) => {
    if ((a === '-n' || a === '--lines') && !/^(\+?\d+|all)$/.test(args[i + 1] ?? '')) return '-n10';
    if ((a === '-b' || a === '--boot') && !/^[-+]?\d+$/.test(args[i + 1] ?? '')) return '-b0';
    return a;
  });
  const parsed = getopt('journalctl', words, SPEC);
  // systemd does not add getopt's "Try 'x --help'" line.
  if ('status' in parsed) return { ...parsed, lines: parsed.lines.filter((l) => !l.text.startsWith("Try '")) };
  const value = (key: string) => parsed.options.filter((o) => o.key === key).pop()?.value;
  const values = (key: string) => parsed.options.filter((o) => o.key === key).map((o) => o.value ?? '');
  const has = (key: string) => parsed.options.some((o) => o.key === key);
  const now = activityOf(state).now ?? Date.now();

  const format = value('o') ?? 'short';
  if (!Object.prototype.hasOwnProperty.call(FORMATS, format)) {
    if (/^(short-|json|verbose|export|with-unit)/.test(format)) return { lines: [{ text: 'Ici, journalctl -o connaît short, short-iso et cat.', type: 'info' }], status: 0 };
    return failed(`Unknown output format '${format}'.`);
  }
  const bounds: Array<number | undefined> = [];
  for (const key of ['S', 'U']) {
    const text = value(key);
    const at = text === undefined ? undefined : parseMoment(text, now);
    if (text !== undefined && at === undefined) return failed(`Failed to parse timestamp: ${text}`);
    bounds.push(at);
  }
  if (bounds[0] !== undefined && bounds[1] !== undefined && bounds[0] > bounds[1]) return failed('--since= must be before --until=.');
  // The simulated journal holds a single start of the machine.
  const boot = value('b');
  if (boot !== undefined && !/^[-+]?[01]$/.test(boot)) return failed(`No journal boot entry found from the specified boot offset (${boot}).`);
  if (boot === '-1') return failed('No journal boot entry found from the specified boot offset (-1).');
  const levels = value('p') === undefined ? undefined : parseLevels(value('p') as string);
  if (typeof levels === 'string') return failed(`Unknown log level ${levels}`);
  const lines = value('n');
  if (lines !== undefined && !/^(\+?\d+|all)$/.test(lines)) return failed(`Failed to parse lines '${lines}'`);
  const pattern = value('g');
  const compiled = pattern === undefined ? undefined : grepPattern([pattern], { dialect: 'js', ignoreCase: pattern === pattern.toLowerCase() });
  if (compiled && !compiled.ok) return failed(`Bad pattern "${pattern}": ${compiled.error}`);
  const regex = compiled?.ok ? new RegExp(compiled.source, compiled.flags) : undefined;
  // The same field given twice means one or the other; two fields, both.
  const matches = new Map<string, string[]>();
  for (const operand of parsed.operands) {
    const m = /^([A-Z_]+)=(.*)$/s.exec(operand);
    if (!m) return failed(`Failed to add match '${operand}': Invalid argument`);
    matches.set(m[1], [...(matches.get(m[1]) ?? []), m[2]]);
  }

  const units = values('u').map((u) => (/[.*?]/.test(u) ? u : `${u}.service`));
  const isAsked = (unit: string) => units.some((u) => (/[*?]/.test(u) ? globMatch(u, unit) : u === unit));
  const programs = values('t');
  let entries = activityOf(state).journal
    .filter((e) => asRoot || e.own)
    .filter((e) => !units.length || isAsked(e.unit) || (e.about !== undefined && isAsked(e.about)))
    .filter((e) => !programs.length || programs.includes(e.program))
    .filter((e) => !has('k') || e.program === 'kernel')
    .filter((e) => !levels || (e.priority >= levels[0] && e.priority <= levels[1]))
    .filter((e) => (bounds[0] === undefined || e.time >= bounds[0]) && (bounds[1] === undefined || e.time <= bounds[1]))
    .filter((e) => [...matches].every(([name, wanted]) => wanted.includes(field(e, name) ?? '\0')))
    .filter((e) => !regex || regex.test(e.message))
    .sort((a, b) => a.time - b.time);
  // `-n +2`: the two oldest lines.
  if (lines?.startsWith('+')) entries = entries.slice(0, Number(lines));
  else if (lines !== undefined && lines !== 'all') entries = Number(lines) ? entries.slice(-Number(lines)) : [];
  if (has('r')) entries.reverse();

  const text = (e: JournalEntry) => {
    if (format === 'cat') return e.message;
    const d = new Date(e.time);
    return `${format === 'short-iso' ? isoTime(d) : strftime(d, FORMATS.short)} ${state.hostname} ${e.program}[${e.pid}]: ${e.message}`;
  };
  const hint: OutputLine[] = asRoot || has('q') ? [] : [
    'Hint: You are currently not seeing messages from other users and the system.',
    "      Users in groups 'adm', 'systemd-journal' can see all messages.",
    '      Pass -q to turn off this notice.',
  ].map((t) => ({ text: t, type: 'info', stderr: true }));
  const live: OutputLine[] = has('f') ? [{ text: 'Sur une vraie machine, -f attend les nouvelles lignes jusqu\'à Ctrl+C. Ici, le journal ne bouge pas.', type: 'info' }] : [];
  return { lines: [...hint, ...(entries.length ? out(entries.map(text)) : has('q') ? [] : out(['-- No entries --'])), ...live], status: regex && !entries.length ? 1 : 0 };
}

// ─── Get-WinEvent ────────────────────────────────────────────────────────────

const GET_WINEVENT: PsCmdlet = {
  name: 'Get-WinEvent',
  own: [
    { name: 'LogName', type: 'System.String[]' }, { name: 'MaxEvents', type: 'System.Int64' }, { name: 'FilterHashtable', type: 'System.Collections.Hashtable[]' },
    { name: 'Oldest' }, { name: 'ListLog', type: 'System.String[]' }, { name: 'ProviderName', type: 'System.String[]' }, { name: 'FilterXPath', type: 'System.String' },
  ],
  positions: ['LogName'],
};
const LOGS: WindowsEvent['log'][] = ['Application', 'Security', 'System'];
const LEVEL_NUMBER: Record<WindowsEvent['level'], number> = { Critical: 1, Error: 2, Warning: 3, Information: 4 };

/** `@{ LogName='Security'; Id=4625,4624 }`: its keys in lower case, each with its values. */
function parseHashtable(text: string): Map<string, string[]> | null {
  const body = /^@\{(.*)\}$/s.exec(text.trim())?.[1];
  if (body === undefined) return null;
  const table = new Map<string, string[]>();
  for (const part of body.split(/[;\n]/)) {
    if (!part.trim()) continue;
    const equals = part.indexOf('=');
    const key = part.slice(0, Math.max(0, equals)).trim();
    const value = part.slice(equals + 1).trim();
    if (!/^\w+$/.test(key) || !value) return null;
    table.set(key.toLowerCase(), value.split(',').map((v) => v.trim().replace(/^(['"])(.*)\1$/, '$2')));
  }
  return table;
}

/** The events a `Get-WinEvent` line selects, newest first, or the line that explains why there are none. */
export function selectEvents(state: TerminalState, args: string[]): WindowsEvent[] | OutputLine {
  // The hashtable is one value: put its words back together.
  const from = args.findIndex((a) => a.startsWith('@{'));
  const to = args.findIndex((a, i) => i >= from && a.endsWith('}'));
  const words = from < 0 ? args : [...args.slice(0, from), args.slice(from, to < 0 ? undefined : to + 1).join(' '), ...(to < 0 ? [] : args.slice(to + 1))];
  const parsed = parsePsArgs(GET_WINEVENT, words);
  if (!('switches' in parsed)) return parsed;
  const { MaxEvents, FilterHashtable, ListLog, ProviderName, FilterXPath } = parsed.values;
  const fail = (text: string, type: OutputLine['type'] = 'error'): OutputLine => ({ text, type });
  if (ListLog ?? ProviderName ?? FilterXPath) return fail('Ici, Get-WinEvent connaît -LogName, -MaxEvents, -FilterHashtable et -Oldest.', 'info');
  if (MaxEvents !== undefined && !/^[1-9]\d*$/.test(MaxEvents)) {
    return fail(/^-?\d+$/.test(MaxEvents)
      ? `Get-WinEvent: Cannot validate argument on parameter 'MaxEvents'. The ${MaxEvents} argument is less than the minimum allowed range of 1. Supply an argument that is greater than or equal to 1 and then try the command again.`
      : `Get-WinEvent: Cannot bind parameter 'MaxEvents'. Cannot convert value "${MaxEvents}" to type "System.Int64". Error: "The input string '${MaxEvents}' was not in a correct format."`);
  }
  const table = FilterHashtable === undefined ? new Map<string, string[]>() : parseHashtable(FilterHashtable);
  if (!table) return fail("Écrivez le filtre ainsi : Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4625 }", 'info');
  const unknown = [...table.keys()].find((k) => !['logname', 'id', 'level'].includes(k));
  if (unknown) return fail('Ici, -FilterHashtable connaît LogName, Id et Level.', 'info');
  const names = table.get('logname') ?? psList(parsed.values.LogName);
  if (!names.length) return fail('Indiquez le journal : Get-WinEvent -LogName Security -MaxEvents 10', 'info');
  const logs: string[] = [];
  for (const name of names) {
    const log = LOGS.find((l) => l.toLowerCase() === name.toLowerCase());
    if (!log) return fail(`Get-WinEvent: There is not an event log on the localhost computer that matches "${name}".`);
    logs.push(log);
  }
  const ids = table.get('id');
  const levels = table.get('level');
  const found = activityOf(state).events
    .filter((e) => logs.includes(e.log) && (!ids || ids.includes(String(e.id))) && (!levels || levels.includes(String(LEVEL_NUMBER[e.level]))))
    .sort((a, b) => (parsed.switches.has('Oldest') ? a.time - b.time : b.time - a.time));
  if (!found.length) return fail('Get-WinEvent: No events were found that match the specified selection criteria.');
  return MaxEvents === undefined ? found : found.slice(0, Number(MaxEvents));
}

/** `12/14/2026 2:31:00 AM`, as an English Windows writes it. */
const eventTime = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${d.getHours() % 12 || 12}:${strftime(d, '%M:%S')} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
const eventCells = (a: string, b: string, c: string, d: string) => `${a.padEnd(25)} ${b.padStart(8)} ${c.padEnd(16)} ${d}`;
function eventRow(e: WindowsEvent): string {
  const [first, ...rest] = e.message.split('\n');
  return eventCells(eventTime(e.time), String(e.id), e.level, rest.length ? `${first}…` : first);
}

/**
 * `Get-WinEvent … | Format-List`: the whole message, which the table cuts at
 * its first line. PowerShell 7.6's layout: a long text goes on under itself.
 */
export function listEvents(state: TerminalState, rows: string[], names: string[] = []): string[] {
  const { events } = activityOf(state);
  // The names asked for, in their order; PowerShell leaves out those the event does not have.
  const wanted = (names.length && !names.includes('*') ? names : ['TimeCreated', 'ProviderName', 'Id', 'Message']).map((n) => n.toLowerCase());
  const lines = rows.flatMap((row) => {
    const e = events.find((x) => eventRow(x) === row);
    if (!e) return [];
    const values: Array<[string, string]> = [['TimeCreated', eventTime(e.time)], ['ProviderName', e.provider], ['Id', String(e.id)], ['LevelDisplayName', e.level], ['LogName', e.log], ['Message', e.message]];
    const shown = wanted.flatMap((n) => values.filter(([name]) => name.toLowerCase() === n));
    const width = Math.max(...shown.map(([name]) => name.length));
    return shown.length ? ['', ...shown.flatMap(([name, value]) => value.split('\n').map((l, i) => (i ? `${' '.repeat(width + 3)}${l}`.trimEnd() : `${name.padEnd(width)} : ${l}`)))] : [];
  });
  return lines.length ? [...lines, ''] : [];
}

export function runGetWinEvent(state: TerminalState, args: string[]): { lines: OutputLine[] } {
  const events = selectEvents(state, args);
  if (!Array.isArray(events)) return { lines: [events] };
  const rows: string[] = [];
  let provider = '';
  for (const e of events) {
    if (e.provider !== provider) {
      provider = e.provider;
      rows.push('', `   ProviderName: ${provider}`, '', eventCells('TimeCreated', 'Id', 'LevelDisplayName', 'Message'), eventCells('-----------', '--', '----------------', '-------'));
    }
    rows.push(eventRow(e));
  }
  const lines = out([...rows, '']);
  // Said when the log is asked for by name; a filtered query stays as short as asked.
  if (args.some((a) => /^-logname$/i.test(a)) && events.some((e) => e.log === 'Security')) lines.push({ text: '(simulation : sur un vrai PC, le journal Security ne s\'ouvre que dans un PowerShell administrateur)', type: 'info' });
  return { lines };
}
