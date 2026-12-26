import type { OutputLine, TerminalEnv, TerminalState } from './types';
import { cardsOf, isOffline, isUp, type NetworkCard } from './activity';
import { resolverOf } from './dns';
import type { TextToolResult } from './textTools';

/**
 * The addresses of the machine and the way out of the local network: `ip`
 * (Linux, iproute2 6.1, captured on Ubuntu 24.04 on 22 December 2026),
 * `ifconfig` and `route -n get default` (macOS), `ipconfig` (Windows). The
 * macOS and Windows layouts follow their documentation, not a capture.
 */
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const shown = (texts: string[]): TextToolResult => ({ lines: out(texts), status: 0 });
const noted = (text: string): TextToolResult => ({ lines: [{ text, type: 'info' }], status: 0 });

/** The cards that are on. One that is switched off keeps its place in the list, without an address. */
const cardsUp = (state: TerminalState): NetworkCard[] => cardsOf(state).filter((c) => isUp(state, c));

const toNumber = (ip: string): number => ip.split('.').reduce((n, part) => n * 256 + Number(part), 0);
const toAddress = (n: number): string => [24, 16, 8, 0].map((shift) => Math.floor(n / 2 ** shift) % 256).join('.');
const maskOf = (prefix: number): number => 2 ** 32 - 2 ** (32 - prefix);
const networkOf = (card: NetworkCard): string => toAddress(Math.floor(toNumber(card.address) / 2 ** (32 - card.prefix)) * 2 ** (32 - card.prefix));
const broadcastOf = (card: NetworkCard): string => toAddress(toNumber(networkOf(card)) + 2 ** (32 - card.prefix) - 1);

/** The name each system gives a card: `eth0`, `en0`, `Ethernet`. */
const NAMES: Record<TerminalEnv, Record<NetworkCard['kind'], string>> = {
  linux: { wired: 'eth0', wifi: 'wlan0', vpn: 'tun0' },
  macos: { wired: 'en0', wifi: 'en1', vpn: 'utun3' },
  windows: { wired: 'Ethernet adapter Ethernet', wifi: 'Wireless LAN adapter Wi-Fi', vpn: 'Unknown adapter VPN' },
};

/** The name of a card on this system. A Mac without a cable socket calls its Wi-Fi `en0`. */
export const cardName = (state: TerminalState, card: NetworkCard, env: TerminalEnv): string =>
  (env === 'macos' && card.kind === 'wifi' && !cardsOf(state).some((c) => c.kind === 'wired') ? NAMES.macos.wired : NAMES[env][card.kind]);

/** Every address but the loopback one, as `hostname -I` lists them. */
export const ownAddresses = (state: TerminalState): string[] => cardsUp(state).map((c) => c.address);

const LOOPBACK_BRIEF = 'lo               UNKNOWN        127.0.0.1/8 ';

function ipAddress(state: TerminalState, brief: boolean): string[] {
  // A VPN's card does not stay without the card it goes through.
  const cards = cardsOf(state).filter((c) => c.kind !== 'vpn' || isUp(state, c));
  if (brief) {
    return [LOOPBACK_BRIEF, ...cards.map((c) => (isUp(state, c)
      ? `${NAMES.linux[c.kind].padEnd(16)} ${(c.kind === 'vpn' ? 'UNKNOWN' : 'UP').padEnd(14)} ${c.address}/${c.prefix} `
      : `${NAMES.linux[c.kind].padEnd(16)} ${'DOWN'.padEnd(14)} `))];
  }
  const forever = '       valid_lft forever preferred_lft forever';
  return [
    '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000',
    '    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00',
    '    inet 127.0.0.1/8 scope host lo', forever,
    ...cards.flatMap((c, i) => {
      const name = NAMES.linux[c.kind];
      if (!isUp(state, c)) return [`${i + 2}: ${name}: <BROADCAST,MULTICAST> mtu 1500 qdisc fq_codel state DOWN group default qlen 1000`, `    link/ether ${c.mac} brd ff:ff:ff:ff:ff:ff`];
      return c.kind === 'vpn'
        ? [`${i + 2}: ${name}: <POINTOPOINT,MULTICAST,NOARP,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UNKNOWN group default qlen 500`, '    link/none ', `    inet ${c.address}/${c.prefix} scope global ${name}`, forever]
        : [`${i + 2}: ${name}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000`, `    link/ether ${c.mac} brd ff:ff:ff:ff:ff:ff`, `    inet ${c.address}/${c.prefix} brd ${broadcastOf(c)} scope global ${name}`, forever];
    }),
  ];
}

/** `ip link`: the cards without their addresses. */
function ipLink(state: TerminalState, brief: boolean, only?: string): string[] {
  const all = ipAddress(state, false).filter((l) => !/^ +(?:inet|valid_lft)/.test(l));
  // Two lines per card: its name, then its hardware address.
  const lines = only === undefined ? all : all.filter((l, i) => (/^\d+: (\S+):/.exec(l) ?? /^\d+: (\S+):/.exec(all[i - 1] ?? ''))?.[1] === only);
  if (!brief) return lines.map((l) => l.replace(/( state \w+) group/, '$1 mode DEFAULT group'));
  return lines.flatMap((l, i) => {
    const card = /^\d+: (\S+): (<\S+>).* state (\w+)/.exec(l);
    return card ? [`${card[1].padEnd(16)} ${card[3].padEnd(14)} ${/link\/\w+ (\S*)/.exec(lines[i + 1])?.[1] ?? ''} ${card[2]} `] : [];
  });
}

function ipRoute(state: TerminalState): string[] {
  const cards = cardsUp(state);
  return [
    ...cards.filter((c) => c.gateway).map((c) => `default via ${c.gateway} dev ${NAMES.linux[c.kind]} `),
    ...cards.map((c) => `${networkOf(c)}/${c.prefix} dev ${NAMES.linux[c.kind]} proto kernel scope link src ${c.address} `),
  ];
}

const isShort = (typed: string | undefined, full: string): boolean => typed === undefined || (typed !== '' && full.startsWith(typed));

export function runIp(state: TerminalState, args: string[]): TextToolResult {
  const flags = args.filter((a) => a.startsWith('-'));
  const [object, action, ...rest] = args.filter((a) => !a.startsWith('-'));
  const unknown = flags.find((f) => !/^-(br(ief)?|4|c(olor)?(=\w+)?)$/.test(f));
  if (unknown) return noted(`ip ${unknown} n'est pas simulé ici. Essayez : ip -br a`);
  if (!object) return { lines: [{ text: 'Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }', type: 'error' }, { text: 'where  OBJECT := { address | link | neighbour | route | ... }', type: 'error' }], status: 255 };
  const reads = (isShort(action, 'show') || action === 'list' || action === 'ls') && !rest.length;
  if (isShort(object, 'address') || object === 'addr') {
    return reads ? shown(ipAddress(state, flags.some((f) => f.startsWith('-br')))) : noted('Ici, ip a lit les adresses, sans filtre ni changement. Essayez : ip a');
  }
  if (isShort(object, 'route')) return reads ? shown(ipRoute(state)) : noted('Ici, ip route lit le chemin vers l\'extérieur, sans rien changer. Essayez : ip route');
  // `ip link set wlan0 down` is in networkSwitch.ts.
  const brief = flags.some((f) => f.startsWith('-br'));
  // `ip link show wlan0`, `ip link show dev wlan0`: that card only.
  const only = rest[0] === 'dev' ? rest[1] : rest[0];
  if (isShort(object, 'link') && isShort(action, 'show') && only && rest.length === (rest[0] === 'dev' ? 2 : 1)) {
    const found = ipLink(state, brief, only);
    return found.length ? shown(found) : { lines: [{ text: `Device "${only}" does not exist.`, type: 'error' }], status: 1 };
  }
  if (isShort(object, 'link')) return reads ? shown(ipLink(state, brief)) : noted('Ici, ip link montre les cartes, et sait en éteindre ou en rallumer une. Essayez : ip link');
  if (['neighbour', 'neighbor', 'neigh', 'rule', 'netns'].some((o) => o.startsWith(object))) return noted(`ip ${object} n'est pas simulé ici. Essayez : ip a ou ip route`);
  return { lines: [{ text: `Object "${object}" is unknown, try "ip help".`, type: 'error' }], status: 1 };
}

/** `resolvectl status`: which DNS server the computer really asks (systemd 255, from its documentation). */
export function runResolvectl(state: TerminalState, args: string[]): TextToolResult {
  const [verb = 'status'] = args;
  const links = cardsOf(state).map((c, i) => ({ link: `Link ${i + 2} (${NAMES.linux[c.kind]})`, on: isUp(state, c) }));
  if (verb === 'dns') return shown(['Global:', ...links.map(({ link, on }) => `${link}:${on ? ` ${resolverOf(state)}` : ''}`)]);
  if (verb !== 'status') return noted('Ici, resolvectl connaît status et dns.');
  return shown([
    'Global', '         Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported', '  resolv.conf mode: stub',
    ...links.flatMap(({ link, on }) => !on ? ['', link, '    Current Scopes: none'] : ['', link, '    Current Scopes: DNS', `Current DNS Server: ${resolverOf(state)}`, `       DNS Servers: ${resolverOf(state)}`]),
  ]);
}

/** `scutil --dns` on a Mac: the first resolver only. */
export function runScutil(state: TerminalState, args: string[]): TextToolResult {
  if (args[0] !== '--dns') return noted('Ici, scutil connaît --dns, qui montre les serveurs DNS.');
  const card = cardsOf(state)[0];
  if (isOffline(state)) return shown(['No DNS configuration available']);
  return shown(['DNS configuration', '', 'resolver #1', `  nameserver[0] : ${resolverOf(state)}`, `  if_index : 11 (${card ? cardName(state, card, 'macos') : NAMES.macos.wired})`, '  flags    : Request A records', '  reach    : 0x00020002 (Reachable,Directly Reachable Address)']);
}

export function runIfconfig(state: TerminalState, args: string[]): TextToolResult {
  const wanted = args.find((a) => !a.startsWith('-'));
  if (args.length > 1 || args.some((a) => a.startsWith('-') && a !== '-a')) return noted('Ici, ifconfig lit les adresses, sans rien changer. Essayez : ifconfig');
  const hex = (n: number) => `0x${n.toString(16).padStart(8, '0')}`;
  const blocks: Array<[string, string[]]> = [
    ['lo0', ['lo0: flags=8049<UP,LOOPBACK,RUNNING,MULTICAST> mtu 16384', '\tinet 127.0.0.1 netmask 0xff000000']],
    ...cardsOf(state).filter((c) => c.kind !== 'vpn' || isUp(state, c)).map((c): [string, string[]] => {
      const name = cardName(state, c, 'macos');
      if (!isUp(state, c)) return [name, [`${name}: flags=8822<BROADCAST,SMART,SIMPLEX,MULTICAST> mtu 1500`, `\tether ${c.mac}`, '\tstatus: inactive']];
      return [name, c.kind === 'vpn'
        ? [`${name}: flags=8051<UP,POINTOPOINT,RUNNING,MULTICAST> mtu 1380`, `\tinet ${c.address} --> ${c.address} netmask ${hex(maskOf(c.prefix))}`]
        : [`${name}: flags=8863<UP,BROADCAST,SMART,RUNNING,SIMPLEX,MULTICAST> mtu 1500`, `\tether ${c.mac}`, `\tinet ${c.address} netmask ${hex(maskOf(c.prefix))} broadcast ${broadcastOf(c)}`, '\tstatus: active']];
    }),
  ];
  const kept = blocks.filter(([name]) => !wanted || name === wanted);
  return kept.length ? shown(kept.flatMap(([, lines]) => lines)) : { lines: [{ text: `ifconfig: interface ${wanted} does not exist`, type: 'error' }], status: 1 };
}

/** `route -n get default` on macOS: the gateway. */
export function runRoute(state: TerminalState, args: string[]): TextToolResult {
  if (args.filter((a) => a !== '-n').join(' ') !== 'get default') return noted('Ici, route ne connaît que la route par défaut : route -n get default');
  const card = cardsUp(state).find((c) => c.gateway);
  if (!card) return { lines: [{ text: 'route: writing to routing socket: not in table', type: 'error' }], status: 1 };
  return shown([
    '   route to: default', 'destination: default', '       mask: default', `    gateway: ${card.gateway}`, `  interface: ${cardName(state, card, 'macos')}`,
    '      flags: <UP,GATEWAY,DONE,STATIC,PRCLONING,GLOBAL>',
  ]);
}

/** `ipconfig` on Windows. macOS has another one, for one card: `ipconfig getifaddr en0`. */
export function runIpconfig(state: TerminalState, args: string[], env: TerminalEnv): TextToolResult {
  const cards = cardsUp(state);
  if (env === 'macos') {
    if (args[0] !== 'getifaddr' || args.length !== 2) return noted('Sur macOS, ipconfig lit une carte à la fois : ipconfig getifaddr en0. Pour toutes les voir : ifconfig');
    const card = cards.find((c) => cardName(state, c, 'macos') === args[1]);
    return card ? shown([card.address]) : { lines: [], status: 1 };
  }
  const all = args[0]?.toLowerCase() === '/all';
  if (args.length && !all) return noted(`ipconfig ${args[0]} n'est pas simulé ici. Essayez ipconfig seul.`);
  const row = (name: string, value: string) => `   ${`${name} ${'. '.repeat(20)}`.slice(0, 34)}: ${value}`;
  return shown([
    '', 'Windows IP Configuration', '',
    ...(all ? [row('Host Name', state.hostname), row('Primary Dns Suffix', ''), row('Node Type', 'Hybrid'), row('IP Routing Enabled.', 'No'), ''] : []),
    ...cards.flatMap((c) => ['', `${NAMES.windows[c.kind]}:`, '',
      row('Connection-specific DNS Suffix ', ''),
      ...(all ? [row('Description', c.kind === 'vpn' ? 'VPN Tunnel' : 'Ethernet Controller'), row('Physical Address', c.mac.toUpperCase().replace(/:/g, '-')), row('DHCP Enabled', 'No')] : []),
      row('IPv4 Address.', c.address),
      row('Subnet Mask', toAddress(maskOf(c.prefix))),
      row('Default Gateway', c.gateway ?? ''),
      ...(all && c.gateway ? [row('DNS Servers', resolverOf(state))] : [])]),
  ]);
}
