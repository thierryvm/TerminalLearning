/**
 * Atelier Verdier, one case played from both sides: the evening of an authorised
 * test (securite-offensive/mission-atelier-soir), then the morning after
 * (journaux/mission-atelier-matin). Same shared folder, same scripts: the fingerprint
 * the tester writes down is the one that proves the next day which copy is good.
 * Everything is made up; the outside address is reserved for documentation.
 */
import type { DirectoryNode, FSNode, TerminalEnv, TerminalState } from './commands/types';
import { nodeAt, withNode } from './commands/gitTree';
import { file, systemDir, withOwnFiles, type LessonSetup } from './lessonSetup';
import { fingerprint } from './offensiveSetup';
import { withNightTasks } from './atelierTasks';
import { at, machine } from './reseauSetup';

export type ScriptName = 'photos' | 'factures' | 'menage';
export const SCRIPTS: readonly ScriptName[] = ['factures', 'menage', 'photos'];
/** The account nobody closed, and the night it was used. */
export const VISITOR = { account: 'stagiaire', address: '198.51.100.61', read: '22:47', wrote: '03:12' } as const;

/** Where the shared folder is, from the root of the tree, and how a learner types it. */
export const SHARE: Record<TerminalEnv, string[]> = { linux: ['srv', 'partage'], macos: ['Volumes', 'partage'], windows: ['Partage'] };
export const SHARE_PATH: Record<TerminalEnv, string> = { linux: '/srv/partage', macos: '/Volumes/partage', windows: 'C:\\Partage' };
export const scriptFile = (env: TerminalEnv, name: ScriptName): string => `${name}.${env === 'windows' ? 'ps1' : 'sh'}`;
/** A path of the shared folder, written the way of the system. */
const inShare = (env: TerminalEnv, path: string): string =>
  env === 'windows' ? `${SHARE_PATH.windows}\\${path.replace(/\//g, '\\')}` : `${SHARE_PATH[env]}/${path}`;

const SHRINK: Record<TerminalEnv, string> = { linux: 'mogrify -resize 1200', macos: 'sips -Z 1200', windows: 'magick mogrify -resize 1200' };
function body(env: TerminalEnv, name: ScriptName): string {
  const win = env === 'windows';
  if (name === 'photos') return `${SHRINK[env]} ${inShare(env, 'photos/*.jpg')}`;
  if (name === 'factures') return `${win ? 'Move-Item' : 'mv'} ${inShare(env, 'a-ranger/*.pdf')} ${inShare(env, 'factures/')}`;
  return `# STOP 2026-06-30\n${win ? 'Remove-Item' : 'rm -f'} ${inShare(env, 'a-ranger/*.tmp')}`;
}
export const scriptText = (env: TerminalEnv, name: ScriptName): string => `${env === 'windows' ? '' : '#!/bin/bash\n'}${body(env, name)}`;
/** What the visitor added: the pay slips would have gone out with the photos of the site. */
export const alteredText = (env: TerminalEnv): string =>
  `${scriptText(env, 'photos')}\n${env === 'windows' ? 'Copy-Item' : 'cp'} ${inShare(env, 'salaires/*')} ${inShare(env, 'photos/')}`;
export const goodPrint = (env: TerminalEnv): string => fingerprint(scriptText(env, 'photos'));

/** The files use few words, the same in every language: READ, WRITE, RUN, COPY, as in a log. */
const planning = (env: TerminalEnv): string => [
  `# Serveur : ${env === 'windows' ? 'SYSTEM' : 'root'}`,
  '23:00  COPY  scripts -> sauvegardes/23h',
  `23:30  RUN   scripts/${scriptFile(env, 'photos')}`,
  `05:00  RUN   scripts/${scriptFile(env, 'factures')}`,
  '06:00  COPY  scripts -> sauvegardes/06h',
].join('\n');

/** Every file of the shared folder: its text and its mode. */
export function shareFiles(env: TerminalEnv, altered: boolean): Record<string, { text: string; mode: string }> {
  const plain = '-rw-r--r--';
  const now = altered ? alteredText(env) : scriptText(env, 'photos');
  const files: Record<string, { text: string; mode: string }> = {
    'planning.txt': { text: planning(env), mode: plain },
    'photos/bol-bleu.jpg': { text: '[photo : un bol bleu]', mode: plain },
    'photos/grand-vase.jpg': { text: '[photo : un grand vase]', mode: plain },
    'salaires/decembre.txt': { text: '[7 fiches de paie]', mode: '-rw-------' },
  };
  for (const name of SCRIPTS) {
    const own = scriptFile(env, name);
    const text = scriptText(env, name);
    files[`scripts/${own}`] = { text: name === 'photos' ? now : text, mode: name === 'factures' ? '-rwxr-xr-x' : '-rwxrwxrwx' };
    files[`sauvegardes/23h/${own}`] = { text, mode: plain };
    files[`sauvegardes/06h/${own}`] = { text: name === 'photos' ? now : text, mode: plain };
  }
  return files;
}

function withShare(start: DirectoryNode, env: TerminalEnv, altered: boolean): DirectoryNode {
  const [owner, group] = env === 'windows' ? ['Administrators', 'Administrators'] : ['root', env === 'macos' ? 'wheel' : 'root'];
  const own = (node: FSNode): FSNode => ({ ...node, owner, group });
  let root = start;
  for (const dir of ['scripts', 'photos', 'sauvegardes/23h', 'sauvegardes/06h']) root = systemDir(root, [...SHARE[env], ...dir.split('/')], owner, group);
  const closed: Partial<FSNode> = env === 'windows' ? { noInherit: true, acl: ['NT AUTHORITY\\SYSTEM:(OI)(CI)(F)', 'BUILTIN\\Administrators:(OI)(CI)(F)'] } : {};
  root = withNode(root, [...SHARE[env], 'salaires'], own({ type: 'directory', permissions: 'drwx------', owner, group, children: {}, ...closed } as FSNode));
  for (const [path, { text, mode }] of Object.entries(shareFiles(env, altered))) root = withNode(root, [...SHARE[env], ...path.split('/')], own(file(text, mode)));
  return withNightTasks(root, env, [
    { name: 'photos', hour: 23, minute: 30, script: inShare(env, `scripts/${scriptFile(env, 'photos')}`) },
    { name: 'factures', hour: 5, minute: 0, script: inShare(env, `scripts/${scriptFile(env, 'factures')}`) },
  ], owner, group);
}

/** The shared folder as the tester found it, to compare with. */
export const shareOf = (env: TerminalEnv): FSNode | null =>
  nodeAt(withShare({ type: 'directory', permissions: 'drwxr-xr-x', owner: 'root', group: 'root', children: {} }, env, false), SHARE[env]);
const onServer = (state: TerminalState, env: TerminalEnv, altered: boolean): TerminalState =>
  ({ ...state, root: withShare(state.root, env, altered), hostname: 'atelier', crontabRemoved: true });

// ── The evening: the authorised tester ─────────────────────────────────────

export const NOTEBOOK = 'carnet.md';
const MANDATE = [
  '# Mandat : Atelier Verdier, 2026-12-15, 22:00 - 23:00',
  'READ   partage            OUI / YES',
  'READ   partage/salaires   NON / NO',
  'WRITE  partage            NON / NO',
].join('\n');
const FIRST_LINES = '# Carnet : Atelier Verdier, 2026-12-15\n# Compte : testeur, 192.168.1.50';

const eveningNote = (env: TerminalEnv): string =>
  `Atelier Verdier, le 15 décembre, 22:00. Vous êtes sur leur serveur, avec un simple compte. Votre dossier contient le mandat et votre carnet. Le dossier partagé : ${SHARE_PATH[env]}`;
export const testEvening: LessonSetup = {
  apply: (s, env = 'linux') => ({
    ...withOwnFiles(onServer(s, env, false), env, { 'mandat.md': MANDATE, [NOTEBOOK]: FIRST_LINES }),
    activity: machine({ now: at(15, 22, 4) }),
    standardAccount: true,
  }),
  note: eveningNote('linux'),
  noteByEnv: { macos: eveningNote('macos'), windows: eveningNote('windows') },
};

// ── The morning after: the defender ────────────────────────────────────────

export const LOG = 'acces.log';
const testerNotebook = (env: TerminalEnv): string => [
  FIRST_LINES,
  '22:12  READ     planning.txt',
  `22:20  READ     scripts : ${SCRIPTS.map((name) => scriptFile(env, name)).join(', ')}`,
  `22:40  SHA-256  scripts/${scriptFile(env, 'photos')}`,
  goodPrint(env),
  '22:55  message : Mme Verdier',
  '23:00  STOP',
].join('\n');

const line = (day: number, time: string, from: string, account: string, act: string, path: string): string => `2026-12-${day} ${time} ${from} ${account} ${act} ${path}`;
/** The night, one access per line: day, time, address, account, action, file. */
export function nightLog(env: TerminalEnv): string {
  const tester = (time: string, path: string) => line(15, time, '192.168.1.50', 'testeur', 'READ', path);
  const server = (day: number, time: string, act: string, path: string) => line(day, time, '127.0.0.1', 'serveur', act, path);
  const visitor = (day: number, time: string, act: string) => line(day, time, VISITOR.address, VISITOR.account, act, `scripts/${scriptFile(env, 'photos')}`);
  const copies = (day: number, hour: string, folder: string) => SCRIPTS.map((name, i) => server(day, `${hour}:00:0${i + 1}`, 'WRITE', `sauvegardes/${folder}/${scriptFile(env, name)}`));
  return [
    tester('22:12:08', 'planning.txt'),
    ...SCRIPTS.map((name, i) => tester(`22:20:${15 + i * 9}`, `scripts/${scriptFile(env, name)}`)),
    tester('22:40:33', `scripts/${scriptFile(env, 'photos')}`),
    visitor(15, `${VISITOR.read}:12`, 'READ'),
    ...copies(15, '23', '23h'),
    server(15, '23:30:00', 'RUN', `scripts/${scriptFile(env, 'photos')}`),
    visitor(16, `${VISITOR.wrote}:44`, 'WRITE'),
    server(16, '05:00:00', 'RUN', `scripts/${scriptFile(env, 'factures')}`),
    ...copies(16, '06', '06h'),
  ].join('\n');
}

const morningNote = (env: TerminalEnv): string =>
  `Atelier Verdier, le 16 décembre, 08:15. Votre dossier contient le journal de la nuit, ${LOG}, et le carnet du testeur. Le dossier partagé : ${SHARE_PATH[env]}`;
export const morningAfter: LessonSetup = {
  apply: (s, env = 'linux') => ({
    ...withOwnFiles(onServer(s, env, true), env, { [LOG]: nightLog(env), [NOTEBOOK]: testerNotebook(env) }),
    activity: machine({ now: at(16, 8, 15) }),
  }),
  note: morningNote('linux'),
  noteByEnv: { macos: morningNote('macos'), windows: morningNote('windows') },
};
