import type { OutputLine, TerminalState } from './types';
import { isOffline, openSockets, type OpenSocket } from './activity';
import { parsePsArgs, psList, type PsCmdlet, type PsParam } from './psParams';
import { getopt, type OptionSpec, type TextToolResult } from './textTools';

/**
 * Which ports are open, and by which program: `ss` (Linux, iproute2 6.1),
 * `lsof -i` (macOS and Linux), `netstat -ano` and `Get-NetTCPConnection`
 * (Windows). `ss` and `lsof` layouts were captured on Ubuntu 24.04 on
 * 21 December 2026; the Windows ones follow Microsoft's documentation.
 */
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const failed = (...texts: string[]): TextToolResult => ({ lines: texts.map((text) => ({ text, type: 'error' as const })), status: 1 });
const noted = (text: string): TextToolResult => ({ lines: [{ text, type: 'info' }], status: 0 });
const isV6 = (address: string) => address.includes(':');
const bracketed = (address: string) => (isV6(address) ? `[${address}]` : address);
const anyAddress = (address: string) => (isV6(address) ? '::' : '0.0.0.0');

// ─── ss ──────────────────────────────────────────────────────────────────────

const SS_SPEC: OptionSpec = {
  flags: 'tulnap46H',
  valued: '',
  unsupported: 'rmoeiKsEZzNbSdwxMOTQfFDA0',
  long: {
    tcp: { key: 't', valued: false }, udp: { key: 'u', valued: false }, listening: { key: 'l', valued: false }, numeric: { key: 'n', valued: false },
    all: { key: 'a', valued: false }, processes: { key: 'p', valued: false }, ipv4: { key: '4', valued: false }, ipv6: { key: '6', valued: false },
    'no-header': { key: 'H', valued: false },
  },
  unsupportedLong: ['resolve', 'memory', 'options', 'extended', 'info', 'kill', 'summary', 'events', 'unix', 'raw', 'dccp', 'packet', 'family', 'query', 'filter'],
};
/** Names of /etc/services, shown when `-n` is not given. */
const SERVICES: Record<number, string> = { 22: 'ssh', 25: 'smtp', 53: 'domain', 80: 'http', 443: 'https', 3306: 'mysql', 5432: 'postgresql' };

export function runSs(state: TerminalState, args: string[], asRoot: boolean): TextToolResult {
  const parsed = getopt('ss', args, SS_SPEC);
  if ('status' in parsed) return parsed;
  if (parsed.operands.length) return noted('Les filtres de ss ne sont pas simulés ici. Filtrez avec grep : ss -tln | grep :22');
  const has = (key: string) => parsed.options.some((o) => o.key === key);
  const both = has('t') === has('u');
  const family = (s: OpenSocket) => (has('4') === has('6') ? true : has('6') === isV6(s.localAddress));
  const rows = openSockets(state)
    .filter((s) => both || (s.protocol === 'tcp' ? has('t') : has('u')))
    .filter((s) => has('a') || Boolean(s.peer) !== has('l'))
    .filter(family)
    .sort((a, b) => (a.protocol === b.protocol ? 0 : a.protocol === 'udp' ? -1 : 1));
  const port = (n: number) => (has('n') ? String(n) : SERVICES[n] ?? String(n));
  const cells = rows.map((s) => ({
    netid: s.protocol,
    state: s.peer ? 'ESTAB' : s.protocol === 'tcp' ? 'LISTEN' : 'UNCONN',
    send: s.peer || s.protocol === 'udp' ? '0' : '511',
    local: bracketed(s.localAddress),
    localPort: port(s.localPort),
    peer: bracketed(s.peer?.address ?? anyAddress(s.localAddress)),
    peerPort: s.peer ? port(s.peer.port) : '*',
    // Without root, the programs of the other accounts are not named.
    process: has('p') && (asRoot || s.owner === state.user) ? ` users:(("${s.program}",pid=${s.pid},fd=3))` : '',
  }));
  const width = (title: string, key: keyof (typeof cells)[number]) => Math.max(title.length, ...cells.map((c) => c[key].length));
  const stateW = width('State', 'state');
  const localW = width('Local Address', 'local');
  const localPortW = width('Port', 'localPort');
  const peerW = width('Peer Address', 'peer');
  const peerPortW = width('Port', 'peerPort');
  const processW = width('Process', 'process');
  const line = (c: Record<keyof (typeof cells)[number], string>, recv: string) =>
    `${both ? `${c.netid.padEnd(5)} ` : ''}${c.state.padEnd(stateW)} ${recv.padEnd(6)} ${c.send.padEnd(6)} ${c.local.padStart(localW)}:${c.localPort.padEnd(localPortW)} ${c.peer.padStart(peerW)}:${c.peerPort.padEnd(peerPortW)}${c.process.padEnd(processW)}`;
  const header = line({ netid: 'Netid', state: 'State', send: 'Send-Q', local: 'Local Address', localPort: 'Port', peer: 'Peer Address', peerPort: 'Port', process: 'Process' }, 'Recv-Q').trimEnd();
  return { lines: out([...(has('H') ? [] : [header]), ...cells.map((c) => line(c, '0'))]), status: 0 };
}

// ─── lsof -i ─────────────────────────────────────────────────────────────────

/** `lsof -i -P -n`, `lsof -i :3000`, `lsof -iTCP -sTCP:LISTEN`: the network files only. */
export function runLsof(state: TerminalState, args: string[], asRoot: boolean): TextToolResult {
  let network = false;
  let protocol: string | undefined;
  let port: number | undefined;
  let listening = false;
  let numeric = false;
  let named = true;
  let onlyPids = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (/^-[nP]+$/.test(a)) { numeric ||= a.includes('P'); named &&= !a.includes('n'); continue; }
    if (a === '-t') { onlyPids = true; continue; }
    if (/^-s(tcp:listen)?$/i.test(a)) {
      if ((a.length > 2 ? a.slice(2) : args[++i] ?? '').toLowerCase() !== 'tcp:listen') return noted('Ici, lsof -s ne connaît que -sTCP:LISTEN.');
      listening = true;
      continue;
    }
    const attached = /^-([nPt]*)i(.*)$/.exec(a);
    if (!attached) return a.startsWith('-') ? noted(`lsof ${a} n'est pas simulé ici. Pour les ports ouverts : lsof -i -P -n`) : noted('lsof sur un fichier n\'est pas simulé ici. Pour les ports ouverts : lsof -i -P -n');
    network = true;
    numeric ||= attached[1].includes('P');
    named &&= !attached[1].includes('n');
    onlyPids ||= attached[1].includes('t');
    const filter = attached[2] || (/^((tcp|udp)?:\d+|tcp|udp)$/i.test(args[i + 1] ?? '') ? args[++i] : '');
    const m = /^(tcp|udp)?(?::(\d+))?$/i.exec(filter);
    if (!m) return failed(`lsof: unacceptable port specification in: -i ${filter}`);
    protocol = m[1]?.toLowerCase();
    port = m[2] === undefined ? undefined : Number(m[2]);
  }
  if (!network) return noted('Sans option, lsof liste des milliers de fichiers ouverts. Pour les ports : lsof -i -P -n');
  const rows = openSockets(state)
    .filter((s) => (asRoot || s.owner === state.user) && (!protocol || s.protocol === protocol))
    .filter((s) => port === undefined || s.localPort === port || s.peer?.port === port)
    .filter((s) => !listening || (s.protocol === 'tcp' && !s.peer));
  // Nothing found: lsof prints nothing and exits 1.
  if (!rows.length) return { lines: [], status: 1 };
  // `lsof -ti :3000`: the numbers alone, made for `kill`.
  if (onlyPids) return { lines: out([...new Set(rows.map((s) => s.pid))].sort((a, b) => a - b).map(String)), status: 0 };
  // Without -n, lsof looks up names; only the machine's own is known here.
  const host = (address: string) => (named && (address === '127.0.0.1' || address === '::1') ? 'localhost' : bracketed(address));
  const portName = (n: number) => (numeric ? String(n) : SERVICES[n] ?? String(n));
  const place = (address: string, n: number) => `${address === '0.0.0.0' || address === '::' ? '*' : host(address)}:${portName(n)}`;
  const pidW = Math.max(5, ...rows.map((s) => String(s.pid).length + 1));
  const userW = Math.max(4, ...rows.map((s) => s.owner.length));
  return {
    lines: out([
      `COMMAND ${'PID'.padStart(pidW - 1)} ${'USER'.padStart(userW)}   FD   TYPE DEVICE SIZE/OFF NODE NAME`,
      ...rows.map((s, i) => {
        const name = s.peer ? `${place(s.localAddress, s.localPort)}->${place(s.peer.address, s.peer.port)} (ESTABLISHED)` : `${place(s.localAddress, s.localPort)}${s.protocol === 'tcp' ? ' (LISTEN)' : ''}`;
        return `${s.program.slice(0, 9).padEnd(7)} ${String(s.pid).padStart(pidW - 1)} ${s.owner.padStart(userW)}    3u  ${isV6(s.localAddress) ? 'IPv6' : 'IPv4'} ${String(20480 + i).padStart(6)}      0t0  ${s.protocol.toUpperCase()} ${name}`;
      }),
    ]),
    status: 0,
  };
}

// ─── Windows ─────────────────────────────────────────────────────────────────

/** When a card is switched off, Windows drops the connections that used it; the ports that wait stay. Linux and macOS keep them until the program gives up. */
const windowsSockets = (state: TerminalState): OpenSocket[] => openSockets(state).filter((s) => !s.peer || !isOffline(state) || /^127\.|^::1$/.test(s.peer.address));

/** `netstat -ano`: the active connections, and the ports that wait with `-a`. */
export function runNetstat(state: TerminalState, args: string[]): TextToolResult {
  const letters = args.flatMap((a) => [...a.replace(/^[-/]/, '').toLowerCase()]);
  const bad = args.find((a) => !/^[-/][ano]+$/i.test(a));
  if (bad) return noted(`netstat ${bad} n'est pas simulé ici. Essayez netstat -ano.`);
  const withPid = letters.includes('o');
  const rows = windowsSockets(state).filter((s) => s.peer || letters.includes('a'));
  const row = (protocol: string, local: string, foreign: string, status: string, pid: string) =>
    `  ${protocol.padEnd(6)} ${local.padEnd(22)} ${foreign.padEnd(22)} ${withPid ? `${status.padEnd(15)} ${pid}` : status}`.trimEnd();
  return {
    lines: out(['', 'Active Connections', '', row('Proto', 'Local Address', 'Foreign Address', 'State', 'PID'),
      ...rows.map((s) => {
        const foreign = s.peer ? `${bracketed(s.peer.address)}:${s.peer.port}` : s.protocol === 'udp' ? '*:*' : `${bracketed(anyAddress(s.localAddress))}:0`;
        return row(s.protocol.toUpperCase(), `${bracketed(s.localAddress)}:${s.localPort}`, foreign, s.peer ? 'ESTABLISHED' : s.protocol === 'udp' ? '' : 'LISTENING', String(s.pid));
      })]),
    status: 0,
  };
}

const typed = (name: string, type: string): PsParam => ({ name, type });
const GET_TCP: PsCmdlet = {
  name: 'Get-NetTCPConnection',
  own: [typed('LocalAddress', 'System.String[]'), typed('LocalPort', 'System.UInt16[]'), typed('RemoteAddress', 'System.String[]'), typed('RemotePort', 'System.UInt16[]'), typed('State', 'State[]'), typed('OwningProcess', 'System.UInt32[]')],
  positions: ['LocalAddress', 'LocalPort', 'RemoteAddress', 'RemotePort'],
};

export function runNetTcp(state: TerminalState, args: string[]): { lines: OutputLine[] } {
  const parsed = parsePsArgs(GET_TCP, args);
  if (!('switches' in parsed)) return { lines: [parsed] };
  let rows = windowsSockets(state).filter((s) => s.protocol === 'tcp').map((s) => ({
    LocalAddress: s.localAddress,
    LocalPort: String(s.localPort),
    RemoteAddress: s.peer?.address ?? anyAddress(s.localAddress),
    RemotePort: String(s.peer?.port ?? 0),
    State: s.peer ? 'Established' : 'Listen',
    OwningProcess: String(s.pid),
  }));
  for (const key of ['LocalAddress', 'LocalPort', 'RemoteAddress', 'RemotePort', 'State', 'OwningProcess'] as const) {
    const wanted = psList(parsed.values[key]);
    if (!wanted.length) continue;
    rows = rows.filter((r) => wanted.some((w) => w.toLowerCase() === r[key].toLowerCase()));
    if (!rows.length) {
      return { lines: [{ text: `Get-NetTCPConnection: No MSFT_NetTCPConnection objects found with property '${key}' equal to '${wanted[0]}'.  Verify the value of the property and retry.`, type: 'error' }] };
    }
  }
  const row = (c: string[]) => `${c[0].padEnd(35)} ${c[1].padEnd(9)} ${c[2].padEnd(35)} ${c[3].padEnd(10)} ${c[4].padEnd(11)} ${c[5].padEnd(14)} ${c[6]}`;
  const titles = ['LocalAddress', 'LocalPort', 'RemoteAddress', 'RemotePort', 'State', 'AppliedSetting', 'OwningProcess'];
  return {
    lines: out(['', row(titles), row(titles.map((t) => '-'.repeat(t.length))),
      ...rows.map((r) => row([r.LocalAddress, r.LocalPort, r.RemoteAddress, r.RemotePort, r.State, '', r.OwningProcess])), '']),
  };
}
