import type { OutputLine, TerminalState } from './types';
import { parsePsArgs, psList, type PsCmdlet, type PsParam } from './psParams';
import type { PsRecord } from './psValue';

/**
 * Windows services: `Get-Service`, `Start-Service`, `Stop-Service`,
 * `Restart-Service` and `Set-Service`. Tables, `-WhatIf` and « not found »
 * captured in PowerShell 7.6 on Windows 11 on 23 December 2026; the names on
 * display are those of an English Windows. PowerShell is open as administrator
 * here, as in the firewall lessons.
 */
export type StartType = 'Automatic' | 'Manual' | 'Disabled';
export interface SimService {
  name: string;
  display: string;
  status: 'Running' | 'Stopped';
  startType: StartType;
  /** It stopped by itself, on an error. */
  failed?: boolean;
  /** It cannot start: its settings are wrong. */
  broken?: boolean;
  /** When it last started or stopped; the start of the machine when absent. */
  since?: number;
  /** Times it was started again: each one gets another number. */
  starts?: number;
}

const service = (name: string, display: string, status: SimService['status'] = 'Running', startType: StartType = 'Automatic'): SimService => ({ name, display, status, startType });
const DEFAULTS: SimService[] = [
  service('Audiosrv', 'Windows Audio'),
  service('BITS', 'Background Intelligent Transfer Service', 'Stopped', 'Manual'),
  service('Dhcp', 'DHCP Client'),
  service('Dnscache', 'DNS Client'),
  service('EventLog', 'Windows Event Log'),
  service('mpssvc', 'Windows Defender Firewall'),
  service('RemoteRegistry', 'Remote Registry', 'Stopped', 'Disabled'),
  service('Spooler', 'Print Spooler'),
  service('Themes', 'Themes'),
  service('W32Time', 'Windows Time', 'Stopped', 'Manual'),
  service('WinDefend', 'Microsoft Defender Antivirus Service'),
  service('wuauserv', 'Windows Update', 'Stopped', 'Manual'),
];

export const servicesOf = (state: TerminalState): SimService[] => state.services ?? DEFAULTS;
/** The usual services, some of them as a lesson wants them. */
export const withServices = (...changed: SimService[]): SimService[] =>
  [...DEFAULTS.filter((s) => !changed.some((c) => c.name === s.name)), ...changed].sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1));

const NAMES = 'System.String[]';
const NAME: PsParam = { name: 'Name', aliases: ['ServiceName'], type: NAMES };
const DISPLAY: PsParam = { name: 'DisplayName', aliases: ['DN'], type: NAMES };
const FILTERS: PsParam[] = [{ name: 'Include', type: NAMES }, { name: 'Exclude', type: NAMES }];
const change = (name: string, ...own: PsParam[]): PsCmdlet => ({ name, own: [NAME, DISPLAY, ...own, { name: 'PassThru' }, ...FILTERS], shouldProcess: true, positions: ['Name'] });
const CMDLETS: Record<string, PsCmdlet> = {
  'get-service': { name: 'Get-Service', own: [NAME, { name: 'DependentServices', aliases: ['DS'] }, { name: 'RequiredServices', aliases: ['SDO', 'ServicesDependedOn'] }, DISPLAY, ...FILTERS], positions: ['Name'] },
  'start-service': change('Start-Service'),
  'stop-service': change('Stop-Service', { name: 'Force' }, { name: 'NoWait' }),
  'restart-service': change('Restart-Service', { name: 'Force' }),
  'set-service': {
    name: 'Set-Service',
    own: [NAME, { name: 'DisplayName', aliases: ['DN'], type: 'System.String' }, { name: 'Description', type: 'System.String' }, { name: 'StartupType', aliases: ['StartMode', 'SM', 'ST', 'StartType'], type: 'System.String' }, { name: 'Status', type: 'System.String' }, { name: 'Force' }, { name: 'PassThru' }],
    shouldProcess: true,
    positions: ['Name'],
  },
};

export const SERVICE_CMDLETS: ReadonlySet<string> = new Set([...Object.keys(CMDLETS), 'gsv', 'sasv', 'spsv']);
const FULL_NAME: Record<string, string> = { gsv: 'get-service', sasv: 'start-service', spsv: 'stop-service' };

const HEAD = ['', 'Status   Name               DisplayName', '------   ----               -----------'];
const cut = (text: string, width: number): string => (text.length > width ? `${text.slice(0, width - 1)}…` : text);
const row = (s: SimService): string => `${s.status.padEnd(8)} ${cut(s.name, 18).padEnd(18)} ${s.display}`;
const tableOf = (services: SimService[]): OutputLine[] => (services.length ? [...HEAD, ...services.map(row), ''] : []).map((text) => ({ text, type: 'output' }));

/** `Get-Service` as objects, StartType included, which its table does not show. */
export function serviceRecords(state: TerminalState, shown: string[]): PsRecord[] {
  return servicesOf(state).filter((s) => shown.includes(row(s))).map((s) => ({
    row: [['Name', s.name], ['DisplayName', s.display], ['Status', s.status], ['StartType', s.startType], ['ServiceName', s.name], ['CanStop', s.status === 'Running']],
    rank: { Status: s.status === 'Running' ? 4 : 1, StartType: { Automatic: 2, Manual: 3, Disabled: 4 }[s.startType] },
    look: { head: HEAD, line: row(s), text: s.name },
  }));
}

/** `*` and `?`, read by hand: a long pattern stays cheap. */
function like(pattern: string, text: string): boolean {
  const [p, t] = [pattern.toLowerCase(), text.toLowerCase()];
  let [at, star, from] = [0, -1, 0];
  for (let i = 0; i < t.length;) {
    if (p[at] === '*') { star = at++; from = i; }
    else if (at < p.length && (p[at] === '?' || p[at] === t[i])) { at++; i++; }
    else if (star >= 0) { at = star + 1; i = ++from; }
    else return false;
  }
  return /^\**$/.test(p.slice(at));
}

const failure = (text: string): OutputLine => ({ text, type: 'error' });
const note = (text: string): OutputLine => ({ text, type: 'info' });

export function runService(state: TerminalState, cmd: string, args: string[]): { lines: OutputLine[]; state: TerminalState } {
  const key = FULL_NAME[cmd] ?? cmd;
  const cmdlet = CMDLETS[key];
  const only = (...lines: OutputLine[]) => ({ lines, state });
  const parsed = parsePsArgs(cmdlet, args);
  if (!('switches' in parsed)) return only(parsed);
  const { values, switches } = parsed;
  const setting = key === 'set-service';
  if (values.Include ?? values.Exclude ?? values.Description ?? (switches.has('DependentServices') || switches.has('RequiredServices') || switches.has('Confirm') || undefined)) {
    return only(note(setting
      ? `Ici, ${cmdlet.name} connaît le nom du service, -StartupType et -Status.`
      : key === 'get-service' ? `Ici, ${cmdlet.name} connaît le nom du service et -DisplayName.` : `Ici, ${cmdlet.name} connaît le nom du service, -DisplayName et -WhatIf.`));
  }
  if (setting && values.DisplayName !== undefined) return only(note(`Ici, ${cmdlet.name} connaît le nom du service, -StartupType et -Status.`));

  const byDisplay = values.Name === undefined && values.DisplayName !== undefined;
  const wanted = psList(byDisplay ? values.DisplayName : values.Name);
  if (!wanted.length && key !== 'get-service') return only(note(`Indiquez le service : ${cmdlet.name} Spooler`));
  const all = servicesOf(state);
  const lines: OutputLine[] = [];
  const found = new Set<SimService>();
  for (const name of wanted.length ? wanted : ['*']) {
    const matching = all.filter((s) => like(name, byDisplay ? s.display : s.name));
    matching.forEach((s) => found.add(s));
    // A pattern that matches nothing is no error.
    if (!matching.length && !/[*?]/.test(name)) {
      lines.push(failure(setting
        ? `Set-Service: Service '${name}' was not found on computer '.'.`
        : `${cmdlet.name}: Cannot find any service with ${byDisplay ? 'display' : 'service'} name '${name}'.`));
    }
  }
  const targets = all.filter((s) => found.has(s));
  if (key === 'get-service') return only(...lines, ...tableOf(targets));

  const startType = values.StartupType === undefined ? undefined : (['Automatic', 'Manual', 'Disabled'] as const).find((t) => t.toLowerCase() === values.StartupType!.toLowerCase());
  const status = values.Status === undefined ? undefined : (['Running', 'Stopped'] as const).find((t) => t.toLowerCase() === values.Status!.toLowerCase());
  if (setting && ((values.StartupType !== undefined && !startType) || (values.Status !== undefined && !status))) {
    return only(note('Ici, -StartupType connaît Automatic, Manual et Disabled ; -Status connaît Running et Stopped.'));
  }
  if (switches.has('WhatIf')) {
    return only(...lines, ...targets.map((s): OutputLine => ({ text: `What if: Performing the operation "${cmdlet.name}" on target "${s.display} (${s.name})".`, type: 'output' })));
  }
  const goal = key === 'stop-service' ? 'Stopped' : setting ? status : 'Running';
  const after = new Map<SimService, SimService>();
  for (const s of targets) {
    const next = { ...s, startType: startType ?? s.startType };
    // A disabled service refuses to start; one that runs already is left alone.
    if (goal === 'Running' && next.startType === 'Disabled' && (s.status === 'Stopped' || key === 'restart-service')) {
      lines.push(failure(`${cmdlet.name}: Service '${s.display} (${s.name})' cannot be started due to the following error: Cannot start service '${s.name}' on computer '.'.`));
      if (key === 'restart-service') after.set(s, { ...next, status: 'Stopped' });
      continue;
    }
    after.set(s, { ...next, status: goal ?? s.status });
  }
  const services = all.map((s) => after.get(s) ?? s);
  return { lines: [...lines, ...(switches.has('PassThru') ? tableOf([...after.values()]) : [])], state: after.size ? { ...state, services } : state };
}
