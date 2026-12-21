/**
 * Starting states of the last three « Sécurité offensive » lessons: the
 * published site of web-ligne-de-commande, the SSH service (or the Windows
 * firewall) of durcir-une-machine, and the raw notes of rapport-pentest.
 * Every machine, name and password is made up.
 */
import type { FSNode, TerminalEnv } from './commands/types';
import { withNode } from './commands/gitTree';
import { SITE_DIR, SITE_OWNER } from './commands/localSite';
import { file, systemDir, type LessonSetup } from './lessonSetup';

/** The dump of the client's database, forgotten in the published folder. */
export const DUMP = "INSERT INTO users VALUES ('admin', 'Soleil2026');";

export const publishedSite: LessonSetup = {
  apply: (s, env = 'linux') => {
    const dir = SITE_DIR[env];
    const owner = SITE_OWNER[env];
    const own = (node: FSNode): FSNode => ({ ...node, owner, group: owner });
    const folder = (): FSNode => own({ type: 'directory', permissions: 'drwxr-xr-x', owner, group: owner, children: {} });
    let root = env === 'windows' ? s.root : systemDir(s.root, dir.slice(0, -1));
    root = withNode(root, dir, folder());
    root = withNode(root, [...dir, 'index.html'], own(file('<h1>Bienvenue sur le site de la boulangerie</h1>', '-rw-r--r--')));
    root = withNode(root, [...dir, 'robots.txt'], own(file('User-agent: *\nDisallow: /backup/site.sql', '-rw-r--r--')));
    root = withNode(root, [...dir, 'backup'], folder());
    root = withNode(root, [...dir, 'backup', 'site.sql'], own(file(DUMP, '-rw-r--r--')));
    return { ...s, root };
  },
  note: 'Le site du client répond à l\'adresse http://boulangerie.example. Son dossier sur le serveur : /var/www/site.',
  noteByEnv: { windows: 'Le site du client répond à l\'adresse http://boulangerie.example. Son dossier sur le serveur : site.' },
};

// Ubuntu 24.04's sshd_config without its comments, plus the two lines the client added.
const SSHD_CONFIG: Record<'linux' | 'macos', string> = {
  linux: 'Include /etc/ssh/sshd_config.d/*.conf\nPermitRootLogin yes\nPasswordAuthentication yes\nKbdInteractiveAuthentication no\nUsePAM yes\nX11Forwarding yes',
  macos: 'Include /etc/ssh/sshd_config.d/*\nPermitRootLogin yes\nPasswordAuthentication yes\nKbdInteractiveAuthentication no\nUsePAM yes',
};

/** Linux and macOS: SSH lets root in, with a password. Windows: the firewall of public networks is off. */
export const openMachine: LessonSetup = {
  apply: (s, env = 'linux') => {
    if (env === 'windows') return { ...s, firewall: { Public: { enabled: false, logBlocked: false } } };
    const group = env === 'linux' ? 'root' : 'wheel';
    let root = systemDir(s.root, ['etc', 'ssh', 'sshd_config.d'], 'root', group);
    root = withNode(root, ['etc', 'ssh', 'sshd_config'], { ...file(SSHD_CONFIG[env], '-rw-r--r--'), owner: 'root', group });
    return { ...s, root };
  },
  note: 'Vous administrez ce serveur, et votre clé SSH y est déjà installée.',
  noteByEnv: { windows: 'Vous administrez ce poste. PowerShell est ouvert en administrateur.' },
};

/** The findings of the module's tests, one per line, and a password that must not leave the notes. */
export const testNotes = (env: TerminalEnv): string =>
  (env === 'windows'
    ? [
        'Scope: boulangerie.example',
        'CRITICAL backup.ps1 Users:(M) -> (RX)',
        'HIGH /backup/site.sql HTTP 200 -> 404',
        'MEDIUM firewall Public False -> True',
        'admin:Soleil2026',
      ]
    : [
        'Scope: boulangerie.example',
        'CRITICAL backup.sh rwxrwxrwx -> rwxr-xr-x',
        'HIGH /backup/site.sql HTTP 200 -> 404',
        'MEDIUM sshd PermitRootLogin yes -> no',
        'admin:Soleil2026',
      ]
  ).join('\n');

export const rawNotes: LessonSetup = {
  apply: (s, env = 'linux') => ({
    ...s,
    root: withNode(s.root, ['home', 'user', 'notes.txt'], { ...file(testNotes(env), '-rw-------'), group: env === 'macos' ? 'staff' : 'user' }),
  }),
  note: 'Vos notes de test sont dans le fichier notes.txt.',
};
