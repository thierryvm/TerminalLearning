/**
 * Where the final missions of the first modules start from. Every name in here
 * is its own: none of them is in a lesson of the module, so nothing can be copied.
 */
import type { FSNode, GitCommit, TerminalEnv, TerminalState } from './commands/types';
import { activityOf } from './commands/activity';
import { syncGit } from './commands/git';
import { nodeAt, withNode } from './commands/gitTree';
import { processesOf } from './commands/processes';
import { commitOn, DAY, file, gitRepoPushed, gitRepoWithCommit, powershellProfile, T0, withOwnFiles, type LessonSetup } from './lessonSetup';

const HOME = ['home', 'user'];
/** An empty folder of the learner's. */
const emptyFolder = (state: TerminalState, env: TerminalEnv, path: string): TerminalState => withOwnFiles(state, env, {}, path);
const change = (state: TerminalState, path: string, by: Partial<FSNode>): TerminalState => {
  const node = nodeAt(state.root, [...HOME, ...path.split('/')]);
  return node ? { ...state, root: withNode(state.root, [...HOME, ...path.split('/')], { ...node, ...by } as FSNode) } : state;
};

// ── Navigation ──
/** Three years of archives: only one holds the folder `clients`, and its note is hidden. */
export const archives: LessonSetup = {
  apply: (s, env = 'linux') => {
    let state = s;
    for (const folder of ['', '/2023', '/2023/factures', '/2023/photos', '/2024', '/2024/clients', '/2024/factures', '/2025', '/2025/devis']) state = emptyFolder(state, env, `archives${folder}`);
    return withOwnFiles(state, env, { '.a-lire.txt': 'Le dossier Durand est chez le notaire.' }, 'archives/2024/clients');
  },
  note: 'Un dossier `archives` attend dans votre dossier personnel. Personne ne sait plus ce qu\'il contient.',
};

// ── Permissions ──
export const SHARED = 'partage';
/** A shared folder where everything is open to everyone, and one file belongs to root. */
export const openShare: LessonSetup = {
  apply: (s, env = 'linux') => {
    let state = withOwnFiles(s, env, { 'acces.txt': 'wifi du bureau : a-changer', 'relance.sh': '#!/bin/bash\necho "Relances envoyées"', 'comptes.txt': 'Comptes du trimestre' }, SHARED);
    state = emptyFolder(state, env, `${SHARED}/factures`);
    if (env === 'windows') {
      return change(change({ ...state, cwd: [...HOME, SHARED], executionPolicy: 'Restricted' }, `${SHARED}/acces.txt`, { acl: ['Everyone:(F)'] }), `${SHARED}/factures`, { acl: ['Everyone:(OI)(CI)(F)'] });
    }
    state = change(state, `${SHARED}/acces.txt`, { permissions: '-rw-rw-rw-' });
    state = change(state, `${SHARED}/comptes.txt`, { owner: 'root', group: env === 'macos' ? 'wheel' : 'root' });
    state = change(state, `${SHARED}/factures`, { permissions: 'drwxrwxrwx' });
    return { ...state, cwd: [...HOME, SHARED] };
  },
  note: 'Vous êtes dans ~/partage, que toute l\'équipe peut ouvrir.',
};

/** droits-dossiers: a folder that a `chmod -R 644` closed; on Windows, one that only its owner may open. */
export const CLUB = 'club';
export const PLANNING = 'Samedi 10 h : photo de rue, place du Marché';
export const closedClub: LessonSetup = {
  apply: (s, env = 'linux') => {
    const state = withOwnFiles(s, env, { 'planning.txt': `${PLANNING}\nMercredi 19 h : tri des photos, chez Lina` }, CLUB);
    return change(state, CLUB, env === 'windows'
      ? { noInherit: true, acl: ['NT AUTHORITY\\SYSTEM:(OI)(CI)(F)', 'BUILTIN\\Administrators:(OI)(CI)(F)', 'TERMINAL-LAB\\user:(OI)(CI)(F)'] }
      : { permissions: 'drw-r--r--' });
  },
  note: 'Un dossier `club` contient le planning de votre club photo. Le fichier `planning.txt` est à vous.',
};

// ── Processus ──
export const GREEDY = { pid: 4410, name: 'convertir', owner: 'user', load: { cpu: 97.2, mem: 3.1 } } as const;
export const HEAVY = { pid: 4502, name: 'catalogue', owner: 'user', load: { cpu: 0.2, mem: 58.6 } } as const;
export const TWINS = 'synchro';
/** A slow machine: one program takes the processor, another the memory, a third runs three times. */
export const slowMachine: LessonSetup = {
  apply: (s) => ({
    ...s,
    // `free` and `top` agree with the list: `catalogue` holds more than half of the memory.
    activity: { ...activityOf(s), memory: { total: 7900, free: 290, cache: 500, held: { pid: HEAVY.pid, mib: Math.round(79 * HEAVY.load.mem) } }, load: [1.24, 1.18, 0.97] },
    processes: [...processesOf(s), HEAVY, GREEDY, ...[4611, 4623, 4637].map((pid) => ({ pid, name: TWINS, owner: 'user' as const, load: { cpu: 0.3, mem: 0.8 } }))],
  }),
  note: 'Cette machine rame. Le serveur `node` du site, lui, doit rester allumé.',
};

// ── Redirection ──
export const TILL = 'caisse';
export const MONDAY = ['08:02 OK ouverture', '09:14 ERREUR lecteur de carte', '11:40 OK vente 18', '12:05 ERREUR imprimante', '18:30 OK fermeture'];
export const TUESDAY = ['08:01 OK ouverture', '10:22 ERREUR lecteur de carte', '15:47 ERREUR lecteur de carte', '18:31 OK fermeture'];
export const tillLogs: LessonSetup = {
  apply: (s, env = 'linux') => ({ ...withOwnFiles(s, env, { 'lundi.log': MONDAY.join('\n'), 'mardi.log': TUESDAY.join('\n') }, TILL), cwd: [...HOME, TILL] }),
  note: 'Vous êtes dans ~/caisse, avec les journaux de la caisse : lundi.log et mardi.log.',
};

// ── Variables & Scripts ──
export const DESK = 'bilan';
/** An empty folder, and on Windows the profile that exists already and scripts still blocked. */
export const scriptDesk: LessonSetup = {
  apply: (s, env = 'linux') => {
    const state = env === 'windows' ? { ...powershellProfile.apply(s, env), executionPolicy: 'Restricted' } : s;
    return { ...emptyFolder(state, env, DESK), cwd: [...HOME, DESK] };
  },
  note: 'Vous êtes dans ~/bilan, un dossier vide.',
};

// ── Réseau ──
export const SITE = 'site-club';
export const clubSite: LessonSetup = {
  apply: (s, env = 'linux') => ({ ...withOwnFiles(s, env, { 'index.html': '<h1>Club de lecture</h1>', 'agenda.html': '<h1>Agenda</h1>' }, SITE) }),
  note: 'Le dossier ~/site-club contient les pages du club, prêtes à partir.',
};

// ── Git ──
/** One commit, a line of README.md damaged, a page to record and a log that has no place in Git. */
export const messyRepo: LessonSetup = {
  apply: (s, env = 'linux') => {
    const state = gitRepoWithCommit.apply(s, env);
    const files = { 'README.md': 'azerty', 'equipe.html': '<h1>Équipe</h1>', 'essai.log': 'essai 1 : rien\nessai 2 : rien' };
    const root = Object.entries(files).reduce((tree, [name, text]) => withNode(tree, [...HOME, 'projets', name], file(text, '-rw-r--r--')), state.root);
    return { ...state, root, cwd: [...HOME, 'projets'] };
  },
  note: 'Vous êtes dans ~/projets, un dépôt Git (branche main, 1 commit). Quelqu\'un y a travaillé un peu vite.',
};

// ── GitHub ──
export const YOURS = 'd4a7c2e91b6f38a05c7e2d914b8f60a3c5e7192d';
export const THEIRS = '7f3b9e02c6d1a84f5e0b3c7d92a6184ef05b7c3a';
export const THEIR_TITLE = '<title>Club de lecture de Namur</title>';
const YOUR_TITLE = '<title>Club de lecture</title>';
/** Your commit is not pushed; a colleague pushed theirs. Both changed the title of index.html. */
export const bothChanged: LessonSetup = {
  apply: (s, env = 'linux') => {
    const base = gitRepoPushed.apply(s, env);
    const first = Object.values(base.git!.objects!)[0];
    const page = (title: string) => (first.tree?.['index.html'] ?? '').replace(/<title>.*<\/title>/, title);
    const state = commitOn(base, 'main', { hash: YOURS, message: 'feat: donne son nom à la page', time: T0 + 2 * DAY, files: { 'index.html': page(YOUR_TITLE) } });
    const theirs: GitCommit = {
      ...first, hash: THEIRS, message: 'feat: ajoute la ville au titre', author: 'alice', date: '2026-01-16', parents: [first.hash], time: T0 + DAY + 3 * 3600,
      tree: { ...first.tree, 'index.html': page(THEIR_TITLE) },
    };
    return { ...state, git: syncGit({ ...state.git!, objects: { ...state.git!.objects, [THEIRS]: theirs }, remoteServer: { 'origin/main': THEIRS } }) };
  },
  note: 'Vous êtes dans ~/projets, relié à GitHub. Vous avez un commit pas encore envoyé, et Alice a publié le sien entre-temps.',
};
