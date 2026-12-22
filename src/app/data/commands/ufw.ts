import type { OutputLine, TerminalState } from './types';
import type { TextToolResult } from './textTools';

/**
 * `ufw`, the firewall front end of Ubuntu: which ports the outside may reach.
 * Captured from ufw 0.36.2 on Ubuntu 24.04 on 22 December 2026, with the IPv6
 * lines a default installation adds. Rules for a program, a card or an outgoing
 * connection are not simulated.
 */
type Action = 'allow' | 'deny' | 'reject' | 'limit';
export interface UfwRule { action: Action; to: string; from: string }
export interface UfwState { active: boolean; incoming: 'allow' | 'deny' | 'reject'; outgoing: 'allow' | 'deny' | 'reject'; rules: UfwRule[] }

export const ufwOf = (state: TerminalState): UfwState => state.ufw ?? { active: false, incoming: 'deny', outgoing: 'allow', rules: [] };
const ANYWHERE = 'Anywhere';
const SERVICES: Record<string, string> = { ssh: '22/tcp', openssh: 'OpenSSH', http: '80/tcp', https: '443', smtp: '25/tcp', mysql: '3306/tcp', postgresql: '5432/tcp', domain: '53' };
const past = { deny: 'deny', allow: 'allow', reject: 'reject' } as const;

/** Whether a rule about `to` (`22`, `22,443/tcp`, `5000:6000/tcp`, `Anywhere`) covers a TCP port. */
function covers(to: string, port: number): boolean {
  if (to === ANYWHERE) return true;
  if (to === 'OpenSSH') return port === 22;
  const [ports, proto = 'tcp'] = to.split('/');
  return proto === 'tcp' && ports.split(',').some((part) => { const [from, last = from] = part.split(':').map(Number); return port >= from && port <= last; });
}

/** Whether the outside may reach a TCP port: the first rule that covers it, else the default policy. */
export function ufwLetsIn(state: TerminalState, port: number): boolean {
  const ufw = ufwOf(state);
  if (!ufw.active) return true;
  const rule = ufw.rules.find((r) => r.from === ANYWHERE && covers(r.to, port));
  return rule ? rule.action === 'allow' || rule.action === 'limit' : ufw.incoming === 'allow';
}

type Parsed = { to: string; from: string } | { error: string };
/** `22`, `22/tcp`, `22,443/tcp`, `5000:6000/tcp`, or the name of a service. */
function parsePort(text: string): Parsed {
  const [ports, proto, extra] = text.toLowerCase().split('/');
  if (/^[\d,:]+$/.test(ports) && extra === undefined && (proto === undefined || /^(tcp|udp)$/.test(proto))) {
    const parts = ports.split(',');
    if (!parts.every((p) => /^\d+(:\d+)?$/.test(p) && p.split(':').every((n) => Number(n) >= 1 && Number(n) <= 65535))) return { error: 'Bad port' };
    return /[,:]/.test(ports) && !proto ? { error: "Must specify 'tcp' or 'udp' with multiple ports" } : { to: text.toLowerCase(), from: ANYWHERE };
  }
  const named = Object.prototype.hasOwnProperty.call(SERVICES, ports) ? SERVICES[ports] : undefined;
  if (named && (text === 'OpenSSH' || ports !== 'openssh')) return proto ? { to: `${named.split('/')[0]}/${proto}`, from: ANYWHERE } : { to: named, from: ANYWHERE };
  return { error: /^\d/.test(text) ? 'Bad port' : `Could not find a profile matching '${text}'` };
}

/** `allow 22`, or in full: `allow proto tcp from 192.168.1.0/24 to any port 5432 comment admin`. */
function parseRule(words: string[]): Parsed {
  const typed = words[0] === 'in' ? words.slice(1) : words;
  const comment = typed.indexOf('comment');
  const rest = comment > 0 ? typed.slice(0, comment) : typed;
  if (rest.length === 1) return parsePort(rest[0]);
  const m = /^(?:proto (tcp|udp) ?)?(?:from (\S+) ?)?(?:to any ?)?(?:port (\S+) ?)?(?:proto (tcp|udp))?$/.exec(rest.join(' '));
  const from = m?.[2] ?? 'any';
  if (!m || (!m[2] && !m[3]) || (from !== 'any' && !/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(from))) return { error: 'Invalid syntax' };
  const proto = m[1] ?? m[4];
  const to = m[3] ? parsePort(proto ? `${m[3]}/${proto}` : m[3]) : { to: ANYWHERE, from: ANYWHERE };
  return 'error' in to ? to : { to: to.to, from: from === 'any' || from === '0.0.0.0/0' ? ANYWHERE : from };
}

/** The rules as `status` prints them: each rule open to anyone exists for IPv6 too. */
const rowsOf = (rules: UfwRule[]) => [
  ...rules.map((r) => ({ ...r, v6: false })),
  ...rules.filter((r) => r.from === ANYWHERE).map((r) => ({ ...r, to: `${r.to} (v6)`, from: `${ANYWHERE} (v6)`, v6: true })),
];

function statusLines(ufw: UfwState, mode: string | undefined): string[] {
  if (!ufw.active) return ['Status: inactive'];
  const detailed = mode === 'verbose' || mode === 'numbered';
  const lead = mode === 'numbered' ? '     ' : '';
  const rows = rowsOf(ufw.rules);
  return [
    'Status: active',
    ...(mode === 'verbose' ? ['Logging: on (low)', `Default: ${past[ufw.incoming]} (incoming), ${past[ufw.outgoing]} (outgoing), disabled (routed)`, 'New profiles: skip'] : []),
    ...(rows.length ? ['', `${lead}To                         Action      From`, `${lead}--                         ------      ----`,
      ...rows.map((r, i) => `${mode === 'numbered' ? `[${String(i + 1).padStart(2)}] ` : ''}${r.to.padEnd(26)} ${`${r.action.toUpperCase()}${detailed ? ' IN' : ''}`.padEnd(11)} ${r.from.padEnd(26)}`), ''] : []),
  ];
}

export function runUfw(state: TerminalState, args: string[], asRoot: boolean): TextToolResult & { state: TerminalState } {
  const ufw = ufwOf(state);
  const say = (texts: string[], next?: UfwState, type: OutputLine['type'] = 'output', status = 0) => ({ lines: texts.map((text) => ({ text, type })), status, state: next ? { ...state, ufw: next } : state });
  const fail = (text: string) => say([`ERROR: ${text}`], undefined, 'error', 1);
  const words = args.filter((a) => a !== '--force');
  const verb = words[0]?.toLowerCase();
  if (!asRoot && verb !== 'version' && verb !== '--version') return fail('You need to be root to run this script');
  /** Rules changed: ufw speaks twice, for IPv4 and for IPv6. */
  const changed = (what: string, from: string, rules: UfwRule[]) => {
    const text = ufw.active ? what : 'Rules updated';
    return say(from === ANYWHERE ? [text, `${text} (v6)`] : [text], { ...ufw, rules });
  };
  switch (verb) {
    case 'status':
      return words[1] && !['verbose', 'numbered'].includes(words[1]) ? fail('Invalid syntax') : say(statusLines(ufw, words[1]));
    case 'enable':
      return say(['Firewall is active and enabled on system startup'], { ...ufw, active: true });
    case 'disable':
      return say(['Firewall stopped and disabled on system startup'], { ...ufw, active: false });
    case 'reload':
      return say([ufw.active ? 'Firewall reloaded' : 'Firewall not enabled (skipping reload)']);
    case 'show':
      if (words[1] !== 'added') return say(['Ici, ufw show ne connaît que : ufw show added'], undefined, 'info');
      return say(["Added user rules (see 'ufw status' for running firewall):", ...(ufw.rules.length ? ufw.rules.map((r) => (r.from === ANYWHERE ? `ufw ${r.action} ${r.to}` : `ufw ${r.action} from ${r.from}${r.to === ANYWHERE ? '' : ` to any port ${r.to.replace('/', ' proto ')}`}`)) : ['(None)'])]);
    case 'default': {
      const policy = words.find((w) => ['allow', 'deny', 'reject'].includes(w)) as UfwState['incoming'] | undefined;
      const side = words.includes('outgoing') ? 'outgoing' : 'incoming';
      if (!policy || words.length > 3) return fail('Invalid syntax');
      return say([`Default ${side} policy changed to '${policy}'`, '(be sure to update your rules accordingly)'], { ...ufw, [side]: policy });
    }
    case 'delete': {
      const shown = rowsOf(ufw.rules);
      if (/^\d+$/.test(words[1] ?? '')) {
        const row = shown[Number(words[1]) - 1];
        if (!row) return fail(`Could not find rule '${words[1]}'`);
        const to = row.to.replace(' (v6)', '');
        return say(['Rule deleted'], { ...ufw, rules: ufw.rules.filter((r) => !(r.to === to && row.from.startsWith(r.from))) });
      }
      const rule = parseRule(words.slice(2));
      if (!['allow', 'deny', 'reject', 'limit'].includes(words[1] ?? '') || 'error' in rule) return fail('error' in rule ? rule.error : 'Invalid syntax');
      const kept = ufw.rules.filter((r) => !(r.action === words[1] && r.to === rule.to && r.from === rule.from));
      if (kept.length === ufw.rules.length) return say(['Could not delete non-existent rule', 'Could not delete non-existent rule (v6)']);
      return changed('Rule deleted', rule.from, kept);
    }
    case 'allow':
    case 'deny':
    case 'reject':
    case 'limit': {
      if (words.length < 2) return fail('Invalid syntax');
      if (words[1] === 'out') return say(['Les règles pour ce qui sort ne sont pas simulées ici.'], undefined, 'info');
      const rule = parseRule(words.slice(1));
      if ('error' in rule) return fail(rule.error);
      const at = ufw.rules.findIndex((r) => r.to === rule.to && r.from === rule.from);
      if (at >= 0 && ufw.rules[at].action === verb) return say(['Skipping adding existing rule', ...(rule.from === ANYWHERE ? ['Skipping adding existing rule (v6)'] : [])]);
      const added: UfwRule = { action: verb, ...rule };
      return changed(at >= 0 ? 'Rule updated' : 'Rule added', rule.from, at >= 0 ? ufw.rules.map((r, i) => (i === at ? added : r)) : [...ufw.rules, added]);
    }
    case 'version':
    case '--version':
      return say(['ufw 0.36.2']);
    case 'reset':
    case 'insert':
    case 'prepend':
    case 'route':
    case 'app':
    case 'logging':
      return say([`ufw ${verb} n'est pas simulé ici. Essayez : status, allow, deny, delete, default, enable, disable.`], undefined, 'info');
    default:
      return fail('Invalid syntax');
  }
}
