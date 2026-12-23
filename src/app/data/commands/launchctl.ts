import type { SimService } from './services';
import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalState } from './types';

/**
 * Services on macOS: `launchctl`, for what a support technician uses: `list` to
 * see which one stopped, `kickstart -k` to start it again. Written from the
 * manual page, macOS 14; no Mac was there to check it against.
 */
const DAEMONS: Array<[label: string, pid: number]> = [
  ['com.apple.audio.coreaudiod', 214], ['com.apple.logd', 98], ['com.apple.mDNSResponder', 187], ['com.apple.timed', 131], ['com.openssh.sshd', 402], ['org.cups.cupsd', 611],
];
const AGENTS: Array<[label: string, pid: number]> = [['com.apple.Dock.agent', 712], ['com.apple.Finder', 715]];
export const macService = (name: string, status: SimService['status'] = 'Running', more: Partial<SimService> = {}): SimService =>
  ({ name, display: name, status, startType: 'Automatic', ...more });
const DEFAULTS = DAEMONS.map(([label]) => macService(label));
export const withDaemons = (...changed: SimService[]): SimService[] =>
  [...DEFAULTS.filter((s) => !changed.some((c) => c.name === s.name)), ...changed].sort((a, b) => (a.name < b.name ? -1 : 1));
export const daemonsOf = (state: TerminalState): SimService[] => state.services ?? DEFAULTS;

const pidOf = (s: SimService): number => (DAEMONS.find(([label]) => label === s.name)?.[1] ?? 900) + (s.starts ?? 0) * 1211;
/** The number of the program, or `-`; then how it ended last time: 0 when all went well. */
const row = (s: SimService): string => `${s.status === 'Running' ? pidOf(s) : '-'}\t${s.failed ? 1 : 0}\t${s.name}`;

export function runLaunchctl(state: TerminalState, args: string[], asRoot: boolean): TextToolResult & { state: TerminalState } {
  const only = (status: number, type: OutputLine['type'], ...texts: string[]) => ({ lines: texts.map((text): OutputLine => ({ text, type })), status, state });
  const [verb, ...rest] = args;
  const daemons = daemonsOf(state);
  if (verb === 'list') {
    if (rest.some((a) => a.startsWith('-')) || rest.length > 1) return only(0, 'info', 'Ici, launchctl list se tape seul, puis se filtre avec grep.');
    // Without sudo, only the programs of the learner's own session.
    const seen = asRoot ? daemons.map((s) => ({ name: s.name, line: row(s) })) : AGENTS.map(([name, pid]) => ({ name, line: `${pid}\t0\t${name}` }));
    if (!rest.length) return only(0, 'output', 'PID\tStatus\tLabel', ...seen.map((s) => s.line));
    return seen.some((s) => s.name === rest[0])
      ? only(0, 'info', 'Le détail d\'un service n\'est pas simulé ici. Filtrez la liste avec grep.')
      : only(113, 'error', `Could not find service "${rest[0]}" in domain for ${asRoot ? 'system' : 'port'}`);
  }
  if (verb !== 'kickstart') return only(0, 'info', 'Ici, launchctl connaît list et kickstart, par exemple : sudo launchctl kickstart -k system/com.openssh.sshd');
  const target = rest.find((a) => !a.startsWith('-'));
  if (!target) return only(64, 'error', 'Usage: launchctl kickstart [-k] [-p] [-s] <service-target>');
  const name = target.replace(/^system\//, '');
  if (name === target) return only(64, 'error', 'Unrecognized target specifier.', 'Usage: launchctl kickstart [-k] [-p] [-s] <service-target>', '<service-target> takes a form of <domain-target>/<service-id>.');
  const found = daemons.find((s) => s.name === name);
  if (!found) return only(113, 'error', `Could not find service "${name}" in domain for system`);
  if (!asRoot) return only(1, 'error', `Could not kickstart service "${name}": 1: Operation not permitted`);
  if (found.status === 'Running' && !rest.some((a) => /^-[ps]*k/.test(a))) return { lines: [], status: 0, state };
  const next = { ...found, status: 'Running' as const, failed: false, starts: (found.starts ?? 0) + 1 };
  return { lines: [], status: 0, state: { ...state, services: daemons.map((s) => (s === found ? next : s)) } };
}
