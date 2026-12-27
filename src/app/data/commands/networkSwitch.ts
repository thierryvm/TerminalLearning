import { activityOf, cardsOf, isOffline, isUp, type NetworkCard, type SwitchedOff } from './activity';
import { cardName } from './interfaces';
import { parsePsArgs, psList, type PsCmdlet } from './psParams';
import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalState } from './types';

/**
 * Cutting the network from the terminal, and turning it back on: `nmcli` and
 * `ip link set` (Linux, NetworkManager 1.46 and iproute2 6.1, captured on
 * Ubuntu 24.04 on 26 December 2026), `networksetup` (macOS, from its manual),
 * `Get-`, `Disable-` and `Enable-NetAdapter` (Windows, from Microsoft's
 * documentation). The state is `activity.switchedOff`; every command that uses
 * the network reads it through `isOffline`.
 */
type Switched = TextToolResult & { state: TerminalState };
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const shown = (state: TerminalState, texts: string[]): Switched => ({ lines: out(texts), status: 0, state });
const failed = (state: TerminalState, status: number, ...texts: string[]): Switched => ({ lines: texts.map((text) => ({ text, type: 'error' as const })), status, state });
const noted = (state: TerminalState, text: string): Switched => ({ lines: [{ text, type: 'info' }], status: 0, state });

const offOf = (state: TerminalState): SwitchedOff => activityOf(state).switchedOff ?? {};
const withOff = (state: TerminalState, change: SwitchedOff): TerminalState =>
  ({ ...state, activity: { ...activityOf(state), switchedOff: { ...offOf(state), ...change } } });
function setCard(state: TerminalState, kind: NetworkCard['kind'], on: boolean): TerminalState {
  const others = (offOf(state).cards ?? []).filter((k) => k !== kind);
  return withOff(state, { cards: on ? others : [...others, kind] });
}
/** A real cable or antenna, not a VPN. */
const physical = (state: TerminalState): NetworkCard[] => cardsOf(state).filter((c) => c.kind !== 'vpn');

// ─── Linux ───────────────────────────────────────────────────────────────────

/** `nmcli n off`, `nmcli net off`: each word can be cut short. */
const word = (typed: string, full: string): boolean => typed !== '' && full.startsWith(typed);
const table = (rows: string[][]): string[] => {
  const width = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  return rows.map((r) => `${r.map((cell, i) => cell.padEnd(width[i])).join('  ')} `);
};
const enabled = (on: boolean): string => (on ? 'enabled' : 'disabled');
const NOT_UNDERSTOOD = (typed: string): string => `Error: argument '${typed}' not understood. Try passing --help instead.`;

function deviceRows(state: TerminalState): string[][] {
  const { networking, radio } = offOf(state);
  return [['DEVICE', 'TYPE', 'STATE', 'CONNECTION'], ...cardsOf(state).filter((c) => c.kind !== 'vpn' || isUp(state, c)).map((c) => {
    const name = cardName(state, c, 'linux');
    if (c.kind === 'vpn') return [name, 'tun', 'connected (externally)', name];
    const type = c.kind === 'wifi' ? 'wifi' : 'ethernet';
    if (isUp(state, c)) return [name, type, 'connected', c.kind === 'wifi' ? 'Box-Maison' : 'Wired connection 1'];
    return [name, type, networking ? 'unmanaged' : radio && c.kind === 'wifi' ? 'unavailable' : 'disconnected', '--'];
  }), ['lo', 'loopback', networking ? 'unmanaged' : 'connected (externally)', networking ? '--' : 'lo']];
}

export function runNmcli(state: TerminalState, args: string[]): Switched {
  const option = args.find((a) => a.startsWith('-'));
  if (option) return noted(state, `nmcli ${option} n'est pas simulé ici. Essayez : nmcli networking`);
  const [object = '', verb, value] = args;
  if (!object) return noted(state, 'Ici, nmcli se tape avec un mot de plus. Essayez : nmcli networking');
  if (word(object, 'networking')) {
    if (verb === undefined) return shown(state, [enabled(!offOf(state).networking)]);
    if (word(verb, 'on')) return shown(withOff(state, { networking: false }), []);
    if (word(verb, 'off')) return shown(withOff(state, { networking: true }), []);
    if (word(verb, 'connectivity')) return shown(state, [isOffline(state) ? 'none' : 'full']);
    return failed(state, 2, NOT_UNDERSTOOD(verb));
  }
  if (word(object, 'radio')) {
    const wifi = physical(state).some((c) => c.kind === 'wifi');
    if (verb === undefined || (word(verb, 'all') && value === undefined)) return shown(state, table([['WIFI-HW', 'WIFI', 'WWAN-HW', 'WWAN'], [wifi ? 'enabled' : 'missing', enabled(!offOf(state).radio), 'missing', 'enabled']]));
    if (!word(verb, 'wifi') && !word(verb, 'all')) return failed(state, 2, NOT_UNDERSTOOD(verb));
    if (value === undefined) return shown(state, [enabled(!offOf(state).radio)]);
    if (value !== 'on' && value !== 'off') return failed(state, 2, `Error: invalid '${verb}' argument: '${value}' (use on/off).`);
    return shown(withOff(state, { radio: value === 'off' }), []);
  }
  if (word(object, 'device')) {
    if (verb === undefined || word(verb, 'status')) return shown(state, table(deviceRows(state)));
    const connects = word(verb, 'connect');
    if (!connects && !(word(verb, 'disconnect') && verb.length > 1)) return noted(state, `nmcli device ${verb} n'est pas simulé ici. Essayez : nmcli networking`);
    if (value === undefined) return failed(state, 2, 'Error: No interface specified.');
    const card = physical(state).find((c) => cardName(state, c, 'linux') === value);
    if (!card) return failed(state, 10, `Error: Device '${value}' not found.`, ...(connects ? [] : ['Error: not all devices found.']));
    if (offOf(state).networking || (offOf(state).radio && card.kind === 'wifi')) return failed(state, connects ? 4 : 6, `Error: Device '${value}' is not available.`);
    return connects
      ? shown(setCard(state, card.kind, true), [`Device '${value}' successfully activated with '5fa1c2d0-0000-4000-8000-000000000001'.`])
      : shown(setCard(state, card.kind, false), [`Device '${value}' successfully disconnected.`]);
  }
  if (['general', 'connection', 'agent', 'monitor'].some((o) => word(object, o))) return noted(state, `nmcli ${object} n'est pas simulé ici. Essayez : nmcli networking`);
  return failed(state, 2, NOT_UNDERSTOOD(object));
}

/** `sudo ip link set wlan0 down`; undefined when the line asks for something else. */
export function runIpLinkSet(state: TerminalState, args: string[], asRoot: boolean): Switched | undefined {
  const [object, action, ...typed] = args;
  if (!object || !'link'.startsWith(object) || !action || action.length > 3 || !'set'.startsWith(action)) return undefined;
  const words = typed[0] === 'dev' ? typed.slice(1) : typed;
  const wish = words.find((w) => w === 'up' || w === 'down');
  const name = words.find((w) => w !== wish && w !== 'dev');
  if (!name || !wish || words.filter((w) => w !== 'dev').length !== 2) return noted(state, 'Ici, ip link set éteint une carte (down) ou la rallume (up). Le nom de la carte se lit avec ip a.');
  const card = physical(state).find((c) => cardName(state, c, 'linux') === name);
  if (!card) return failed(state, 1, `Cannot find device "${name}"`);
  if (!asRoot) return failed(state, 2, 'RTNETLINK answers: Operation not permitted');
  return shown(setCard(state, card.kind, wish === 'up'), []);
}

// ─── macOS ───────────────────────────────────────────────────────────────────

/** A Mac always has Wi-Fi: outside a lesson, its only card is that one. */
const macWifi = (state: TerminalState): NetworkCard | undefined =>
  physical(state).find((c) => c.kind === 'wifi') ?? (activityOf(state).cards ? undefined : physical(state)[0]);
const macPort = (state: TerminalState, card: NetworkCard): string => (card === macWifi(state) ? 'Wi-Fi' : 'Ethernet');

/** `sudo ifconfig en0 down`; undefined when the line asks for something else. */
export function runIfconfigSet(state: TerminalState, args: string[], asRoot: boolean): Switched | undefined {
  const [name, wish, ...rest] = args;
  if (rest.length || (wish !== 'up' && wish !== 'down')) return undefined;
  const card = physical(state).find((c) => cardName(state, c, 'macos') === name);
  if (!card) return failed(state, 1, `ifconfig: interface ${name} does not exist`);
  if (!asRoot) return failed(state, 1, `ifconfig: ${wish}: permission denied`);
  return shown(setCard(state, card.kind, wish === 'up'), []);
}

export function runNetworksetup(state: TerminalState, args: string[]): Switched {
  const [verb = '', target, wish] = args;
  const cards = physical(state);
  const wifi = macWifi(state);
  const which = verb.toLowerCase();
  if (which === '-listallhardwareports') {
    return shown(state, [...cards.flatMap((c) => ['', `Hardware Port: ${macPort(state, c)}`, `Device: ${cardName(state, c, 'macos')}`, `Ethernet Address: ${c.mac}`]), '', 'VLAN Configurations', '===================']);
  }
  if (which === '-listallnetworkservices') {
    return shown(state, ['An asterisk (*) denotes that a network service is disabled.', ...cards.map((c) => macPort(state, c))]);
  }
  if (which === '-getairportpower' || which === '-setairportpower') {
    const reads = which === '-getairportpower';
    if (!target || (!reads && !/^(on|off)$/i.test(wish ?? ''))) return failed(state, 4, '** Error: The parameters were not valid.');
    if (!wifi || cardName(state, wifi, 'macos') !== target) return failed(state, 10, `${target} is not a Wi-Fi interface.`, '** Error: Error obtaining wireless information.');
    if (reads) return shown(state, [`Wi-Fi Power (${target}): ${isUp(state, wifi) ? 'On' : 'Off'}`]);
    return shown(setCard(state, wifi.kind, /^on$/i.test(wish)), []);
  }
  if (which === '-setnetworkserviceenabled') {
    if (!target || !/^(on|off)$/i.test(wish ?? '')) return failed(state, 4, '** Error: The parameters were not valid.');
    const card = cards.find((c) => macPort(state, c) === target);
    if (!card) return failed(state, 8, `${target} is not a recognized network service.`, '** Error: The parameters were not valid.');
    return shown(setCard(state, card.kind, /^on$/i.test(wish)), []);
  }
  return noted(state, `networksetup${verb ? ` ${verb}` : ''} n'est pas simulé ici. Essayez : networksetup -listallhardwareports`);
}

// ─── Windows ─────────────────────────────────────────────────────────────────

const NAME = { name: 'Name', aliases: ['ifAlias', 'InterfaceAlias'], type: 'System.String[]' };
const DESCRIPTION = { name: 'InterfaceDescription', aliases: ['ifDesc'], type: 'System.String[]' };
const CMDLETS: Record<string, PsCmdlet> = {
  'get-netadapter': { name: 'Get-NetAdapter', own: [NAME, DESCRIPTION, { name: 'IncludeHidden' }, { name: 'Physical' }], positions: ['Name'] },
  'disable-netadapter': { name: 'Disable-NetAdapter', own: [NAME, DESCRIPTION, { name: 'IncludeHidden' }, { name: 'PassThru' }], shouldProcess: true, positions: ['Name'] },
  'enable-netadapter': { name: 'Enable-NetAdapter', own: [NAME, DESCRIPTION, { name: 'IncludeHidden' }, { name: 'PassThru' }], shouldProcess: true, positions: ['Name'] },
};
const ADAPTERS: Record<NetworkCard['kind'], { name: string; description: string; index: number; speed: string }> = {
  wired: { name: 'Ethernet', description: 'Realtek PCIe GbE Family Controller', index: 7, speed: '1 Gbps' },
  wifi: { name: 'Wi-Fi', description: 'Intel(R) Wi-Fi 6 AX201 160MHz', index: 12, speed: '866.7 Mbps' },
  vpn: { name: 'VPN', description: 'VPN Tunnel', index: 21, speed: '100 Mbps' },
};

export function runNetAdapter(state: TerminalState, cmd: string, args: string[]): Switched {
  const cmdlet = CMDLETS[cmd];
  const parsed = parsePsArgs(cmdlet, args);
  if (!('switches' in parsed)) return { lines: [parsed], status: 1, state };
  const by = parsed.values.InterfaceDescription === undefined ? 'Name' : 'InterfaceDescription';
  const typed = psList(parsed.values[by]);
  const cards = cardsOf(state);
  const matches = (wanted: string, c: NetworkCard): boolean => {
    const name = ADAPTERS[c.kind][by === 'Name' ? 'name' : 'description'].toLowerCase();
    const w = wanted.toLowerCase();
    return w === '*' || w === name || (w.endsWith('*') && !w.slice(0, -1).includes('*') && name.startsWith(w.slice(0, -1)));
  };
  const missing = typed.find((w) => !w.includes('*') && !cards.some((c) => matches(w, c)));
  if (missing) return failed(state, 1, `${cmdlet.name}: No MSFT_NetAdapter objects found with property '${by}' equal to '${missing}'.  Verify the value of the property and retry.`);
  const found = cards.filter((c) => !typed.length || typed.some((w) => matches(w, c)));
  if (cmd === 'get-netadapter') {
    if (!found.length) return shown(state, []);
    const row = (c: string[]) => `${c[0].padEnd(25)} ${c[1].padEnd(39)} ${c[2].padStart(7)} ${c[3].padEnd(12)} ${c[4].padEnd(17)} ${c[5].padStart(14)}`;
    const titles = ['Name', 'InterfaceDescription', 'ifIndex', 'Status', 'MacAddress', 'LinkSpeed'];
    return shown(state, ['', row(titles), row(titles.map((t) => '-'.repeat(t.length))), ...found.map((c) => {
      const { name, description, index, speed } = ADAPTERS[c.kind];
      const on = isUp(state, c);
      return row([name, description, String(index), on ? 'Up' : c.kind === 'vpn' ? 'Disconnected' : 'Disabled', c.mac.toUpperCase().replace(/:/g, '-'), on ? speed : '0 bps']);
    }), '']);
  }
  if (!typed.length) return noted(state, `Indiquez la carte par son nom : ${cmdlet.name} -Name "…". Get-NetAdapter les montre toutes.`);
  const names = found.map((c) => ADAPTERS[c.kind].name);
  if (parsed.switches.has('WhatIf')) return shown(state, names.map((n) => `What if: ${cmdlet.name} '${n}'`));
  const after = found.reduce((s, c) => setCard(s, c.kind, cmd === 'enable-netadapter'), state);
  // Turning a card off is a risky gesture: PowerShell asks first, unless `-Confirm:$false`.
  const asks = (cmd === 'disable-netadapter' && !args.some((a) => /^-(?:confirm|cf):\$false$/i.test(a))) || parsed.switches.has('Confirm');
  if (!asks) return shown(after, []);
  return {
    lines: [
      ...out(names.flatMap((n) => ['', 'Confirm', 'Are you sure you want to perform this action?', `${cmdlet.name} '${n}'`, '[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "Y"): Y'])),
      { text: '(simulation : ce terminal a répondu Y pour vous. Sur un vrai PC, tapez Y puis Entrée)', type: 'info' },
    ],
    status: 0, state: after,
  };
}

/** `Get-NetAdapter -Name Wi-Fi | Disable-NetAdapter`: the cards come through the pipe, as `Get-NetAdapter` wrote them. */
export function pipedNetAdapter(state: TerminalState, cmd: string, args: string[], input: string[]): Switched {
  const names = Object.values(ADAPTERS).map((a) => a.name).filter((n) => input.some((line) => line.slice(0, 25).trim() === n));
  return names.length ? runNetAdapter(state, cmd, ['-Name', names.join(','), ...args]) : shown(state, []);
}
