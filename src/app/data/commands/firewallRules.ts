import { STAR, starSource } from './starPattern';
import type { OutputLine, TerminalState } from './types';
import { parsePsArgs, psList, type PsCmdlet, type PsParam } from './psParams';

/**
 * Rules of the Windows firewall: `Get-`, `New-`, `Set-`, `Enable-`, `Disable-`
 * and `Remove-NetFirewallRule`. Parameters and layout from Microsoft's
 * documentation (NetSecurity module), not captured on a real Windows. Windows
 * comes with hundreds of rules: only those of the lesson are listed here.
 */
export interface FirewallRule {
  name: string;
  displayName: string;
  enabled: boolean;
  direction: 'Inbound' | 'Outbound';
  action: 'Allow' | 'Block';
  protocol: string;
  localPort: string;
}

const text = (name: string, aliases?: string[]): PsParam => ({ name, ...(aliases ? { aliases } : {}), type: 'System.String' });
const SELECT = [text('Name', ['ID', 'InstanceID']), text('DisplayName'), text('Enabled'), text('Direction'), text('Action')];
const CMDLETS: Record<string, PsCmdlet> = {
  'get-netfirewallrule': { name: 'Get-NetFirewallRule', own: [...SELECT, { name: 'All' }], positions: ['Name'] },
  'new-netfirewallrule': { name: 'New-NetFirewallRule', own: [text('Name', ['ID']), text('DisplayName'), text('Description'), text('Enabled'), text('Profile'), text('Direction'), text('Action'), text('Protocol'), text('LocalPort'), text('RemoteAddress'), text('LocalAddress'), text('RemotePort'), text('Program')], shouldProcess: true, positions: [] },
  'set-netfirewallrule': { name: 'Set-NetFirewallRule', own: SELECT, shouldProcess: true, positions: ['Name'] },
  'enable-netfirewallrule': { name: 'Enable-NetFirewallRule', own: SELECT.slice(0, 2), shouldProcess: true, positions: ['Name'] },
  'disable-netfirewallrule': { name: 'Disable-NetFirewallRule', own: SELECT.slice(0, 2), shouldProcess: true, positions: ['Name'] },
  'remove-netfirewallrule': { name: 'Remove-NetFirewallRule', own: SELECT.slice(0, 2), shouldProcess: true, positions: ['Name'] },
};

const wildcard = (pattern: string) => new RegExp(`^${starSource(pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, STAR).replace(/\?/g, '.'))}$`, 'i');
const describe = (r: FirewallRule): string[] => [
  '', ...([
    ['Name', r.name], ['DisplayName', r.displayName], ['Description', ''], ['DisplayGroup', ''], ['Group', ''], ['Enabled', r.enabled ? 'True' : 'False'],
    ['Profile', 'Any'], ['Platform', '{}'], ['Direction', r.direction], ['Action', r.action], ['EdgeTraversalPolicy', 'Block'], ['LooseSourceMapping', 'False'],
    ['LocalOnlyMapping', 'False'], ['Owner', ''], ['PrimaryStatus', 'OK'], ['Status', 'The rule was parsed successfully from the store. (65536)'],
    ['EnforcementStatus', 'NotApplicable'], ['PolicyStoreSource', 'PersistentStore'], ['PolicyStoreSourceType', 'Local'],
  ] as const).map(([k, v]) => `${k.padEnd(21)} : ${v}`),
];

/** `22`, `22,443`, `5000-6000` or `Any`: whether the rule is about this port. */
const covers = (localPort: string, port: number): boolean =>
  localPort === 'Any' || localPort.split(',').some((part) => { const [from, to = from] = part.split('-').map(Number); return port >= from && port <= to; });
/** The active inbound TCP rules about a port, for one action. */
const about = (state: TerminalState, port: number, action: FirewallRule['action']): boolean =>
  (state.firewallRules ?? []).some((r) => r.enabled && r.direction === 'Inbound' && r.action === action && /^(tcp|any)$/i.test(r.protocol) && covers(r.localPort, port));
/** An active rule lets the outside reach the port; a rule that blocks wins anyway. */
export const windowsAllows = (state: TerminalState, port: number): boolean => about(state, port, 'Allow');
export const windowsBlocks = (state: TerminalState, port: number): boolean => about(state, port, 'Block');

export function runFirewallRule(state: TerminalState, cmd: string, args: string[]): { lines: OutputLine[]; state: TerminalState } {
  const cmdlet = CMDLETS[cmd];
  const fail = (message: string, type: OutputLine['type'] = 'error') => ({ lines: [{ text: message, type }], state });
  const parsed = parsePsArgs(cmdlet, args);
  if (!('switches' in parsed)) return { lines: [parsed], state };
  const { values, switches } = parsed;
  const rules = state.firewallRules ?? [];
  const bad = ([['Action', /^(allow|block)$/i], ['Direction', /^(inbound|outbound)$/i], ['Enabled', /^(true|false)$/i]] as const).find(([k, ok]) => values[k] !== undefined && !ok.test(values[k] ?? ''));
  if (bad) return fail(`${cmdlet.name}: Cannot process argument transformation on parameter '${bad[0]}'. Cannot convert value "${values[bad[0]]}" to type "Microsoft.PowerShell.Cmdletization.GeneratedTypes.NetSecurity.${bad[0]}".`);
  const capital = <T extends string>(v: string) => (v[0].toUpperCase() + v.slice(1).toLowerCase()) as T;
  const show = (list: FirewallRule[]): OutputLine[] => [...list.flatMap(describe), ''].map((t) => ({ text: t, type: 'output' }));

  if (cmd === 'new-netfirewallrule') {
    if (!values.DisplayName) return fail('New-NetFirewallRule: Cannot process command because of one or more missing mandatory parameters: DisplayName.');
    const localPort = values.LocalPort ? psList(values.LocalPort).join(',') : 'Any';
    if (localPort !== 'Any' && !/^(tcp|udp|6|17)$/i.test(values.Protocol ?? '')) {
      return fail('New-NetFirewallRule: The protocol must be specified when a port is given: -Protocol TCP.');
    }
    if (localPort !== 'Any' && !/^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(localPort)) return fail('New-NetFirewallRule: The port is invalid.');
    const unused = ['RemoteAddress', 'LocalAddress', 'RemotePort', 'Program', 'Profile'].find((k) => values[k] !== undefined && !/^any$/i.test(values[k] ?? ''));
    if (unused) return fail(`Le paramètre -${unused} n'est pas simulé ici.`, 'info');
    if (switches.has('WhatIf')) return fail(`What if: ${cmdlet.name} DisplayName: ${values.DisplayName}`, 'output');
    const added: FirewallRule = {
      name: values.Name ?? `{5a1c7e30-0000-4000-8000-${String(rules.length + 1).padStart(12, '0')}}`,
      displayName: values.DisplayName, enabled: values.Enabled === undefined || /^true$/i.test(values.Enabled),
      direction: capital(values.Direction ?? 'Inbound'), action: capital(values.Action ?? 'Allow'),
      protocol: ({ 6: 'TCP', 17: 'UDP' } as Record<string, string>)[values.Protocol ?? ''] ?? (values.Protocol ?? 'Any').toUpperCase().replace('ANY', 'Any'), localPort,
    };
    return { lines: show([added]), state: { ...state, firewallRules: [...rules, added] } };
  }

  const key = values.DisplayName !== undefined ? 'DisplayName' : values.Name !== undefined ? 'Name' : undefined;
  const reading = cmd === 'get-netfirewallrule';
  if (!key && !reading) return fail(`Indiquez la règle par son nom : ${cmdlet.name} -DisplayName "…"`, 'info');
  const patterns = psList(key ? values[key] : undefined).map(wildcard);
  let found = rules.filter((r) => !patterns.length || patterns.some((p) => p.test(key === 'Name' ? r.name : r.displayName)));
  if (reading) {
    found = found.filter((r) => (!values.Enabled || String(r.enabled) === values.Enabled.toLowerCase()) && (!values.Direction || r.direction.toLowerCase() === values.Direction.toLowerCase()) && (!values.Action || r.action.toLowerCase() === values.Action.toLowerCase()));
  }
  if (!found.length) {
    if (!key) return reading ? fail('Aucune règle à montrer : ce terminal ne liste que les règles ajoutées, pas les centaines que Windows installe.', 'info') : fail('');
    // A pattern without match is silent, as for files.
    if (/[*?]/.test(values[key] ?? '')) return { lines: [], state };
    return fail(`${cmdlet.name}: No MSFT_NetFirewallRule objects found with property '${key}' equal to '${values[key]}'.  Verify the value of the property and retry.`);
  }
  if (reading) return { lines: show(found), state };
  if (switches.has('WhatIf')) return fail(`What if: ${cmdlet.name} DisplayName: ${found.map((r) => r.displayName).join(', ')}`, 'output');
  if (cmd === 'remove-netfirewallrule') return { lines: [], state: { ...state, firewallRules: rules.filter((r) => !found.includes(r)) } };
  const change = (r: FirewallRule): FirewallRule => {
    if (cmd === 'enable-netfirewallrule') return { ...r, enabled: true };
    if (cmd === 'disable-netfirewallrule') return { ...r, enabled: false };
    return {
      ...r,
      ...(values.Enabled ? { enabled: /^true$/i.test(values.Enabled) } : {}),
      ...(values.Action ? { action: capital<FirewallRule['action']>(values.Action) } : {}),
      ...(values.Direction ? { direction: capital<FirewallRule['direction']>(values.Direction) } : {}),
    };
  };
  return { lines: [], state: { ...state, firewallRules: rules.map((r) => (found.includes(r) ? change(r) : r)) } };
}

/** `Get-NetFirewallRule … | Disable-NetFirewallRule`: the rules come through the pipe, as `describe` wrote them. */
export function pipedFirewallRule(state: TerminalState, cmd: string, args: string[], input: string[]): { lines: OutputLine[]; state: TerminalState } {
  const names = input.flatMap((line) => /^Name\s+: (.+)$/.exec(line)?.[1] ?? []);
  return names.length ? runFirewallRule(state, cmd, ['-Name', names.join(','), ...args]) : { lines: [], state };
}
