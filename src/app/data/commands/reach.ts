import { activityOf, isOffline } from './activity';
import { ownAddresses } from './interfaces';
import { parsePsArgs, psList, type PsCmdlet } from './psParams';
import { addressOf } from './dns';
import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalEnv, TerminalState } from './types';

/**
 * Who answers when a lesson cuts something on the way out: `ping`, and
 * PowerShell's `Test-Connection` and `Test-NetConnection` (tables and errors
 * captured in PowerShell 7.6 and 7.7 on 23 December 2026).
 */
const PRIVATE = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;

export function answers(state: TerminalState, address: string): boolean {
  const { cut, cards, dnsServer } = activityOf(state);
  if (/^127\.|^::1$/.test(address) || ownAddresses(state).includes(address)) return true;
  if (isOffline(state)) return false;
  if (!cut) return true;
  if (cut === 'names') return address !== dnsServer;
  if (cut === 'internet') return PRIVATE.test(address);
  const gateway = cards?.find((c) => c.gateway)?.gateway ?? '192.168.1.1';
  return PRIVATE.test(address) && address !== gateway;
}

/** What `ping` shows when nobody answers, or when the message cannot even leave. */
export function silentPing(host: string, address: string, count: number, env: TerminalEnv, offline = false): TextToolResult {
  const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
  // iputils, captured on Ubuntu 24.04 with every card down (26 December 2026).
  if (offline && env === 'linux') return { lines: [{ text: 'ping: connect: Network is unreachable', type: 'error' }], status: 2 };
  if (env === 'windows') {
    return {
      status: 1,
      lines: [
        ...out([host === address ? `Pinging ${host} with 32 bytes of data:` : `Pinging ${host} [${address}] with 32 bytes of data:`, ...Array<string>(count).fill(offline ? 'PING: transmit failed. General failure. ' : 'Request timed out.'), '', `Ping statistics for ${address}:`]),
        { text: `    Packets: Sent = ${count}, Received = 0, Lost = ${count} (100% loss),`, type: 'error' },
      ],
    };
  }
  const mac = env === 'macos';
  const refused = offline ? ['ping: sendto: No route to host'] : [];
  const waits = mac ? [...refused, ...Array.from({ length: Math.max(0, count - 1) }, (_, i) => [...refused, `Request timeout for icmp_seq ${i}`]).flat()] : [''];
  return {
    status: env === 'macos' ? 2 : 1,
    lines: [
      ...out([mac ? `PING ${host} (${address}): 56 data bytes` : `PING ${host} (${address}) 56(84) bytes of data.`, ...waits, `--- ${host} ping statistics ---`]),
      { text: env === 'macos' ? `${count} packets transmitted, 0 packets received, 100.0% packet loss` : `${count} packets transmitted, 0 received, 100% packet loss, time ${(count - 1) * 1001}ms`, type: 'error' },
    ],
  };
}

const TEST_CONNECTION: PsCmdlet = {
  name: 'Test-Connection',
  own: [
    { name: 'TargetName', aliases: ['ComputerName'], type: 'System.String[]' }, { name: 'Count', type: 'System.Int32' }, { name: 'Quiet' }, { name: 'Ping' }, { name: 'Repeat', aliases: ['Continuous'] },
    { name: 'IPv4' }, { name: 'IPv6' }, { name: 'ResolveDestination' }, { name: 'Source', type: 'System.String' }, { name: 'MaxHops', aliases: ['Ttl', 'TimeToLive', 'Hops'], type: 'System.Int32' }, { name: 'Delay', type: 'System.Int32' },
    { name: 'BufferSize', aliases: ['Size', 'Bytes', 'BS'], type: 'System.Int32' }, { name: 'DontFragment' }, { name: 'TimeoutSeconds', type: 'System.Int32' }, { name: 'Traceroute' }, { name: 'MtuSize', aliases: ['MtuSizeDetect'] }, { name: 'TcpPort', type: 'System.Int32' }, { name: 'Detailed' },
  ],
  positions: ['TargetName'],
};
const TEST_NET: PsCmdlet = {
  name: 'Test-NetConnection',
  own: [
    { name: 'ComputerName', aliases: ['RemoteAddress', 'cn'], type: 'System.String' }, { name: 'TraceRoute' }, { name: 'Hops', type: 'System.Int32' }, { name: 'CommonTCPPort', type: 'System.String' },
    { name: 'Port', aliases: ['RemotePort'], type: 'System.Int32' }, { name: 'DiagnoseRouting' }, { name: 'InformationLevel', type: 'System.String' },
  ],
  positions: ['ComputerName', 'CommonTCPPort'],
};
const note = (text: string): TextToolResult => ({ lines: [{ text, type: 'info' }], status: 0 });
const lines = (...texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const LATENCY = [12, 11, 12, 13];

export function runTestConnection(state: TerminalState, args: string[]): TextToolResult {
  const parsed = parsePsArgs(TEST_CONNECTION, args);
  if (!('switches' in parsed)) return { lines: [parsed], status: 1 };
  const { values, switches } = parsed;
  if (Object.keys(values).some((k) => !['TargetName', 'Count', 'TimeoutSeconds'].includes(k)) || [...switches].some((s) => !['Quiet', 'Ping', 'IPv4'].includes(s))) {
    return note('Ici, Test-Connection connaît le nom ou l\'adresse, -Count et -Quiet.');
  }
  const targets = psList(values.TargetName);
  if (!targets.length) return note('Indiquez la machine : Test-Connection 127.0.0.1');
  const count = Math.min(Math.max(1, parseInt(values.Count ?? '4', 10) || 4), 10);
  const all = targets.flatMap((host): OutputLine[] => {
    const address = addressOf(state, host);
    if (!address) return switches.has('Quiet') ? lines('False') : [{ text: `Test-Connection: Testing connection to computer '${host}' failed: Cannot resolve the target name.`, type: 'error' }];
    const ok = answers(state, address);
    if (switches.has('Quiet')) return lines(ok ? 'True' : 'False');
    const own = address.startsWith('127.');
    return lines(
      '', `   Destination: ${host}`, '',
      'Ping Source           Address                   Latency BufferSize Status', '                                                   (ms)        (B)', '---- ------           -------                   ------- ---------- ------',
      ...Array.from({ length: count }, (_, i) => `${String(i + 1).padStart(4)} ${state.hostname.toUpperCase().slice(0, 16).padEnd(16)} ${address.padEnd(25)} ${(ok ? String(own ? 0 : LATENCY[i % 4]) : '*').padStart(7)} ${(ok ? '32' : '*').padStart(10)} ${ok ? 'Success' : 'TimedOut'}`), '',
    );
  });
  return { lines: all, status: all.some((l) => l.type === 'error') ? 1 : 0 };
}

/** Ports a server on the internet leaves open to everyone. */
const PUBLIC_PORTS: Record<string, number> = { http: 80, rdp: 3389, smb: 445, winrm: 5985 };

export function runTestNetConnection(state: TerminalState, args: string[]): TextToolResult {
  const parsed = parsePsArgs(TEST_NET, args);
  if (!('switches' in parsed)) return { lines: [parsed], status: 1 };
  const { values, switches } = parsed;
  if (switches.size || values.Hops || values.InformationLevel) return note('Ici, Test-NetConnection connaît le nom ou l\'adresse, et -Port.');
  const host = values.ComputerName ?? 'internetbeacon.msedge.net';
  const port = values.Port ? Number(values.Port) : values.CommonTCPPort ? PUBLIC_PORTS[values.CommonTCPPort.toLowerCase()] : undefined;
  if ((values.Port || values.CommonTCPPort) && !(port && port > 0 && port < 65536)) return note('Ici, -Port attend un numéro, de 1 à 65535.');
  const address = addressOf(state, host);
  if (!address) return { lines: [{ text: `WARNING: Name resolution of ${host} failed`, type: 'error' }, ...lines('', `ComputerName   : ${host}`, 'RemoteAddress  : ', 'InterfaceAlias : ', 'SourceAddress  : ', 'PingSucceeded  : False', '')], status: 0 };
  const own = address.startsWith('127.');
  const ok = answers(state, address);
  const [source = ''] = own ? ['127.0.0.1'] : ownAddresses(state);
  const waits = activityOf(state).sockets.some((s) => s.localPort === port && !s.peer);
  const open = port !== undefined && ok && (own ? waits : port === 80 || port === 443);
  const rows: Array<[string, string]> = [['ComputerName', host], ['RemoteAddress', address], ...(port === undefined ? [] : [['RemotePort', String(port)] as [string, string]]), ['InterfaceAlias', own ? 'Loopback Pseudo-Interface 1' : 'Ethernet'], ['SourceAddress', source]];
  // Once the port answered, there is no need for a ping.
  const ping: Array<[string, string]> = [['PingSucceeded', ok ? 'True' : 'False'], ['PingReplyDetails (RTT)', `${ok && !own ? 12 : 0} ms`]];
  const all = port === undefined ? [...rows, ...ping] : open ? [...rows, ['TcpTestSucceeded', 'True'] as [string, string]] : [...rows, ...ping, ['TcpTestSucceeded', 'False'] as [string, string]];
  const width = Math.max(...all.map(([name]) => name.length));
  return {
    lines: [
      ...(port !== undefined && !open ? [{ text: `WARNING: TCP connect to (${address} : ${port}) failed`, type: 'error' as const }] : []),
      ...(!ok ? [{ text: `WARNING: Ping to ${address} failed with status: TimedOut`, type: 'error' as const }] : []),
      ...lines('', ...all.map(([name, value]) => `${name.padEnd(width)} : ${value}`), ''),
    ],
    status: 0,
  };
}
