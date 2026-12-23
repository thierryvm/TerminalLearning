import { accountsOf, freeId, groupsOf, inGroup, lockOf, withAccounts, withLock, type Account } from './accountFiles';
import { lookUp, systemFile, withoutNode } from './fsEdit';
import { withNode } from './gitTree';
import { nowOf } from './machine';
import type { TextToolResult } from './textTools';
import type { DirectoryNode, OutputLine, TerminalState } from './types';

/**
 * The accounts of a Linux machine: `adduser`, `useradd`, `usermod`, `userdel`,
 * `deluser`, `groupadd`, `groupdel`, `addgroup`, `delgroup`, `gpasswd` and
 * `passwd`. Messages and statuses captured on Ubuntu 24.04 on 23 December 2026.
 * The questions of `adduser` and `passwd` are asked on screen (`shellDialog.ts`).
 */
type Result = TextToolResult & { state: TerminalState };
export const ACCOUNT_TOOLS: ReadonlySet<string> = new Set(['adduser', 'useradd', 'usermod', 'userdel', 'deluser', 'groupadd', 'addgroup', 'groupdel', 'delgroup', 'gpasswd', 'passwd']);

const out = (text: string): OutputLine => ({ text, type: 'output' });
const err = (text: string): OutputLine => ({ text, type: 'error' });
const says = (text: string): OutputLine => ({ text, type: 'info' });
const VALID = /^[a-z][a-z0-9_-]{0,31}$/;

/** Options that take a value, then those that stand alone; `-aG` is read letter by letter. */
const OPTIONS: Record<string, [string, string]> = {
  useradd: ['cdgGsu', 'mMrUN'], usermod: ['cdgGlseu', 'aLUmr'], userdel: ['', 'rf'], groupadd: ['g', 'rf'], groupdel: ['', 'f'], gpasswd: ['adAM', 'r'], passwd: ['', 'ludSe'],
};
const LONG: Record<string, string> = {
  '--create-home': 'm', '--shell': 's', '--groups': 'G', '--gid': 'g', '--comment': 'c', '--home-dir': 'd', '--home': 'd', '--append': 'a', '--lock': 'L', '--unlock': 'U',
  '--expiredate': 'e', '--members': 'M', '--remove': 'r', '--add': 'a', '--delete': 'd', '--status': 'S', '--uid': 'u', '--system': 'r', '--login': 'l', '--expire': 'e', '--force': 'f',
};
interface Read { flags: Record<string, string>; words: string[]; wrong?: string }

function readArgs(tool: string, args: string[]): Read {
  const [valued, alone] = OPTIONS[tool];
  const read: Read = { flags: {}, words: [] };
  for (let i = 0; i < args.length; i++) {
    const [name, glued] = args[i].startsWith('--') && args[i].includes('=') ? [args[i].slice(0, args[i].indexOf('=')), args[i].slice(args[i].indexOf('=') + 1)] : [args[i], undefined];
    if (!name.startsWith('-') || name === '-') { read.words.push(args[i]); continue; }
    // passwd and usermod do not mean the same thing by `lock`.
    const long = name.startsWith('--') ? (tool === 'passwd' ? { '--lock': 'l', '--unlock': 'u', '--status': 'S', '--delete': 'd' }[name] : LONG[name]) : undefined;
    const letters = name.startsWith('--') ? long ?? '?' : name.slice(1);
    for (let j = 0; j < letters.length; j++) {
      const c = letters[j];
      if (valued.includes(c)) { read.flags[c] = glued ?? (letters.slice(j + 1) || args[++i] || ''); break; }
      if (!alone.includes(c)) return { ...read, wrong: name.startsWith('--') ? `unrecognized option '${name}'` : `invalid option -- '${c}'` };
      read.flags[c] = '';
    }
  }
  return read;
}

const isoDay = (state: TerminalState): string => {
  const d = new Date(nowOf(state));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** /home/lea with the three start-up files of /etc/skel; `adduser` and `useradd -m` close it to the others. */
function withHome(state: TerminalState, account: Account): TerminalState {
  const path = account.home.split('/').filter(Boolean);
  const own = (content: string) => ({ ...systemFile(content), owner: account.name, group: account.name });
  const home: DirectoryNode = {
    type: 'directory', permissions: 'drwxr-x---', owner: account.name, group: account.name,
    children: { '.bash_logout': own('# ~/.bash_logout'), '.bashrc': own('# ~/.bashrc'), '.profile': own('# ~/.profile') },
  };
  return lookUp(state.root, path) || !lookUp(state.root, path.slice(0, -1)) ? state : { ...state, root: withNode(state.root, path, home) };
}

export function runAccounts(state: TerminalState, tool: string, args: string[], asRoot: boolean): Result {
  if (tool === 'adduser' || tool === 'deluser' || tool === 'addgroup' || tool === 'delgroup') return friendly(state, tool, args, asRoot);
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const { flags, words, wrong } = readArgs(tool, args);
  if (wrong) return only(tool === 'passwd' ? 6 : 2, err(`${tool}: ${wrong}`));
  if (tool === 'passwd') return password(state, flags, words[0], asRoot);
  const accounts = accountsOf(state);
  const groups = groupsOf(state);
  const name = tool === 'gpasswd' ? words[0] : words[words.length - 1];
  if (!name) return only(2, err(`Usage: ${tool} [options] ${tool.startsWith('group') || tool === 'gpasswd' ? 'GROUP' : 'LOGIN'}`));
  const account = accounts.find((a) => a.name === name);
  const group = groups.find((g) => g.name === name);
  const denied = (file: string, status: number) => only(status, err(`${tool}: Permission denied.`), err(`${tool}: cannot lock ${file}; try again later.`));
  const lists = (flags.G ?? '').split(',').filter(Boolean);
  const main = flags.g === undefined ? undefined : groups.find((x) => x.name === flags.g || String(x.gid) === flags.g);
  const noGroup = lists.find((g) => !groups.some((x) => x.name === g || String(x.gid) === g)) ?? (flags.g !== undefined && !main && !tool.startsWith('group') ? flags.g : undefined);

  switch (tool) {
    case 'groupadd': {
      if (!asRoot) return denied('/etc/group', 10);
      if (group) return only(9, err(`groupadd: group '${name}' already exists`));
      if (!VALID.test(name)) return only(3, err(`groupadd: '${name}' is not a valid group name`));
      return { ...only(0), state: withAccounts(state, accounts, [...groups, { name, gid: Number(flags.g) || freeId(accounts, groups), members: [] }]) };
    }
    case 'groupdel': {
      if (!group) return only(6, err(`groupdel: group '${name}' does not exist`));
      if (!asRoot) return denied('/etc/group', 10);
      const owner = accounts.find((a) => a.gid === group.gid);
      if (owner) return only(8, err(`groupdel: cannot remove the primary group of user '${owner.name}'`));
      return { ...only(0), state: withAccounts(state, accounts, groups.filter((g) => g !== group)) };
    }
    case 'gpasswd': {
      if (flags.M !== undefined) {
        const wanted = flags.M.split(',').filter(Boolean);
        const unknown = wanted.find((w) => !accounts.some((a) => a.name === w));
        if (unknown !== undefined) return only(3, err(`gpasswd: user '${unknown}' does not exist`));
        if (!group) return only(3, err(`gpasswd: group '${name}' does not exist in /etc/group`));
        if (!asRoot) return only(1, err('gpasswd: Permission denied.'));
        return { ...only(0), state: withAccounts(state, accounts, groups.map((g) => (g === group ? { ...g, members: wanted } : g))) };
      }
      const who = flags.a ?? flags.d;
      if (!who) return only(0, says('Ici, gpasswd ajoute (-a) ou retire (-d) un compte d\'un groupe : gpasswd -a compte groupe'));
      if (!accounts.some((a) => a.name === who)) return only(3, err(`gpasswd: user '${who}' does not exist`));
      if (!group) return only(3, err(`gpasswd: group '${name}' does not exist in /etc/group`));
      if (!asRoot) return only(1, err('gpasswd: Permission denied.'));
      if (flags.a !== undefined) return { ...only(0, out(`Adding user ${who} to group ${name}`)), state: member(state, who, name, true) };
      if (!group.members.includes(who)) return only(3, out(`Removing user ${who} from group ${name}`), err(`gpasswd: user '${who}' is not a member of '${name}'`));
      return { ...only(0, out(`Removing user ${who} from group ${name}`)), state: member(state, who, name, false) };
    }
    case 'useradd': {
      if (!asRoot) return denied('/etc/passwd', 1);
      if (account) return only(9, err(`useradd: user '${name}' already exists`));
      if (group && !main) return only(9, err(`useradd: group ${name} exists - if you want to add this user to that group, use -g.`));
      if (!VALID.test(name)) return only(3, err(`useradd: invalid user name '${name}': use --badname to ignore`));
      if (noGroup) return only(6, err(`useradd: group '${noGroup}' does not exist`));
      const id = freeId(accounts, groups);
      const made: Account = { name, uid: id, gid: main?.gid ?? id, about: flags.c ?? '', home: flags.d || `/home/${name}`, shell: flags.s || '/bin/sh' };
      let next = withAccounts(state, [...accounts, made], [...groups.map((g) => (lists.includes(g.name) ? { ...g, members: [...g.members, name] } : g)), ...(main ? [] : [{ name, gid: id, members: [] }])]);
      next = withLock(next, name, { set: false, locked: true });
      return { ...only(0), state: 'm' in flags ? withHome(next, made) : next };
    }
    case 'userdel': {
      if (!account) return only(6, err(`userdel: user '${name}' does not exist`));
      if (!asRoot) return denied('/etc/passwd', 1);
      if (name === state.user) return only(8, err(`userdel: user ${name} is currently used by process 1234`));
      const next = removeAccount(state, account, 'r' in flags);
      return { state: next, status: 0, lines: 'r' in flags ? [err(`userdel: ${name} mail spool (/var/mail/${name}) not found`)] : [] };
    }
    default: { // usermod
      if (!account) return only(6, err(`usermod: user '${name}' does not exist`));
      if (noGroup) return only(6, err(`usermod: group '${noGroup}' does not exist`));
      if (!Object.keys(flags).length) return only(2, err('Usage: usermod [options] LOGIN'));
      if (!asRoot) return denied('/etc/passwd', 1);
      const expiry = flags.e === undefined ? undefined : expired(flags.e, nowOf(state));
      if (expiry === null) return only(3, err(`usermod: invalid date '${flags.e}'`));
      if ('a' in flags && !lists.length) return only(2, err('usermod: -a flag is only allowed with the -G flag'));
      if (flags.l !== undefined || flags.d !== undefined || flags.u !== undefined) {
        return only(1, says('Ici, usermod connaît -aG, -rG et -G (groupes), -g (groupe principal), -s (shell), -c (nom complet), -e (expiration), -L et -U (verrou).'));
      }
      const changed = accounts.map((a) => (a === account ? { ...a, ...(flags.s !== undefined ? { shell: flags.s } : {}), ...(flags.c !== undefined ? { about: flags.c } : {}), ...(main ? { gid: main.gid } : {}) } : a));
      const after = flags.G === undefined ? groups : groups.map((g) => {
        const wanted = lists.includes(g.name) || lists.includes(String(g.gid));
        if ('r' in flags) return wanted ? { ...g, members: g.members.filter((m) => m !== name) } : g;
        // Without -a, the list replaces every other group: the classic way to lose sudo.
        if (wanted) return g.members.includes(name) ? g : { ...g, members: [...g.members, name] };
        return 'a' in flags ? g : { ...g, members: g.members.filter((m) => m !== name) };
      });
      const lock = { ...lockOf(state, name), ...(expiry === undefined ? {} : { expired: expiry }) };
      const written = withAccounts(state, changed, after);
      const next = expiry === undefined ? written : withLock(written, name, lock);
      if ('L' in flags) return { ...only(0), state: withLock(next, name, { ...lock, locked: true }) };
      if ('U' in flags) {
        if (!lock.set) return { ...only(0, err("usermod: unlocking the user's password would result in a passwordless account."), err("You should set a password with usermod -p to unlock this user's password.")), state: next };
        return { ...only(0), state: withLock(next, name, { ...lock, locked: false }) };
      }
      return { ...only(0), state: next };
    }
  }
}

/** `usermod -e 1`, `-e 2020-01-01`: the last day is over; an empty date takes it away. Null when it is no date. */
function expired(day: string, now: number): boolean | null {
  if (day === '' || day === '-1') return false;
  if (/^\d+$/.test(day)) return Number(day) * 86_400_000 <= now;
  const at = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(day) : NaN;
  return Number.isNaN(at) ? null : at <= now;
}

const member = (state: TerminalState, who: string, group: string, on: boolean): TerminalState =>
  withAccounts(state, accountsOf(state), groupsOf(state).map((g) => (g.name !== group ? g : { ...g, members: [...g.members.filter((m) => m !== who), ...(on ? [who] : [])] })));

function removeAccount(state: TerminalState, account: Account, home: boolean): TerminalState {
  const groups = groupsOf(state).filter((g) => !(g.name === account.name && g.gid === account.gid)).map((g) => ({ ...g, members: g.members.filter((m) => m !== account.name) }));
  const next = withAccounts(state, accountsOf(state).filter((a) => a.name !== account.name), groups);
  return home ? { ...next, root: withoutNode(next.root, account.home.split('/').filter(Boolean)) } : next;
}

/** `passwd lea`: the new password is typed on screen, never kept. */
function password(state: TerminalState, flags: Record<string, string>, asked: string | undefined, asRoot: boolean): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const name = asked ?? (asRoot ? 'root' : state.user);
  if (!accountsOf(state).some((a) => a.name === name)) return only(1, err(`passwd: user '${name}' does not exist`));
  if (!asRoot && (name !== state.user || 'l' in flags || 'u' in flags || 'd' in flags)) return only(1, err('l' in flags || 'u' in flags || 'd' in flags ? 'passwd: Permission denied.' : `passwd: You may not view or modify password information for ${name}.`));
  const lock = lockOf(state, name);
  if ('S' in flags) return only(0, out(`${name} ${lock.locked || !lock.set ? 'L' : 'P'} ${isoDay(state)} 0 99999 7 -1`));
  if ('l' in flags) return { ...only(0, out('passwd: password changed.')), state: withLock(state, name, { ...lock, locked: true }) };
  if ('u' in flags) {
    if (!lock.set) return only(3, err('passwd: unlocking the password would result in a passwordless account.'), err("You should set a password with usermod -p to unlock the password of this account."));
    return { ...only(0, out('passwd: password changed.')), state: withLock(state, name, { ...lock, locked: false }) };
  }
  if ('d' in flags || 'e' in flags) return only(0, says('Ici, passwd change un mot de passe, le verrouille (-l), le déverrouille (-u) ou montre son état (-S).'));
  return { ...only(0, out('passwd: password updated successfully')), state: withLock(state, name, { set: true, locked: false }) };
}

/** Debian's own tools: they ask, explain and create the home folder. */
function friendly(state: TerminalState, tool: string, args: string[], asRoot: boolean): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const words: string[] = [];
  let gecos: string | undefined;
  let into: string | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--gecos' || args[i] === '--comment') gecos = args[++i] ?? '';
    else if (args[i].startsWith('--gecos=')) gecos = args[i].slice(8);
    else if (args[i] === '--ingroup') into = args[++i];
    else if (args[i].startsWith('--ingroup=')) into = args[i].slice(10);
    else if (['--shell', '--home', '--gid', '--uid'].includes(args[i])) i += 1;
    else if (!args[i].startsWith('-')) words.push(args[i]);
  }
  const [name, second] = words;
  const accounts = accountsOf(state);
  const groups = groupsOf(state);
  const adding = tool.startsWith('add');
  if (!asRoot) return only(54, err(`fatal: Only root may ${adding ? 'add' : 'remove'} a user or group ${adding ? 'to' : 'from'} the system.`));
  if (!name) return only(52, err('fatal: Only one or two names allowed.'));
  const account = accounts.find((a) => a.name === name);

  if (second) { // `adduser lea compta`, `deluser lea compta`
    if (!account) return only(12, err(`fatal: The user \`${name}' does not exist.`));
    if (!groups.some((g) => g.name === second)) return only(13, err(`fatal: The group \`${second}' does not exist.`));
    const inside = inGroup(state, name, second);
    if (adding) return inside ? only(0, says(`info: The user \`${name}' is already a member of \`${second}'.`)) : { ...only(0, says(`info: Adding user \`${name}' to group \`${second}' ...`)), state: member(state, name, second, true) };
    return inside ? { ...only(0, says(`info: Removing user \`${name}' from group \`${second}' ...`)), state: member(state, name, second, false) } : only(42, err(`fatal: The user \`${name}' is not a member of group \`${second}'.`));
  }
  if (tool === 'addgroup' || args.includes('--group')) {
    if (adding) {
      if (groups.some((g) => g.name === name)) return only(11, err(`fatal: The group \`${name}' already exists.`));
      if (!VALID.test(name)) return only(31, ...BAD_NAME);
      const gid = freeId(accounts, groups);
      return { ...only(0, says('info: Selecting GID from range 1000 to 59999 ...'), says(`info: Adding group \`${name}' (GID ${gid}) ...`)), state: withAccounts(state, accounts, [...groups, { name, gid, members: [] }]) };
    }
  }
  if (tool === 'delgroup' || (tool === 'deluser' && args.includes('--group'))) {
    if (!groups.some((g) => g.name === name)) return only(12, err(`warn: The group \`${name}' does not exist.`));
    return { ...only(0, says(`info: Removing group \`${name}' ...`)), state: withAccounts(state, accounts, groups.filter((g) => g.name !== name)) };
  }
  if (tool === 'deluser') {
    if (!account) return only(12, err(`fatal: The user \`${name}' does not exist.`));
    const home = args.includes('--remove-home');
    return { state: removeAccount(state, account, home), status: 0, lines: [...(home ? ['info: Looking for files to backup/remove ...', 'info: Removing files ...'] : []), 'info: Removing crontab ...', `info: Removing user \`${name}' ...`].map(says) };
  }
  if (account) return only(11, err(`fatal: The user \`${name}' already exists.`));
  if (!VALID.test(name)) return only(31, ...BAD_NAME);
  const main = into === undefined ? undefined : groups.find((g) => g.name === into);
  if (into !== undefined && !main) return only(13, err(`fatal: The group \`${into}' does not exist.`));
  const id = freeId(accounts, groups);
  const made: Account = { name, uid: id, gid: main?.gid ?? id, about: gecos === undefined || !gecos.includes(',') ? `${gecos ?? ''},,,` : gecos, home: `/home/${name}`, shell: '/bin/bash' };
  const joined = groups.map((g) => (g.name === 'users' ? { ...g, members: [...g.members, name] } : g));
  const noPassword = args.includes('--disabled-password') || args.includes('--disabled-login');
  const next = withLock(withHome(withAccounts(state, [...accounts, made], [...joined, ...(main ? [] : [{ name, gid: id, members: [] }])]), made), name, { set: !noPassword, locked: noPassword });
  return { state: next, status: 0, lines: [
    ...[`Adding user \`${name}' ...`, 'Selecting UID/GID from range 1000 to 59999 ...', ...(main ? [] : [`Adding new group \`${name}' (${id}) ...`]), `Adding new user \`${name}' (${id}) with group \`${main?.name ?? name} (${main?.gid ?? id})' ...`, `Creating home directory \`/home/${name}' ...`, "Copying files from `/etc/skel' ..."].map((t) => says(`info: ${t}`)),
    ...(noPassword ? [] : [out('passwd: password updated successfully')]),
    ...[`Adding new user \`${name}' to supplemental / extra groups \`users' ...`, `Adding user \`${name}' to group \`users' ...`].map((t) => says(`info: ${t}`)),
  ] };
}
const BAD_NAME = ['err: Please enter a username matching the regular expression', '            configured via the NAME_REGEX configuration variable.  Use the', "            `--allow-bad-names' option to relax this check or reconfigure", '            NAME_REGEX in configuration.'].map(err);
