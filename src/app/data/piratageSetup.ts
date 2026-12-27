/**
 * Starting state of the mission « Mon PC est piraté » : the learner's own
 * computer, the day a fake technician had them install `teleaide`, a made-up
 * remote control tool. Its addresses belong to ranges reserved for documentation.
 */
import type { NetworkCard, OpenSocket } from './commands/activity';
import { nodeAt, withNode } from './commands/gitTree';
import type { SimProcess } from './commands/processes';
import type { DirectoryNode, TerminalEnv, TerminalState } from './commands/types';
import { withOwnFiles, type LessonSetup } from './lessonSetup';
import { at, listen, machine } from './reseauSetup';

export const INTRUDER = { name: 'teleaide', pid: 3120, port: 5900, server: '198.51.100.23' } as const;
/** The programs the learner uses every day. */
export const KNOWN = ['firefox', 'photosync'] as const;
const MINE = '192.168.1.20';

const wifi: NetworkCard = { kind: 'wifi', mac: '02:fc:10:20:30:40', address: MINE, prefix: 24, gateway: '192.168.1.1' };
const talk = (program: string, pid: number, localPort: number, address: string): OpenSocket =>
  ({ protocol: 'tcp', localAddress: MINE, localPort, peer: { address, port: 443 }, pid, program, owner: 'user', closes: true });
/** What each system itself keeps open. */
const systemPort = (env: TerminalEnv): OpenSocket =>
  (env === 'windows' ? listen(135, 'svchost', 1044, 'SYSTEM') : listen(631, 'cupsd', 702, 'root', '127.0.0.1'));
const sockets = (env: TerminalEnv): OpenSocket[] => [
  systemPort(env),
  { ...listen(INTRUDER.port, INTRUDER.name, INTRUDER.pid, 'user'), closes: true },
  talk('firefox', 2210, 50114, '203.0.113.80'),
  talk('photosync', 2304, 50120, '203.0.113.40'),
  talk(INTRUDER.name, INTRUDER.pid, 50131, INTRUDER.server),
];
const processes = (env: TerminalEnv): SimProcess[] => {
  const { pid, program, owner } = systemPort(env);
  return [
    { pid: 1, name: 'init', owner: 'root' }, { pid, name: program, owner: 'root', account: owner }, { pid: 1234, name: 'bash', owner: 'user', shell: true },
    { pid: 2210, name: 'firefox', owner: 'user' }, { pid: 2304, name: 'photosync', owner: 'user' }, { pid: INTRUDER.pid, name: INTRUDER.name, owner: 'user' },
  ];
};

/** Where the programs that start with the session are listed, from the home folder. */
export const STARTUP: Record<TerminalEnv, string> = {
  linux: '.config/autostart',
  macos: 'Library/LaunchAgents',
  windows: 'AppData/Roaming/Microsoft/Windows/Start Menu/Programs/Startup',
};
const startupName = (env: TerminalEnv, program: string): string =>
  ({ linux: `${program}.desktop`, macos: `com.${program}.agent.plist`, windows: `${program}.cmd` })[env];
export const intruderFile = (env: TerminalEnv): string => startupName(env, INTRUDER.name);
export const photosyncFile = (env: TerminalEnv): string => startupName(env, 'photosync');
const startupText = (env: TerminalEnv, program: string): string => ({
  linux: `[Desktop Entry]\nType=Application\nName=${program}\nExec=/home/user/.local/bin/${program}`,
  macos: `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0">\n<dict>\n  <key>Label</key><string>com.${program}.agent</string>\n  <key>ProgramArguments</key><array><string>/Users/user/Applications/${program}</string></array>\n  <key>RunAtLoad</key><true/>\n</dict>\n</plist>`,
  windows: `@echo off\nstart "" "%LOCALAPPDATA%\\Programs\\${program}\\${program}.exe"`,
})[env];
export const INTRUDER_TEXT = (env: TerminalEnv): string => startupText(env, INTRUDER.name);
export const PHOTOSYNC_TEXT = (env: TerminalEnv): string => startupText(env, 'photosync');

/** What the learner must not lose. */
export const PHOTOS = { 'mariage.jpg': '[photo : le mariage de Zoé]', 'vacances.jpg': '[photo : la mer du Nord en août]' };
export const PAPERS = { 'impots-2025.txt': 'Déclaration 2025, à garder sept ans.', 'lettre-mamie.txt': 'Ma chère petite, il neige enfin ici.' };
/** Where the blank USB key is, from the root of the tree. */
export const KEY: Record<TerminalEnv, string[]> = { linux: ['media', 'user', 'CLE-USB'], macos: ['Volumes', 'CLE-USB'], windows: ['E:'] };

const folder = (owner = 'user'): DirectoryNode => ({ type: 'directory', permissions: 'drwxr-xr-x', owner, group: owner, children: {} });
/** Every folder on the way to `path`, made when it is missing. */
const withFolders = (root: DirectoryNode, path: string[], owner?: string): DirectoryNode =>
  path.reduce((tree, _, i) => (nodeAt(tree, path.slice(0, i + 1)) ? tree : withNode(tree, path.slice(0, i + 1), folder(i === path.length - 1 ? 'user' : owner))), root);

function invadedPc(state: TerminalState, env: TerminalEnv = 'linux'): TerminalState {
  const root = withFolders(withFolders(state.root, ['home', 'user', ...STARTUP[env].split('/')]), KEY[env], 'root');
  let s = withOwnFiles({ ...state, root }, env, PHOTOS, 'photos');
  s = withOwnFiles(s, env, PAPERS, 'Documents');
  s = withOwnFiles(s, env, { [`${INTRUDER.name}-installation.${env === 'windows' ? 'exe' : env === 'macos' ? 'dmg' : 'run'}`]: `[installateur de ${INTRUDER.name}]` }, 'Downloads');
  s = withOwnFiles(s, env, { [photosyncFile(env)]: PHOTOSYNC_TEXT(env), [intruderFile(env)]: INTRUDER_TEXT(env) }, STARTUP[env]);
  // No scheduled task: the example ones of the simulator would look like a second intruder.
  return { ...s, crontabRemoved: true, processes: processes(env), activity: machine({ boot: at(18, 8, 30), now: at(18, 14, 20), cards: [wifi], sockets: sockets(env) }) };
}

const note = (key: string): string =>
  `Votre PC, un après-midi. La souris bouge toute seule. Vos logiciels de tous les jours : firefox et photosync, qui copie vos photos en ligne. Une clé USB vierge est branchée : ${key}`;
export const invaded: LessonSetup = {
  apply: invadedPc,
  note: note('/media/user/CLE-USB'),
  noteByEnv: { macos: note('/Volumes/CLE-USB'), windows: note('E:\\') },
};
