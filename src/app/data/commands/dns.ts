import { isIPv4, isIPv6, publicAddress } from './publicNames';
import type { OutputLine, TerminalEnv, TerminalState } from './types';
import { activityOf, isOffline, type DnsRecordType } from './activity';
import type { TextToolResult } from './textTools';

/**
 * Names and addresses: `dig`, `nslookup` and `Resolve-DnsName` read the records
 * of the lesson. Answers captured from DiG and nslookup 9.18 against a local
 * server on 22 December 2026; the long form of `dig` is cut to what a lesson
 * reads. Resolve-DnsName follows Microsoft's documentation.
 */
const RESOLVER = '8.8.8.8';
export const resolverOf = (state: TerminalState): string => activityOf(state).dnsServer ?? RESOLVER;
/** Nobody answers the questions about names. Another server (`nslookup nom 1.1.1.1`) helps when only the usual one is silent. */
export const namesAreCut = (state: TerminalState, server?: string): boolean => {
  const { cut } = activityOf(state);
  if (isOffline(state)) return true;
  if (cut !== 'names') return cut !== undefined;
  // On the local network, only the box may answer in place of the usual server.
  return server === undefined || server === resolverOf(state) || (/^(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\./.test(server) && server !== '192.168.1.1');
};
/** The server is given by its name, and nobody can translate it. */
const nameless = (state: TerminalState, server: string | undefined): boolean => server !== undefined && !isIPv4(server) && !isIPv6(server) && namesAreCut(state);
const TYPES = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA', 'PTR', 'ANY'];
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
/** DNS ignores case and the final dot. */
export const cleanName = (name: string): string => name.toLowerCase().replace(/\.$/, '');

/** Every record of a name; undefined when the name does not exist. Outside a lesson, see publicNames. */
function recordsOf(state: TerminalState, name: string): Partial<Record<DnsRecordType, string[]>> | undefined {
  const { dns } = activityOf(state);
  if (dns) return Object.prototype.hasOwnProperty.call(dns, name) ? dns[name] : undefined;
  const address = publicAddress(name, state.hostname);
  return address === undefined ? undefined : { A: [address] };
}

/** The address of a host; undefined when it has none. An address stays itself. */
export function addressOf(state: TerminalState, host: string): string | undefined {
  const { hosts } = activityOf(state);
  const name = cleanName(host);
  if (hosts && Object.prototype.hasOwnProperty.call(hosts, name)) return hosts[name].address;
  if (isIPv4(host) || isIPv6(host)) return host;
  // The machine knows its own names without asking any DNS.
  if (name === 'localhost' || name === state.hostname.toLowerCase()) return publicAddress(name, state.hostname);
  return namesAreCut(state) ? undefined : recordsOf(state, name)?.A?.[0];
}

type Answer = { exists: boolean; values: string[] };
function ask(state: TerminalState, name: string, type: string): Answer {
  const records = recordsOf(state, name);
  return { exists: records !== undefined, values: records?.[type as DnsRecordType] ?? [] };
}
/** `10 mail.example.com` is written with its final dot, a text between quotes. */
const written = (type: string, value: string): string => (type === 'TXT' ? `"${value}"` : type === 'MX' ? `${value}.` : value);

const notSimulated = (text: string): TextToolResult => ({ lines: [{ text, type: 'info' }], status: 0 });

export function runDig(state: TerminalState, args: string[]): TextToolResult {
  let type: string | undefined;
  let name: string | undefined;
  let answerOnly = false;
  let server: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('+')) { answerOnly ||= a === '+answer'; continue; }
    if (a.startsWith('@')) { server = a.slice(1); continue; }
    if (a === '-x') return notSimulated('dig -x (d\'une adresse vers un nom) n\'est pas simulé ici.');
    if (a === '-t') { type = args[++i]?.toUpperCase(); continue; }
    if (a.startsWith('-')) { if (a === '-p') i++; continue; }
    if (TYPES.includes(a.toUpperCase()) && type === undefined) type = a.toUpperCase();
    else name ??= cleanName(a);
  }
  if (!name) return { lines: [{ text: 'Usage: dig <hostname>', type: 'error' }], status: 1 };
  const asked = type ?? 'A';
  const from = server ?? resolverOf(state);
  if (nameless(state, server)) return { lines: [{ text: `dig: couldn't get address for '${server}': not found`, type: 'error' }], status: 10 };
  if (namesAreCut(state, server)) {
    return { lines: [...Array<string>(3).fill(`;; communications error to ${from}#53: timed out`), '', `; <<>> DiG 9.18.1 <<>> ${args.join(' ')}`, ';; global options: +cmd', ';; no servers could be reached'].map((text) => ({ text, type: 'output' })), status: 9 };
  }
  const { exists, values } = ask(state, name, asked);
  const texts = values.map((v) => written(asked, v));
  if (args.includes('+short')) return { lines: out(texts), status: 0 };
  const rows = texts.map((v) => `${name}. 299 IN ${asked} ${v}`);
  if (answerOnly && args.includes('+noall')) return { lines: out(rows), status: 0 };
  const lines = [
    `; <<>> DiG 9.18.1 <<>> ${args.join(' ')}`,
    ...(rows.length ? [';; ANSWER SECTION:', ...rows] : [`;; ->>HEADER<<- opcode: QUERY, status: ${exists ? 'NOERROR' : 'NXDOMAIN'}`, ';; QUERY: 1, ANSWER: 0']),
    ';; Query time: 12 msec', `;; SERVER: ${from}#53`,
  ];
  return { lines: out(lines), status: 0 };
}

export function runNslookup(state: TerminalState, args: string[], env: TerminalEnv): TextToolResult {
  const option = args.find((a) => /^-(?:type|query|querytype|q)=/i.test(a));
  const type = option?.split('=')[1].toUpperCase() ?? 'A';
  const [typed, server] = args.filter((a) => !a.startsWith('-'));
  if (!typed) return { lines: [{ text: 'Usage: nslookup <hostname>', type: 'error' }], status: 1 };
  const name = cleanName(typed);
  const from = server ?? resolverOf(state);
  if (nameless(state, server)) return { lines: [{ text: env === 'windows' ? `*** Can't find server address for '${server}':` : `nslookup: couldn't get address for '${server}': not found`, type: 'error' }], status: 1 };
  if (namesAreCut(state, server)) {
    // Written on the normal output, by BIND's tools too: `> panne.txt` keeps the address of the silent server.
    const wait = ['DNS request timed out.', '    timeout was 2 seconds.'];
    const texts = env === 'windows' ? [...wait, 'Server:  UnKnown', `Address:  ${from}`, '', ...wait, ...wait, '*** Request to UnKnown timed-out']
      // Apple ships an older nslookup, which does not name the server.
      : env === 'macos' ? [';; connection timed out; no servers could be reached']
      : [...Array<string>(3).fill(`;; communications error to ${from}#53: timed out`), ';; no servers could be reached'];
    return { lines: out(texts), status: 1 };
  }
  const head = [`Server:  ${from}`, env === 'windows' ? `Address:  ${from}` : `Address: ${from}#53`];
  const { exists, values } = ask(state, name, type);
  if (!exists) {
    return { lines: [...out(head), { text: env === 'windows' ? `*** ${from} can't find ${name}: Non-existent domain` : `** server can't find ${name}: NXDOMAIN`, type: 'error' }], status: 1 };
  }
  if (!values.length) return { lines: out([...head, `*** Can't find ${name}: No answer`]), status: 0 };
  const rows = type === 'TXT' ? values.map((v) => `${name} text = "${v}"`)
    : type === 'MX' ? values.map((v) => (env === 'windows' ? `${name} MX preference = ${v.replace(' ', ', mail exchanger = ')}` : `${name} mail exchanger = ${v}.`))
      : [`Name: ${name}`, ...values.map((v) => `Address: ${v}`)];
  return { lines: out([...head, 'Non-authoritative answer:', ...rows]), status: 0 };
}

export function runResolveDnsName(state: TerminalState, args: string[]): TextToolResult {
  const lower = args.map((a) => a.toLowerCase());
  const valued = (...names: string[]) => { const i = lower.findIndex((a) => names.includes(a)); return i < 0 ? undefined : args[i + 1]; };
  const positional = args.filter((a, i) => !a.startsWith('-') && !['-name', '-type', '-server'].includes(lower[i - 1]));
  const typed = valued('-name') ?? positional[0];
  const type = (valued('-type') ?? (valued('-name') ? positional[0] : positional[1]) ?? 'A').toUpperCase();
  if (!typed) return { lines: [{ text: 'Usage: Resolve-DnsName <hostname>', type: 'error' }], status: 1 };
  const name = cleanName(typed);
  if (namesAreCut(state, valued('-server'))) return { lines: [{ text: `Resolve-DnsName: ${name} : This operation returned because the timeout period expired`, type: 'error' }], status: 1 };
  const { exists, values } = ask(state, name, type);
  if (!exists) return { lines: [{ text: `Resolve-DnsName: ${name} : DNS name does not exist.`, type: 'error' }], status: 1 };
  if (!values.length) return { lines: [], status: 0 };
  const row = (cells: string[], widths: number[]) => cells.map((c, i) => c.padEnd(widths[i] ?? 0)).join(' ').trimEnd();
  const table = (titles: string[], widths: number[], rows: string[][]) => out([row(titles, widths), row(titles.map((t) => '-'.repeat(t.length)), widths), ...rows.map((r) => row(r, widths))]);
  if (type === 'MX') {
    return { lines: table(['Name', 'Type', 'TTL', 'Section', 'NameExchange', 'Preference'], [30, 4, 4, 7, 30], values.map((v) => [name, 'MX', '299', 'Answer', v.split(' ')[1], v.split(' ')[0]])), status: 0 };
  }
  if (type === 'TXT') {
    return { lines: table(['Name', 'Type', 'TTL', 'Section', 'Strings'], [30, 4, 4, 7], values.map((v) => [name, 'TXT', '299', 'Answer', `{${v}}`])), status: 0 };
  }
  return { lines: table(['Name', 'Type', 'TTL', 'Section', 'IPAddress'], [30, 4, 4, 7], values.map((v) => [name, type, '299', 'Answer', v])), status: 0 };
}
