/**
 * Starting states of the « Administrer un système » lessons: the machines of
 * the same made-up town hall as « Dépanner un poste ». Nobody here is real.
 */
import { runAccounts } from './commands/accounts';
import { runLocalAccounts } from './commands/localAccounts';
import { runDseditgroup, runSysadminctl } from './commands/macAccounts';
import { withPackages } from './commands/packages';
import { withNode } from './commands/gitTree';
import type { DirectoryNode, TerminalEnv, TerminalState } from './commands/types';
import { withOwnFiles, withRelease, type LessonSetup } from './lessonSetup';

/** Accounts are written like in many offices: first letter, then the surname. */
export const NEW = 'ibernard';
export const LEFT = 'mdupont';
export const STAYS = 'clefebvre';
export const GROUP = 'compta';
/** A group the newcomer is already in: adding her to another one must not take it away. */
export const OTHER_GROUP = 'accueil';

const FULL: Record<string, string> = { [NEW]: 'Ines Bernard', [LEFT]: 'Marc Dupont', [STAYS]: 'Claire Lefebvre' };

function person(state: TerminalState, env: TerminalEnv, name: string): TerminalState {
  if (env === 'linux') return runAccounts(state, 'adduser', [name, '--gecos', FULL[name], '--disabled-password'], true).state;
  if (env === 'macos') return runSysadminctl(state, ['-addUser', name, '-fullName', FULL[name], '-password', '-'], true).state;
  const made = runLocalAccounts(state, 'new-localuser', [name, '-FullName', FULL[name], '-NoPassword']).state;
  return runLocalAccounts(made, 'add-localgroupmember', ['Users', name]).state;
}
function group(state: TerminalState, env: TerminalEnv, name: string, members: string[]): TerminalState {
  if (env === 'linux') return members.reduce((s, m) => runAccounts(s, 'usermod', ['-aG', name, m], true).state, runAccounts(state, 'groupadd', [name], true).state);
  if (env === 'macos') return members.reduce((s, m) => runDseditgroup(s, ['-o', 'edit', '-a', m, '-t', 'user', name], true).state, runDseditgroup(state, ['-o', 'create', name], true).state);
  return members.reduce((s, m) => runLocalAccounts(s, 'add-localgroupmember', [name, m]).state, runLocalAccounts(state, 'new-localgroup', [name]).state);
}
/** A password was chosen for the account: `passwd -S` shows it as active. */
const active = (state: TerminalState, ...names: string[]): TerminalState =>
  ({ ...state, passwords: { ...state.passwords, ...Object.fromEntries(names.map((n) => [n, { set: true, locked: false }])) } });

// ── paquets ─────────────────────────────────────────────────────────────────

/** What the lesson has the learner install. */
export const TOOL: Record<TerminalEnv, string> = { linux: 'tree', macos: 'tree', windows: '7zip.7zip' };
export const withUpdates: LessonSetup = {
  apply: (s, env = 'linux') => {
    const base = { ...s, hostname: 'accueil-02' };
    if (env === 'linux') return { ...base, root: withRelease(s.root) };
    const installed: Record<string, { version: string }> = env === 'macos'
      ? { curl: { version: '8.11.0' }, git: { version: '2.47.0' }, wget: { version: '1.25.0' } }
      : { 'Git.Git': { version: '2.47.0' }, 'Mozilla.Firefox': { version: '132.0.2' } };
    return { ...base, packages: { installed } };
  },
  note: 'Vous êtes sur le poste de l\'accueil. Personne ne l\'a mis à jour depuis un moment.',
};

// ── comptes ─────────────────────────────────────────────────────────────────

export const someoneLeft: LessonSetup = {
  apply: (s, env = 'linux') => {
    const people = active({ ...person(s, env, LEFT), hostname: 'compta-01' }, LEFT);
    // Marc's work: what a deletion done too fast would lose.
    const home = people.root.children.home;
    const his = home?.type === 'directory' ? home.children[LEFT] : undefined;
    const folder: DirectoryNode = his?.type === 'directory' ? his : { type: 'directory', children: {}, permissions: 'drwxr-x---', owner: LEFT, group: LEFT };
    const budget = 'poste;montant\nvoirie;184000\necoles;231500';
    return { ...people, root: withNode(people.root, ['home', LEFT], { ...folder, children: { ...folder.children, 'budget-2027.csv': { type: 'file', content: budget, permissions: '-rw-r-----', owner: LEFT, group: LEFT, size: budget.length } } }) };
  },
  note: `Vous êtes sur le poste de la comptabilité. Un compte y existe déjà : ${LEFT}.`,
};

// ── groupes ─────────────────────────────────────────────────────────────────

/** The folder to share, in the stored tree (a Mac's `/Users` is kept under `home`). */
export const SHARED: Record<TerminalEnv, string[]> = { linux: ['srv', 'compta'], macos: ['home', 'Shared', 'compta'], windows: ['Compta'] };
const rootFolder = (children: DirectoryNode['children'], env: TerminalEnv, permissions = 'drwxr-xr-x'): DirectoryNode =>
  ({ type: 'directory', children, permissions, owner: env === 'windows' ? 'Administrators' : 'root', group: 'root' });

export const folderToShare: LessonSetup = {
  apply: (s, env = 'linux') => {
    const people = active(group(person(s, env, NEW), env, OTHER_GROUP, [NEW]), NEW);
    let root = people.root;
    if (env === 'linux') root = withNode(root, ['srv'], rootFolder({}, env));
    if (env === 'macos') root = withNode(root, ['home', 'Shared'], rootFolder({}, env, 'drwxrwxrwt'));
    return { ...people, hostname: 'compta-01', root: withNode(root, SHARED[env], rootFolder({}, env)) };
  },
  note: `Le compte ${NEW} existe déjà. Le dossier à partager est /srv/compta.`,
  noteByEnv: {
    macos: `Le compte ${NEW} existe déjà. Le dossier à partager est /Users/Shared/compta.`,
    windows: `Le compte ${NEW} existe déjà. Le dossier à partager est C:\\Compta.`,
  },
};

// ── editeur-nano, editeur-vim ───────────────────────────────────────────────

export const KIOSK_FILE = 'borne.conf';
export const KIOSK = '# Borne d\'accueil de la mairie\ntitre = Bienvenue à la mairie\nouverture = 09:00\nfermeture = 17:00\nmode = essai';
export const kioskFile: LessonSetup = {
  apply: (s, env = 'linux') => ({ ...withOwnFiles(s, env, { [KIOSK_FILE]: KIOSK }), hostname: 'accueil-02' }),
  note: `Les réglages de la borne d'accueil sont dans ${KIOSK_FILE}.`,
};

export const NOTICE_FILE = 'annonce.txt';
export const NOTICE = 'BROUILLON\nRéunion du lundi 14 décembre 2025\nSalle 2, à 9 h\nOrdre du jour : budget 2025';
export const noticeFile: LessonSetup = {
  apply: (s, env = 'linux') => ({
    ...withOwnFiles(s, env, { [NOTICE_FILE]: NOTICE }),
    hostname: 'accueil-02',
    ...(env === 'windows' ? { packages: { installed: { 'Git.Git': { version: '2.47.1' }, 'vim.vim': { version: '9.1.0821' } } } } : {}),
  }),
  note: `Une annonce à corriger vous attend : ${NOTICE_FILE}.`,
  noteByEnv: { windows: `Une annonce à corriger vous attend : ${NOTICE_FILE}. Vim est déjà installé.` },
};

// ── mission-systeme ─────────────────────────────────────────────────────────

export const SHARE_FILE = 'partage.conf';
export const SHARE = `# Partage du service comptabilité\ndossier = ${GROUP}\nresponsable = ${LEFT}\nsauvegarde = oui`;
export const newcomer: LessonSetup = {
  apply: (s, env = 'linux') => {
    const people = [LEFT, STAYS].reduce<TerminalState>((state, name) => person(state, env, name), { ...s, packages: env === 'linux' ? withPackages([]) : undefined });
    return { ...withOwnFiles(active(group(people, env, GROUP, [LEFT, STAYS]), LEFT, STAYS), env, { [SHARE_FILE]: SHARE }), hostname: 'compta-01' };
  },
  note: `Vous êtes sur le poste de la comptabilité. Le groupe ${GROUP} existe déjà, et les réglages du partage sont dans ${SHARE_FILE}.`,
};
