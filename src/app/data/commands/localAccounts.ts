import type { PsRecord } from './psValue';
import { parsePsArgs, psList, type PsCmdlet, type PsParam } from './psParams';
import type { OutputLine, TerminalState } from './types';

/**
 * The accounts of a Windows or a Mac, kept beside the files: neither system
 * writes them in a text file. PowerShell's cmdlets (module LocalAccounts,
 * PowerShell opened as administrator, English Windows) are written from their
 * documentation: that module only exists on Windows.
 */
export interface LocalUser { name: string; about: string; enabled: boolean; id: number; full?: string }
export interface LocalGroup { name: string; about: string; members: string[]; id: number }
export interface LocalAccounts { users: LocalUser[]; groups: LocalGroup[] }

const WINDOWS = (me: string, admin: boolean): LocalAccounts => ({
  users: [
    { name: 'Administrator', about: 'Built-in account for administering the computer/domain', enabled: false, id: 500 },
    { name: 'DefaultAccount', about: 'A user account managed by the system.', enabled: false, id: 503 },
    { name: 'Guest', about: 'Built-in account for guest access to the computer/domain', enabled: false, id: 501 },
    { name: me, about: '', enabled: true, id: 1001 },
  ],
  groups: [
    { name: 'Administrators', about: 'Administrators have complete and unrestricted access to the computer/domain', members: admin ? ['Administrator', me] : ['Administrator'], id: 544 },
    { name: 'Guests', about: 'Guests have the same access as members of the Users group by default', members: ['Guest'], id: 546 },
    { name: 'Remote Desktop Users', about: 'Members in this group are granted the right to logon remotely', members: [], id: 555 },
    { name: 'Users', about: 'Users are prevented from making accidental or intentional system-wide changes', members: [me], id: 545 },
  ],
});
export const windowsAccounts = (state: TerminalState): LocalAccounts => state.localAccounts ?? WINDOWS(state.user, !state.standardAccount);
export const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
const byName = <T extends { name: string }>(list: T[]): T[] => [...list].sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1));

const NAME: PsParam = { name: 'Name', type: 'System.String' };
const NAMES: PsParam = { name: 'Name', type: 'System.String[]' };
const MEMBER: PsParam = { name: 'Member', type: 'Microsoft.PowerShell.Commands.LocalPrincipal[]' };
const GROUP: PsParam = { name: 'Group', type: 'System.String' };
const SECRET: PsParam = { name: 'Password', type: 'System.Security.SecureString' };
const TEXTS: PsParam[] = [{ name: 'Description', type: 'System.String' }, { name: 'FullName', type: 'System.String' }];
const change = (name: string, own: PsParam[], positions = ['Name']): PsCmdlet => ({ name, own, shouldProcess: true, positions });
const CMDLETS: Record<string, PsCmdlet> = {
  'get-localuser': { name: 'Get-LocalUser', own: [NAMES, { name: 'SID', type: 'System.String[]' }], positions: ['Name'] },
  'new-localuser': change('New-LocalUser', [NAME, SECRET, { name: 'NoPassword' }, ...TEXTS, { name: 'AccountNeverExpires' }, { name: 'PasswordNeverExpires' }, { name: 'UserMayNotChangePassword' }, { name: 'Disabled' }]),
  'set-localuser': change('Set-LocalUser', [NAME, SECRET, ...TEXTS]),
  'enable-localuser': change('Enable-LocalUser', [NAMES]),
  'disable-localuser': change('Disable-LocalUser', [NAMES]),
  'remove-localuser': change('Remove-LocalUser', [NAMES]),
  'get-localgroup': { name: 'Get-LocalGroup', own: [NAMES], positions: ['Name'] },
  'new-localgroup': change('New-LocalGroup', [NAME, TEXTS[0]]),
  'remove-localgroup': change('Remove-LocalGroup', [NAMES]),
  'get-localgroupmember': { name: 'Get-LocalGroupMember', own: [GROUP, { ...GROUP, name: 'Name' }, { ...MEMBER, type: 'System.String' }], positions: ['Group', 'Member'] },
  'add-localgroupmember': change('Add-LocalGroupMember', [GROUP, { ...GROUP, name: 'Name' }, MEMBER], ['Group', 'Member']),
  'remove-localgroupmember': change('Remove-LocalGroupMember', [GROUP, { ...GROUP, name: 'Name' }, MEMBER], ['Group', 'Member']),
};
export const ACCOUNT_SHORT: Readonly<Record<string, string>> = { glu: 'get-localuser', nlu: 'new-localuser', rlu: 'remove-localuser', dlu: 'disable-localuser', elu: 'enable-localuser', glg: 'get-localgroup', nlg: 'new-localgroup', rlg: 'remove-localgroup', glgm: 'get-localgroupmember', algm: 'add-localgroupmember', rlgm: 'remove-localgroupmember' };
export const ACCOUNT_CMDLETS: ReadonlySet<string> = new Set([...Object.keys(CMDLETS), ...Object.keys(ACCOUNT_SHORT)]);

const WIDTH = 119;
/** A table whose last column is cut at the edge of the screen. */
function table(names: string[], rows: string[][]): { head: string[]; lines: string[] } {
  const wide = names.map((n, c) => Math.max(n.length, ...rows.map((r) => r[c].length)));
  const line = (row: string[]) => { const text = row.map((cell, c) => (c === row.length - 1 ? cell : cell.padEnd(wide[c]))).join(' '); return text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text; };
  return { head: ['', line(names), line(names.map((n) => '-'.repeat(n.length)))], lines: rows.map(line) };
}
const userTable = (users: LocalUser[]) => table(['Name', 'Enabled', 'Description'], users.map((u) => [u.name, u.enabled ? 'True' : 'False', u.about]));
const groupTable = (groups: LocalGroup[]) => table(['Name', 'Description'], groups.map((g) => [g.name, g.about]));
const memberTable = (names: string[]) => table(['ObjectClass', 'Name', 'PrincipalSource'], names.map((n) => ['User', `TERMINAL-LAB\\${n}`, 'Local']));
const shown = ({ head, lines }: { head: string[]; lines: string[] }): OutputLine[] => (lines.length ? [...head, ...lines, ''] : []).map((text) => ({ text, type: 'output' }));

const SID = 'S-1-5-21-1004336348-1177238915-682003330';
/** The same rows as objects, for `| Where-Object Enabled` and the like. */
export function accountRecords(state: TerminalState, cmdlet: string, lines: string[]): PsRecord[] {
  const { users, groups } = windowsAccounts(state);
  const key = ACCOUNT_SHORT[cmdlet] ?? cmdlet;
  const pick = <T,>(all: T[], view: { head: string[]; lines: string[] }, row: (item: T) => PsRecord['row'], text: (item: T) => string): PsRecord[] => {
    const wanted = new Set(lines.map((l) => l.trim().split(/\s{2,}| (?=True|False)/)[0]));
    return all.flatMap((item, i) => (wanted.has(view.lines[i].trim().split(/\s{2,}| (?=True|False)/)[0]) || lines.includes(view.lines[i]) ? [{ row: row(item), look: { head: view.head, line: view.lines[i], text: text(item) } }] : []));
  };
  if (key === 'get-localuser') {
    return pick(users, userTable(users), (u) => [['Name', u.name], ['Enabled', u.enabled], ['Description', u.about], ['FullName', u.full ?? ''], ['SID', `${SID}-${u.id}`], ['PrincipalSource', 'Local'], ['ObjectClass', 'User']], (u) => u.name);
  }
  if (key === 'get-localgroup') return pick(groups, groupTable(groups), (g) => [['Name', g.name], ['Description', g.about], ['SID', `S-1-5-32-${g.id}`], ['PrincipalSource', 'Local'], ['ObjectClass', 'Group']], (g) => g.name);
  const names = lines.flatMap((l) => /^User\s+TERMINAL-LAB\\(.+?)\s+Local$/.exec(l)?.[1] ?? []);
  const view = memberTable(names);
  return names.map((n, i) => ({ row: [['ObjectClass', 'User'], ['Name', `TERMINAL-LAB\\${n}`], ['PrincipalSource', 'Local']], look: { head: view.head, line: view.lines[i], text: `TERMINAL-LAB\\${n}` } }));
}

export function runLocalAccounts(state: TerminalState, cmd: string, args: string[]): { lines: OutputLine[]; state: TerminalState } {
  const key = ACCOUNT_SHORT[cmd] ?? cmd;
  const cmdlet = CMDLETS[key];
  const only = (...lines: OutputLine[]) => ({ lines, state });
  const failure = (text: string): OutputLine => ({ text: `${cmdlet.name}: ${text}`, type: 'error' });
  const parsed = parsePsArgs(cmdlet, args);
  if (!('switches' in parsed)) return only(parsed);
  const { values, switches } = parsed;
  if (switches.has('WhatIf') || switches.has('Confirm') || values.SID !== undefined) return only({ text: `Ici, ${cmdlet.name} ne connaît pas -WhatIf, -Confirm et -SID.`, type: 'info' });
  const accounts = windowsAccounts(state);
  const save = (next: Partial<LocalAccounts>, ...lines: OutputLine[]) => ({ lines, state: { ...state, localAccounts: { ...accounts, ...next } } });
  const names = psList(values.Name);
  const user = (name: string) => accounts.users.find((u) => same(u.name, name));
  const group = (name: string) => accounts.groups.find((g) => same(g.name, name));
  const reach = <T extends { name: string }>(all: T[], what: string): { found: T[]; missing: OutputLine[] } => ({
    found: names.length ? all.filter((x) => names.some((n) => (n.includes('*') ? new RegExp(`^${n.toLowerCase().replace(/[^a-z0-9*]/g, '\\$&').replace(/\*+/g, '.*')}$`).test(x.name.toLowerCase()) : same(n, x.name)))) : all,
    missing: names.filter((n) => !n.includes('*') && !all.some((x) => same(x.name, n))).map((n) => failure(`${what} ${n} was not found.`)),
  });

  if (key === 'get-localuser') { const { found, missing } = reach(accounts.users, 'User'); return only(...missing, ...shown(userTable(found))); }
  if (key === 'get-localgroup') { const { found, missing } = reach(accounts.groups, 'Group'); return only(...missing, ...shown(groupTable(found))); }
  if (key.endsWith('groupmember')) {
    const wanted = values.Group ?? values.Name;
    if (!wanted) return only({ text: `Indiquez le groupe : ${cmdlet.name} -Group Users`, type: 'info' });
    const target = group(wanted);
    if (!target) return only(failure(`Group ${wanted} was not found.`));
    const members = psList(values.Member).map((m) => m.replace(/^(?:\.|TERMINAL-LAB)\\/i, ''));
    if (key === 'get-localgroupmember') return only(...shown(memberTable([...target.members].sort().filter((m) => !members.length || members.some((x) => same(x, m))))));
    if (!members.length) return only({ text: `Indiquez le compte : ${cmdlet.name} -Group ${target.name} -Member lea`, type: 'info' });
    const lines: OutputLine[] = [];
    let list = target.members;
    for (const m of members) {
      const who = user(m);
      const inside = list.some((x) => same(x, m));
      if (!who) lines.push(failure(`Principal ${m} was not found.`));
      else if (key === 'add-localgroupmember') { if (inside) lines.push(failure(`${m} is already a member of group ${target.name}.`)); else list = [...list, who.name]; }
      else if (!inside) lines.push(failure(`Member ${m} was not found in group ${target.name}.`));
      else list = list.filter((x) => !same(x, m));
    }
    return save({ groups: accounts.groups.map((g) => (g === target ? { ...g, members: list } : g)) }, ...lines);
  }
  if (!names.length) return only({ text: `Indiquez le nom : ${cmdlet.name} -Name lea`, type: 'info' });
  const nextId = Math.max(1001, ...accounts.users.map((u) => u.id), ...accounts.groups.map((g) => g.id)) + 1;
  switch (key) {
    case 'new-localuser': {
      const [name] = names;
      if (user(name)) return only(failure(`User ${name} already exists.`));
      if (name.length > 20) return only(failure("Cannot validate argument on parameter 'Name'. The character length of the argument is too long. Shorten the character length of the argument so it is fewer than or equal to \"20\" characters, and then try the command again."));
      const made: LocalUser = { name, about: values.Description ?? '', full: values.FullName, enabled: !switches.has('Disabled'), id: nextId };
      const asks = values.Password === undefined && !switches.has('NoPassword');
      const intro = asks ? ['cmdlet New-LocalUser at command pipeline position 1', 'Supply values for the following parameters:', 'Password: ****'].map((text): OutputLine => ({ text, type: 'info' })) : [];
      return save({ users: byName([...accounts.users, made]) }, ...intro, ...shown(userTable([made])));
    }
    case 'new-localgroup': {
      const [name] = names;
      if (group(name)) return only(failure(`Group ${name} already exists.`));
      const made: LocalGroup = { name, about: values.Description ?? '', members: [], id: nextId };
      return save({ groups: byName([...accounts.groups, made]) }, ...shown(groupTable([made])));
    }
    case 'remove-localgroup': {
      const { found, missing } = reach(accounts.groups, 'Group');
      const fixed = found.filter((g) => g.id < 1000);
      return save({ groups: accounts.groups.filter((g) => !found.includes(g) || fixed.includes(g)) }, ...missing, ...fixed.map(() => failure('Cannot perform this operation on built-in accounts.')));
    }
    default: {
      const { found, missing } = reach(accounts.users, 'User');
      if (key === 'remove-localuser') {
        const kept = found.filter((u) => u.id < 1000 || u.name === state.user);
        const gone = found.filter((u) => !kept.includes(u));
        return save({ users: accounts.users.filter((u) => !gone.includes(u)), groups: accounts.groups.map((g) => ({ ...g, members: g.members.filter((m) => !gone.some((u) => u.name === m)) })) }, ...missing, ...kept.map(() => failure('Cannot perform this operation on built-in accounts.')));
      }
      const edit = (u: LocalUser): LocalUser => (key === 'set-localuser' ? { ...u, about: values.Description ?? u.about, full: values.FullName ?? u.full } : { ...u, enabled: key === 'enable-localuser' });
      return save({ users: accounts.users.map((u) => (found.includes(u) ? edit(u) : u)) }, ...missing);
    }
  }
}
