/** What the step checks of « Administrer un système » read: accounts, groups, software and small settings files, on the three systems. */
import type { ExerciseCheckContext } from '../curriculum';
import { accountsOf, groupsOf, lockOf, memberships } from '../commands/accountFiles';
import { macAccounts } from '../commands/macAccounts';
import { same, windowsAccounts } from '../commands/localAccounts';
import { packagesOf } from '../commands/packages';
import type { TerminalEnv, TerminalState } from '../commands/types';
import { homeFileContent } from '../exerciseSteps';

type Machine = Pick<ExerciseCheckContext, 'state' | 'env'>;
const local = (state: TerminalState, env: TerminalEnv) => (env === 'macos' ? macAccounts(state) : windowsAccounts(state));

export const hasAccount = ({ state, env }: Machine, name: string): boolean =>
  env === 'linux' ? accountsOf(state).some((a) => a.name === name) : local(state, env).users.some((u) => same(u.name, name));

export const hasGroup = ({ state, env }: Machine, name: string): boolean =>
  env === 'linux' ? groupsOf(state).some((g) => g.name === name) : local(state, env).groups.some((g) => same(g.name, name));

export const isMember = ({ state, env }: Machine, group: string, name: string): boolean =>
  env === 'linux'
    ? memberships(state, name).some((g) => g.name === group)
    : Boolean(local(state, env).groups.find((g) => same(g.name, group))?.members.some((m) => same(m, name)));

/** The groups that make someone master of the machine. */
export const ADMINS: Record<TerminalEnv, string> = { linux: 'sudo', macos: 'admin', windows: 'Administrators' };
export const isAdmin = (machine: Machine, name: string): boolean => isMember(machine, ADMINS[machine.env], name);

/** Nobody can open a session with this account, and it is still there. */
export const isBlocked = (machine: Machine, name: string): boolean =>
  hasAccount(machine, name) && (machine.env === 'linux'
    ? lockOf(machine.state, name).locked || Boolean(lockOf(machine.state, name).expired)
    : !windowsAccounts(machine.state).users.find((u) => same(u.name, name))?.enabled);

export const hasSoftware = ({ state, env }: Machine, name: string): boolean =>
  env === 'linux' ? Boolean(packagesOf(state).installed[name] && !packagesOf(state).installed[name].left) : Boolean(state.packages?.installed[name]);

const EDITORS = /^\s*(?:sudo\s+)?(?:nano|pico|vim?|edit)(?:\.exe)?(?=\s|$)/i;
/** The line just typed opened a full-screen editor. */
export const inEditor = ({ command }: ExerciseCheckContext): boolean => EDITORS.test(command);

/** `clé = valeur` lines of a settings file; the comments are left out. */
export function settings(state: TerminalState, file: string): Map<string, string> | undefined {
  const text = homeFileContent(state, file);
  if (text === undefined) return undefined;
  return new Map(text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
    const at = l.indexOf('=');
    return at < 0 ? [l, ''] : [l.slice(0, at).trim(), l.slice(at + 1).trim()];
  }));
}
/** A key written twice: which one counts depends on the program, and the old value is still there. */
export function doubledKey(state: TerminalState, file: string): string | undefined {
  const keys = (homeFileContent(state, file) ?? '').split('\n').map((l) => l.trim()).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => l.slice(0, l.indexOf('=')).trim());
  return keys.find((k, i) => keys.indexOf(k) !== i);
}
/** The settings of `start` with `changes` applied (`undefined`: the line is gone), and nothing else. */
export function settingsAre(state: TerminalState, file: string, start: string, changes: Record<string, string | undefined>): boolean {
  const now = settings(state, file);
  const wanted = new Map(start.split('\n').filter((l) => !l.startsWith('#')).map((l) => l.split(' = ') as [string, string]));
  for (const [key, value] of Object.entries(changes)) { if (value === undefined) wanted.delete(key); else wanted.set(key, value); }
  return doubledKey(state, file) === undefined && now?.size === wanted.size && [...wanted].every(([key, value]) => now.get(key) === value);
}
/** A line of the start that is neither changed on purpose nor still there. */
export const lostSetting = (state: TerminalState, file: string, start: string, free: string[]): string | undefined => {
  const now = settings(state, file);
  return start.split('\n').filter((l) => !l.startsWith('#')).map((l) => l.split(' = ')).find(([key, value]) => !free.includes(key) && now?.get(key) !== value)?.join(' = ');
};
