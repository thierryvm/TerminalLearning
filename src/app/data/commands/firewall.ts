import type { FirewallProfile, OutputLine, TerminalState } from './types';
import { parsePsArgs, psList, type PsCmdlet, type PsParam } from './psParams';

/**
 * `Get-NetFirewallProfile` and `Set-NetFirewallProfile`: is the Windows
 * firewall on, and does it keep a trace of what it blocks? Parameters from
 * Microsoft's documentation (NetSecurity module); the list follows the format
 * PowerShell gives these objects, not captured on a real Windows.
 */
const PROFILES = ['Domain', 'Private', 'Public'];
const NAME: PsParam = { name: 'Name', aliases: ['Profile'], type: 'System.String[]' };
const GPO = 'Microsoft.PowerShell.Cmdletization.GeneratedTypes.NetSecurity.GpoBoolean';
const NOT_SIMULATED: PsParam[] = ['DefaultInboundAction', 'DefaultOutboundAction', 'NotifyOnListen', 'LogAllowed', 'LogFileName', 'LogMaxSizeKilobytes', 'PolicyStore']
  .map((name) => ({ name, type: 'System.String' }));
const GET: PsCmdlet = { name: 'Get-NetFirewallProfile', own: [NAME, { name: 'All' }, { name: 'PolicyStore', type: 'System.String' }], positions: ['Name'] };
const SET: PsCmdlet = {
  name: 'Set-NetFirewallProfile',
  own: [NAME, { name: 'All' }, { name: 'Enabled', type: GPO }, { name: 'LogBlocked', type: GPO }, ...NOT_SIMULATED, { name: 'PassThru' }],
  shouldProcess: true,
  positions: ['Name'],
};
const WINDOWS_DEFAULT: FirewallProfile = { enabled: true, logBlocked: false };

export const firewallProfile = (state: TerminalState, name: string): FirewallProfile => state.firewall?.[name] ?? WINDOWS_DEFAULT;

const bool = (b: boolean) => (b ? 'True' : 'False');

function describe(state: TerminalState, name: string): OutputLine[] {
  const { enabled, logBlocked } = firewallProfile(state, name);
  const rows: Array<[string, string]> = [
    ['Name', name], ['Enabled', bool(enabled)],
    ...['DefaultInboundAction', 'DefaultOutboundAction', 'AllowInboundRules', 'AllowLocalFirewallRules', 'AllowLocalIPsecRules', 'AllowUserApps', 'AllowUserPorts', 'AllowUnicastResponseToMulticast']
      .map((k): [string, string] => [k, 'NotConfigured']),
    ['NotifyOnListen', 'True'], ['EnableStealthModeForIPsec', 'NotConfigured'],
    ['LogFileName', '%systemroot%\\system32\\LogFiles\\Firewall\\pfirewall.log'], ['LogMaxSizeKilobytes', '4096'],
    ['LogAllowed', 'False'], ['LogBlocked', bool(logBlocked)], ['LogIgnored', 'NotConfigured'], ['DisabledInterfaceAliases', '{NotConfigured}'],
  ];
  return ['', ...rows.map(([k, v]) => `${k.padEnd(31)} : ${v}`)].map((text) => ({ text, type: 'output' as const }));
}

export function runFirewallProfile(state: TerminalState, cmd: string, args: string[]): { lines: OutputLine[]; state: TerminalState } {
  const setting = cmd.startsWith('set');
  const cmdlet = setting ? SET : GET;
  const fail = (text: string, type: OutputLine['type'] = 'error') => ({ lines: [{ text, type }], state });
  const parsed = parsePsArgs(cmdlet, args);
  if (!('switches' in parsed)) return { lines: [parsed], state };

  const names: string[] = [];
  for (const typed of psList(parsed.values.Name)) {
    const name = PROFILES.find((p) => p.toLowerCase() === typed.toLowerCase());
    if (!name) return fail(`${cmdlet.name}: No MSFT_NetFirewallProfile objects found with property 'Name' equal to '${typed}'.  Verify the value of the property and retry.`);
    names.push(name);
  }
  const targets = names.length ? names : PROFILES;
  if (!setting) return { lines: [...targets.flatMap((n) => describe(state, n)), { text: '', type: 'output' }], state };

  if (!names.length && !parsed.switches.has('All')) return fail('Indiquez le profil : Set-NetFirewallProfile -Name Public -Enabled True.', 'info');
  const { Enabled, LogBlocked } = parsed.values;
  for (const [param, value] of Object.entries({ Enabled, LogBlocked })) {
    if (value !== undefined && !/^(true|false)$/i.test(value)) {
      return fail(`${cmdlet.name}: Cannot process argument transformation on parameter '${param}'. Cannot convert value "${value}" to type "${GPO}".`);
    }
  }
  if (parsed.switches.has('WhatIf') || (Enabled === undefined && LogBlocked === undefined)) {
    return fail('Rien n\'a changé. Ce terminal d\'entraînement simule les réglages -Enabled et -LogBlocked.', 'info');
  }
  const isTrue = (v: string) => v.toLowerCase() === 'true';
  const firewall = { ...state.firewall };
  for (const n of targets) {
    const now = firewallProfile(state, n);
    firewall[n] = {
      enabled: Enabled === undefined ? now.enabled : isTrue(Enabled),
      logBlocked: LogBlocked === undefined ? now.logBlocked : isTrue(LogBlocked),
    };
  }
  return { lines: [], state: { ...state, firewall } };
}
