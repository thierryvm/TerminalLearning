/**
 * `ps` of Linux (procps-ng 4.0.4): which processes, in which shape, in which
 * order. Read on the real program on 27 December 2026.
 */
import { processFigures, processesOf, psFull, psRows, type SimProcess } from './processes';
import { accountsOf } from './accountFiles';
import { LINUX_USAGE } from './psOptions';
import type { CommandOutput, OutputLine, TerminalState } from './types';

interface Row { [column: string]: string | number }
interface Asked { pids: string[]; users: string[]; names: string[]; every: boolean; withTerminal: boolean; mine: boolean; shape: 'short' | 'full' | 'user' | 'bsd'; columns: { key: string; head: string; width?: number }[]; sort: { key: string; down: boolean }[]; titles: boolean }

/** Heading, width and side of each column of `-o`. */
const HEADS: Record<string, { head: string; width: number; left?: boolean }> = {
  pid: { head: 'PID', width: 5 }, ppid: { head: 'PPID', width: 5 }, user: { head: 'USER', width: 8, left: true }, pcpu: { head: '%CPU', width: 4 }, pmem: { head: '%MEM', width: 4 },
  vsz: { head: 'VSZ', width: 6 }, rss: { head: 'RSS', width: 5 }, tname: { head: 'TTY', width: 8, left: true }, tty: { head: 'TT', width: 8, left: true }, tt: { head: 'TT', width: 8, left: true }, stat: { head: 'STAT', width: 4, left: true },
  time: { head: 'TIME', width: 8 }, comm: { head: 'COMMAND', width: 15, left: true }, cmd: { head: 'CMD', width: 27, left: true }, args: { head: 'COMMAND', width: 27, left: true }, command: { head: 'COMMAND', width: 27, left: true },
};
const SAME: Record<string, string> = { '%cpu': 'pcpu', '%mem': 'pmem', vsize: 'vsz', rssize: 'rss', cputime: 'time', ucmd: 'comm', ucomm: 'comm', uname: 'user', euser: 'user' };
/** Names `ps L` lists and this terminal has no figures for. */
const OTHERS = new Set('_left _left2 _right _right2 _unlimited _unlimited2 ag_id ag_nice atime blocked bsdstart bsdtime c caught cgname cgroup cgroupns class cls context cp cpuid cputimes cuc cuu drs dsiz egid egroup eip esp etime etimes euid exe f fgid fgroup flag flags fname fsgid fsgroup fsuid fsuser fuid fuser gid group ignored intpri ipcns label lastcpu lim longtname lsession lstart luid lwp lxc m_drs m_size m_trs machine maj_flt majflt min_flt minflt mntns netns ni nice nlwp numa oom oomadj opri ouid pagein pending pgid pgrp pidns policy pri pri_api pri_bar pri_baz pri_foo priority psr pss rbytes rchars rgid rgroup rops rsz rtprio ruid ruser s sched seat sess session sgi_p sgi_rss sgid sgroup sid sig sig_block sig_catch sig_ignore sig_pend sigcatch sigignore sigmask size slice spid stackp start start_stack start_time state stime suid supgid supgrp suser svgid svgroup svuid svuser sz tgid thcount tid timens times tpgid trs trss tsig tsiz tty4 tty8 uid uid_hack unit userns uss util utsns uunit wbytes wcbytes wchan wchars wname wops zone'.split(' '));

class PsRefusal extends Error {}
const usage = (why: string): PsRefusal => new PsRefusal(`error: ${why}`);
const NOTE = "Cette colonne de ps n'est pas simulée dans ce terminal d'entraînement.";

const known = (name: string): string | undefined => {
  const key = name.toLowerCase();
  const own = Object.prototype.hasOwnProperty.call(SAME, key) ? SAME[key] : key;
  return Object.prototype.hasOwnProperty.call(HEADS, own) ? own : undefined;
};

/** `pid,comm`, `pid= comm=`, `pid=Number`: what follows `=` is the heading. */
function readColumns(typed: string, asked: Asked): string | null {
  for (const word of typed.split(/[\s,]+/).filter(Boolean)) {
    // `%p %c`: the short codes of AIX, real and not played here.
    if (/^%[CGPUacgnprutxyz]$/.test(word)) return NOTE;
    const [asIs, heading] = word.split(/=(.*)/s, 2);
    const [, name, width] = /^(.*?)(?::(\d{1,3}))?$/s.exec(asIs)!;
    const key = known(name);
    if (width && !Number(width)) throw usage('column widths must be unsigned decimal numbers');
    if (!key && !OTHERS.has(name.toLowerCase())) throw usage(`unknown user-defined format specifier "${name}"`);
    if (!key) return NOTE;
    asked.columns.push({ key, head: heading ?? HEADS[key].head, ...(width && { width: Number(width) }) });
  }
  return null;
}

function readSort(typed: string, asked: Asked): string | null {
  for (const one of typed.split(',')) {
    const [, sign, name] = /^([+-]?)(.*)$/s.exec(one)!;
    const key = known(name);
    if (!key && !OTHERS.has(name.toLowerCase())) throw usage('unknown sort specifier');
    if (!key) return NOTE;
    asked.sort.push({ key, down: sign === '-' });
  }
  return null;
}

const NEEDS: Record<string, string> = { p: 'list of process IDs', u: 'list of users', U: 'list of real users', C: 'list of command names', o: 'format specification', sort: 'long sort specification' };

const LONG: Record<string, string> = { '--pid': 'p', '--user': 'u', '--User': 'U', '--format': 'o', '--sort': 'sort' };

function read(args: string[], state: TerminalState): Asked | string {
  const asked: Asked = { pids: [], users: [], names: [], every: false, withTerminal: false, mine: false, shape: 'short', columns: [], sort: [], titles: true };
  const shapes = new Set<string>();
  let bsd = false;
  const numbers = (list: string) => {
    const ids = list.split(/[\s,]+/);
    if (ids.some((id) => !/^\d+$/.test(id))) throw usage('process ID list syntax error');
    if (ids.some((id) => Number(id) === 0)) throw usage('process ID out of range');
    asked.pids.push(...ids.map(String));
  };
  const accounts = new Set(['root', 'www-data', 'nobody', state.user, ...processesOf(state).map((p) => processFigures(p, state).user)]);
  const give = (letter: string, value: string | undefined, typed: string): string | null => {
    if (value === undefined) throw usage(`${NEEDS[letter]} must follow ${letter === 'sort' && !typed.startsWith('-') ? `'${typed}'` : typed}`);
    if (letter === 'p') numbers(value);
    else if (letter === 'C') asked.names.push(...value.split(','));
    else if (letter === 'o') return readColumns(value, asked);
    else if (letter === 'sort') return readSort(value, asked);
    else {
      // A number is that of an account; one that nobody has chooses nothing.
      const names = value.split(',').map((n) => (/^\d+$/.test(n) ? accountsOf(state).find((a) => a.uid === Number(n))?.name ?? '' : n));
      if (names.some((n) => n && !accounts.has(n))) throw usage('user name does not exist');
      asked.users.push(...names);
    }
    return null;
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (/^--no-?head/.test(arg)) { asked.titles = false; continue; }
    if (arg.startsWith('--')) {
      const [word, value] = arg.split(/=(.*)/s, 2);
      if (!Object.prototype.hasOwnProperty.call(LONG, word)) throw usage('unknown gnu long option');
      const note = give(LONG[word], value ?? args[++i], word);
      if (note) return note;
      continue;
    }
    if (/^\d[\d,]*$/.test(arg)) { bsd = true; numbers(arg); continue; }
    // `ps -aux` is read as `ps aux`.
    const bare = !arg.startsWith('-') || /^-(?=[auxw]*x)[auxw]+$/.test(arg);
    const letters = arg.replace(/^-/, '');
    if (bare) bsd = true;
    for (let at = 0; at < letters.length; at++) {
      const letter = letters[at];
      if (bare && letter === 'a') asked.withTerminal = true;
      else if (bare && letter === 'x') asked.mine = true;
      else if (bare && letter === 'u') shapes.add('user');
      else if (/[eA]/.test(letter)) asked.every = true;
      else if (letter === 'f') shapes.add('full');
      else if (/[puUCok]/.test(letter)) {
        const rest = letters.slice(at + 1);
        // `ps -u` alone: no name, so the letter of BSD.
        if (letter === 'u' && !rest && args[i + 1] === undefined) { shapes.add('user'); bsd = true; break; }
        const note = give(letter === 'k' ? 'sort' : letter, rest || args[++i], bare ? letter : `-${letter}`);
        if (note) return note;
        break;
      }
    }
  }
  if (!asked.columns.length && shapes.size > 1) throw usage('conflicting format options');
  asked.shape = shapes.has('full') ? 'full' : shapes.has('user') ? 'user' : bsd ? 'bsd' : 'short';
  return asked;
}

const AUX = /^(\S+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+) (.*)$/;

/** The process table, and the `ps` that reads it, which finds itself there. */
function table(state: TerminalState, command: string): Row[] {
  const full = new Map(psFull(state, command).slice(1).map((line) => [Number(line.trim().split(/\s+/)[1]), line]));
  const short = new Map(psRows(state, false, command).slice(1).map((line) => [Number(line.trim().split(/\s+/)[0]), line]));
  const one = new Map(processesOf(state).map((p): [number, SimProcess] => [p.pid, p]));
  return psRows(state, true, command, '').slice(1).flatMap((line) => {
    const m = AUX.exec(line);
    if (!m) return [];
    const pid = Number(m[2]);
    const p = one.get(pid);
    return [{
      user: m[1], pid, pcpu: Number(m[3]), pmem: Number(m[4]), vsz: Number(m[5]), rss: Number(m[6]), tty: m[7], tt: m[7], tname: m[7], stat: m[8], minutes: m[10],
      ppid: Number(full.get(pid)?.trim().split(/\s+/)[2] ?? 0), time: p ? processFigures(p, state).time : '00:00:00',
      comm: p?.name ?? 'ps', cmd: m[11], args: m[11], command: m[11],
      aux: line, full: full.get(pid) ?? '', short: short.get(pid) ?? '',
    }];
  });
}

const output = (lines: string[]): OutputLine[] => lines.map((text) => ({ text, type: 'output' }));

export function psLinux(args: string[], state: TerminalState): CommandOutput {
  if (args.some((a) => a === '--version' || a === '-V')) return { lines: output(['ps from procps-ng 4.0.4']), newState: state, status: 0 };
  let asked: Asked | string;
  try { asked = read(args, state); } catch (e) {
    if (!(e instanceof PsRefusal)) throw e;
    return { lines: [e.message, ...LINUX_USAGE].map((text) => ({ text, type: 'error' })), newState: state, status: 1 };
  }
  if (typeof asked === 'string') return { lines: [{ text: asked, type: 'info' }], newState: state, status: 1 };
  const { pids, users, names, every, withTerminal, mine, shape, columns, sort, titles } = asked;
  const listed = pids.length + users.length + names.length > 0;
  const chosen = (r: Row): boolean => {
    if (every || (withTerminal && mine)) return true;
    if (pids.includes(String(r.pid)) || users.includes(String(r.user)) || names.includes(String(r.comm))) return true;
    if (withTerminal) return r.tty !== '?';
    if (mine) return r.user === state.user;
    return !listed && r.user === state.user && r.tty !== '?';
  };
  const rows = table(state, `ps ${args.join(' ')}`.trim()).filter(chosen);
  if (sort.length) {
    rows.sort((a, b) => {
      for (const { key, down } of sort) {
        const diff = typeof a[key] === 'number' ? Number(a[key]) - Number(b[key]) : String(a[key]) < String(b[key]) ? -1 : Number(a[key] !== b[key]);
        if (diff) return down ? -diff : diff;
      }
      return 0;
    });
  } else rows.sort((a, b) => Number(a.pid) - Number(b.pid));
  const done = (head: string, lines: string[]): CommandOutput => ({ lines: output([...(titles && head.trim() ? [head] : []), ...lines]), newState: state, status: rows.length ? 0 : 1 });

  if (columns.length) {
    const line = (values: string[], heads = false): string => {
      let over = 0;
      return values.map((value, i) => {
        const { left } = HEADS[columns[i].key];
        const asked = columns[i].width ?? HEADS[columns[i].key].width;
        // A heading longer than its column stays whole, and the next one gives it the room.
        const width = heads ? Math.max(value.length, asked - over) : asked;
        over += width - asked;
        const last = i === values.length - 1;
        return left ? (last ? value : value.slice(0, width).padEnd(width)) : value.padStart(width);
      }).join(' ');
    };
    const shown = (value: string | number, key: string): string => (/^p(?:cpu|mem)$/.test(key) ? Number(value).toFixed(1) : String(value));
    return done(columns.some((c) => c.head) ? line(columns.map((c) => c.head), true) : '', rows.map((r) => line(columns.map((c) => shown(r[c.key], c.key)))));
  }
  if (shape === 'full') return done(psFull(state, '')[0], rows.map((r) => String(r.full)));
  if (shape === 'user') return done(psRows(state, true, '')[0], rows.map((r) => String(r.aux)));
  if (shape === 'bsd') return done('  PID TTY      STAT   TIME COMMAND', rows.map((r) => `${String(r.pid).padStart(5)} ${String(r.tty).padEnd(8)} ${String(r.stat).padEnd(4)} ${String(r.minutes).padStart(6)} ${r.args}`));
  return done(psRows(state, false, '')[0], rows.map((r) => String(r.short)));
}
