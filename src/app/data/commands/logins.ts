import type { OutputLine, TerminalEnv, TerminalState } from './types';
import { activityOf, type LoginRecord } from './activity';
import { strftime } from './dateFormat';
import { getopt, type OptionSpec, type TextToolResult } from './textTools';

/**
 * `who` (who is logged in now) and `last` (who was, since when, from where).
 * Linux: coreutils 9.4 and util-linux 2.39 on Ubuntu 24.04, captured on
 * 21 December 2026 from a hand-made wtmp file. macOS: the BSD layout, from its
 * manual, not captured on a Mac.
 */
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const error = (text: string, status = 1): TextToolResult => ({ lines: [{ text, type: 'error' }], status });

/** macOS names its terminals `ttys002` where Linux says `tty2` or `pts/2`. */
function loginsFor(state: TerminalState, env: TerminalEnv): LoginRecord[] {
  const { logins } = activityOf(state);
  if (env !== 'macos') return logins;
  const mac = (name: string) => name.replace(/^(?:tty|pts\/)(\d+)$/, (_, n: string) => `ttys${n.padStart(3, '0')}`);
  return logins.map((l) => ({ ...l, line: mac(l.line), from: mac(l.from) }));
}

const WHO_SPEC: OptionSpec = {
  flags: 'Hqb',
  valued: '',
  unsupported: 'adlmprstTuw',
  long: { heading: { key: 'H', valued: false }, count: { key: 'q', valued: false }, boot: { key: 'b', valued: false } },
  unsupportedLong: ['all', 'dead', 'login', 'lookup', 'mesg', 'message', 'process', 'runlevel', 'short', 'time', 'users', 'writable'],
};

export function runWho(state: TerminalState, args: string[], env: TerminalEnv): TextToolResult {
  // `who am i`: the session one types in.
  const mine = args.length === 2 && args[0] === 'am' && /^i$/i.test(args[1]);
  const parsed = getopt('who', mine ? [] : args, WHO_SPEC);
  if ('status' in parsed) return parsed;
  // Two words are `am i`; one is a file, which is not simulated.
  if (parsed.operands.length > 2) return { lines: [{ text: `who: extra operand '${parsed.operands[2]}'`, type: 'error' }, { text: "Try 'who --help' for more information.", type: 'error' }], status: 1 };
  const has = (key: string) => parsed.options.some((o) => o.key === key);
  const { boot } = activityOf(state);
  const logins = loginsFor(state, env);
  let now = logins.filter((l) => l.end === undefined);
  if (mine) now = now.filter((l) => l.user === state.user).slice(0, 1);
  const time = (ms: number) => strftime(new Date(ms), env === 'macos' ? '%b %e %H:%M' : '%Y-%m-%d %H:%M');
  if (has('b')) return { lines: out([env === 'macos' ? `reboot   ~            ${time(boot)} ` : `${' '.repeat(9)}system boot  ${time(boot)}`]), status: 0 };
  if (has('q')) return { lines: out([now.map((l) => l.user).join(' '), `# users=${now.length}`]), status: 0 };
  const header = `NAME     LINE         ${'TIME'.padEnd(time(boot).length)} ${env === 'macos' ? 'FROM' : 'COMMENT'}`;
  return {
    lines: out([...(has('H') ? [header] : []), ...now.map((l) => {
      const from = env === 'macos' && l.from === l.line ? '' : `(${l.from})`;
      return `${l.user.padEnd(8)} ${l.line.padEnd(12)} ${time(l.start)} ${from}`;
    })]),
    status: 0,
  };
}

const LAST_SPEC: OptionSpec = {
  flags: 'FRwix0123456789',
  valued: 'n',
  unsupported: 'adfpst',
  long: { limit: { key: 'n', valued: true }, fulltimes: { key: 'F', valued: false }, nohostname: { key: 'R', valued: false }, fullnames: { key: 'w', valued: false }, ip: { key: 'i', valued: false } },
  unsupportedLong: ['hostlast', 'dns', 'file', 'since', 'until', 'present', 'system', 'time-format'],
};

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

/** `(01:30)`, or `(2+04:10)` past a day. */
function duration(from: number, to: number): string {
  const minutes = Math.floor((to - from) / 60_000);
  const days = Math.floor((to - from) / DAY);
  return `(${days ? `${days}+` : ''}${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)})`;
}

export function runLast(state: TerminalState, args: string[], env: TerminalEnv): TextToolResult {
  const parsed = getopt('last', args, LAST_SPEC);
  if ('status' in parsed) return parsed;
  const { boot, kernel } = activityOf(state);
  const logins = loginsFor(state, env);
  const digits = parsed.options.filter((o) => /^\d$/.test(o.key)).map((o) => o.key).join('');
  const asked = parsed.options.filter((o) => o.key === 'n').pop()?.value ?? (digits || undefined);
  if (asked !== undefined && !/^\d+$/.test(asked)) return error(`last: failed to parse number: '${asked}'`);
  if (Number(asked ?? 0) > 2_147_483_647) return error(`last: failed to parse number: '${asked}': Numerical result out of range`);
  const has = (key: string) => parsed.options.some((o) => o.key === key);
  const full = has('F');
  const mac = env === 'macos';
  const day = (ms: number) => strftime(new Date(ms), full ? '%a %b %e %H:%M:%S %Y' : '%a %b %e %H:%M');
  const lead = (user: string, line: string, from: string) =>
    mac ? `${user.padEnd(10)} ${line.padEnd(8)} ${from.padEnd(22)} ` : `${user.padEnd(8)} ${line.padEnd(12)} ${has('R') ? '' : `${from.slice(0, 16).padEnd(16)} `}`;
  const session = (l: LoginRecord) => {
    const start = `${lead(l.user, l.line, mac && l.from === l.line ? '' : l.from)}${day(l.start)}`;
    if (l.end === undefined) return `${start}   still logged in`;
    const end = full ? day(l.end) : strftime(new Date(l.end), '%H:%M');
    return `${start} - ${end}  ${duration(l.start, l.end)}`;
  };
  const rows = [
    ...logins.map((l) => ({ time: l.start, names: [l.user, l.line], text: session(l) })),
    { time: boot, names: ['reboot'], text: mac ? `reboot time ${' '.repeat(31)}${day(boot)}` : `${lead('reboot', 'system boot', has('i') ? '0.0.0.0' : kernel)}${day(boot)}   still running` },
  ].sort((a, b) => b.time - a.time);
  const wanted = parsed.operands;
  const shown = rows.filter((r) => !wanted.length || wanted.some((w) => r.names.includes(w)));
  const first = Math.min(...rows.map((r) => r.time));
  // `-n 0` means no limit.
  return {
    lines: out([...shown.slice(0, Number(asked ?? 0) || undefined).map((r) => r.text), '', `wtmp begins ${strftime(new Date(first), '%a %b %e %H:%M:%S %Y')}`]),
    status: 0,
  };
}

/** `query user` (or `quser`): the sessions of a Windows machine, layout from Microsoft's documentation. */
export function runQueryUser(state: TerminalState): TextToolResult {
  const row = (name: string, session: string, id: string, status: string, idle: string, logon: string) =>
    `${name.padEnd(23)}${session.padEnd(19)}${id.padStart(2)}  ${status.padEnd(8)}${idle.padStart(9)}  ${logon}`;
  const time = (ms: number) => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${d.getHours() % 12 || 12}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`; };
  const now = activityOf(state).logins.filter((l) => l.end === undefined);
  return {
    lines: out([row(' USERNAME', 'SESSIONNAME', 'ID', 'STATE', 'IDLE TIME', 'LOGON TIME'),
      ...now.map((l, i) => row(`${l.user === state.user ? '>' : ' '}${l.user}`, l.from === l.line ? 'console' : `rdp-tcp#${i}`, String(i + 1), 'Active', 'none', time(l.start)))]),
    status: 0,
  };
}
