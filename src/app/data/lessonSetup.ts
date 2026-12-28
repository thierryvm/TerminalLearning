/**
 * Lesson setups — the terminal state a lesson starts from.
 *
 * Every lesson mounts a fresh terminal (`createInitialState`). That is right for
 * most lessons, but wrong for the ones that teach a command which only makes
 * sense in a prepared context: `git status` needs a repository, `git merge
 * feature/x` needs a branch called `feature/x`, `ls -la ~/.ssh` needs a `.ssh`
 * directory. Without a setup the learner typed exactly what the lesson asked,
 * got `fatal: not a git repository` in red, and was still told "Exercice
 * complété" — the validator only reads the command string (check-up W4b,
 * 23 September 2026: 33 of the 46 desyncs were Git lessons).
 *
 * A setup is a pure function of the initial state, plus a one-line note shown
 * in the terminal welcome message so the learner knows what is already there.
 */
import { OS_RELEASE } from './commands/baseSystem';
import type { DirectoryNode, FSNode, GitCommit, GitState, TerminalEnv, TerminalState } from './commands/types';
import { dotGit, handleGit, syncGit } from './commands/git';
import { LIBRARY_URL } from './commands/gitProjects';
import { processesOf } from './commands/processes';
import { SITE_DIR, SITE_OWNER } from './commands/localSite';
import { fileMode, nodeAt, readTree, type Tree, withNode } from './commands/gitTree';

export interface LessonSetup {
  /** Pure: returns a new state, never mutates the one it receives. */
  apply: (state: TerminalState, env?: TerminalEnv) => TerminalState;
  /** Shown in the welcome message, e.g. "Dépôt Git prêt dans ~/projets". Empty = no line. */
  note: string;
  /** Per-environment override of `note`, like `instructionByEnv` on an exercise. */
  noteByEnv?: Partial<Record<'linux' | 'macos' | 'windows', string>>;
}

/// Fixed hashes and dates keep the prepared history deterministic (tests, and
// the same screen for every learner). The lessons quote these hashes
// (`git show a3f8c12`, `Updating a3f8c12..b7e2d45`).
const INITIAL_HASH = 'a3f8c129e4b7d60c1f25a8e3b9d47f0c6a1e582d';
export const BRANCH_HASH = 'b7e2d451c8f3a90e6d2b47c5f18a3e9d0b6c742e';
const MAIN_HASH = 'c9f1e347a2d5b8e0f3c6a91d4e7b2c5f8a0d3e6b';
const INITIAL_MESSAGE = 'feat: premier commit du projet';

/** 15 January 2026, 10:00 in Brussels (UTC+1): the first commit of every prepared repository. */
export const T0 = 1768467600;
export const DAY = 86400;
const BRUSSELS_WINTER = 60;

const PROJECT_DIR = ['home', 'user', 'projets'];

/** Keeps `.env` (the fake secrets of ~/projets) out of every prepared repository. */
const GITIGNORE = '# Secrets : jamais dans Git\n.env';

/** The page the merge and conflict lessons talk about (`<title>Mon App</title>`). */
const INDEX_HTML = '<!DOCTYPE html>\n<html lang="fr">\n<head>\n  <title>Mon App</title>\n</head>\n<body>\n  <h1>Mon App</h1>\n</body>\n</html>';

/**
 * ~/projets as a repository: `.git/` and a `.gitignore`, and, when `committed`,
 * a first commit that holds every file (so `git status` starts clean).
 */
export function withGit(state: TerminalState, env: TerminalEnv, git: Partial<GitState>, committed: boolean): TerminalState {
  let root = withNode(state.root, [...PROJECT_DIR, '.gitignore'], file(GITIGNORE, '-rw-r--r--'));
  root = withNode(root, [...PROJECT_DIR, 'index.html'], file(INDEX_HTML, '-rw-r--r--'));
  root = withNode(root, [...PROJECT_DIR, '.git'], dotGit(env));
  const files = readTree(root, PROJECT_DIR);
  const head: Tree = {};
  if (committed) {
    for (const [path, content] of Object.entries(files)) if (path !== '.env') head[path] = content;
  }
  // Modes read now: a lesson may delete script.sh before its first git command.
  const modes = Object.fromEntries(Object.keys(files)
    .map((path) => [path, fileMode(nodeAt(root, [...PROJECT_DIR, ...path.split('/')]), env)]));
  const first: GitCommit = {
    hash: INITIAL_HASH, message: INITIAL_MESSAGE, author: 'user', date: '2026-01-15', tree: head, parents: [], time: T0, tz: BRUSSELS_WINTER,
  };
  return {
    ...state,
    root,
    cwd: PROJECT_DIR,
    git: syncGit({
      initialized: true,
      branch: 'main',
      branches: ['main'],
      stagedFiles: [],
      commits: [],
      remotes: {},
      repoPath: PROJECT_DIR,
      head,
      index: { ...head },
      modes,
      objects: committed ? { [INITIAL_HASH]: first } : {},
      refs: committed ? { main: INITIAL_HASH } : {},
      ...git,
    }),
  };
}

export function file(content: string, permissions: string): FSNode {
  return { type: 'file', content, permissions, owner: 'user', group: 'user', size: content.length };
}

/** Files the learner owns, in their home folder or in `folder` under it. */
export function withOwnFiles(state: TerminalState, env: TerminalEnv, files: Record<string, string>, folder?: string): TerminalState {
  const group = env === 'macos' ? 'staff' : 'user';
  const own = (node: FSNode): FSNode => ({ ...node, group });
  const dir = ['home', 'user', ...(folder ? folder.split('/') : [])];
  let root = folder ? withNode(state.root, dir, own({ type: 'directory', permissions: 'drwxr-xr-x', owner: 'user', group, children: {} })) : state.root;
  for (const [name, content] of Object.entries(files)) root = withNode(root, [...dir, name], own(file(content, '-rw-r--r--')));
  return { ...state, root };
}

/**
 * A commit on `branch` (created from the current branch if needed) that
 * changes `files` (content as git sees it, final newline included). When the
 * branch is checked out, its files are written to ~/projets too.
 */
export function commitOn(state: TerminalState, branch: string, c: { hash: string; message: string; time: number; files: Tree }): TerminalState {
  const g = state.git!;
  const parent = g.refs![branch] ?? g.refs![g.branch];
  const tree = { ...g.objects![parent].tree, ...c.files };
  const commit: GitCommit = {
    hash: c.hash, message: c.message, author: 'user', date: new Date(c.time * 1000).toISOString().slice(0, 10), tree, parents: [parent], time: c.time, tz: BRUSSELS_WINTER,
  };
  let root = state.root;
  if (branch === g.branch) {
    for (const [path, content] of Object.entries(c.files)) {
      root = withNode(root, [...PROJECT_DIR, ...path.split('/')], file(content.replace(/\n$/, ''), '-rw-r--r--'));
    }
  }
  const modes = { ...g.modes, ...Object.fromEntries(Object.keys(c.files).map((p) => [p, g.modes?.[p] ?? '100644'])) };
  const index = branch === g.branch ? { ...tree } : g.index;
  return {
    ...state,
    root,
    git: syncGit({ ...g, objects: { ...g.objects, [c.hash]: commit }, refs: { ...g.refs, [branch]: c.hash }, modes, index }),
  };
}

/** `feature/ma-feature` → `ma-feature`: the name a branch's work is about. */
const topic = (branch: string) => branch.slice(branch.lastIndexOf('/') + 1);

/** A fresh repository: nothing committed yet, files ready to be staged. */
export const gitRepoEmpty: LessonSetup = {
  apply: (s, env = 'linux') => withGit(s, env, {}, false),
  note: 'Dépôt Git prêt dans ~/projets (initialisé, aucun commit ; un .gitignore protège déjà .env).',
};

/** A repository with one commit on `main`. */
export const gitRepoWithCommit: LessonSetup = {
  apply: (s, env = 'linux') => withGit(s, env, {}, true),
  note: 'Dépôt Git prêt dans ~/projets (branche main, 1 commit).',
};

/** One commit, then a line of README.md changed and not staged: `git diff` has something to show. */
export const gitRepoWithChange: LessonSetup = {
  apply: (s, env = 'linux') => {
    const state = withGit(s, env, {}, true);
    const node = nodeAt(state.root, [...PROJECT_DIR, 'README.md']);
    const readme = node?.type === 'file' ? node.content : '';
    const edited = readme.replace('Bienvenue dans mon répertoire de projets.', 'Bienvenue dans mon répertoire de projets Git.');
    return { ...state, root: withNode(state.root, [...PROJECT_DIR, 'README.md'], file(edited, '-rw-r--r--')) };
  },
  note: 'Dépôt Git prêt dans ~/projets (1 commit, puis une ligne de README.md modifiée).',
};

/**
 * `main` checked out, and `branch` one commit ahead of it (a new page): the
 * merge is a fast-forward, or a merge commit with `--no-ff`.
 */
export function gitRepoWithBranch(branch: string): LessonSetup {
  const page = `${topic(branch)}.html`;
  return {
    apply: (s, env = 'linux') => commitOn(withGit(s, env, {}, true), branch, {
      hash: BRANCH_HASH,
      message: `feat(${topic(branch)}): ajoute la page ${page}`,
      time: T0 + DAY + 4.5 * 3600,
      files: { [page]: `<h2>${topic(branch)}</h2>\n` },
    }),
    note: `Dépôt Git prêt dans ~/projets (vous êtes sur main ; la branche ${branch} a un commit d'avance).`,
  };
}

/** The same branch, and `main` has moved on too: the two histories part, and `git log --graph` draws it. */
export function gitRepoSplit(branch: string): LessonSetup {
  return {
    apply: (s, env = 'linux') => {
      const state = gitRepoWithBranch(branch).apply(s, env);
      const readme = state.git!.objects![INITIAL_HASH].tree!['README.md'];
      return commitOn(state, 'main', {
        hash: MAIN_HASH,
        message: 'docs: ajoute les horaires au README',
        time: T0 + 2 * DAY + 2 * 3600,
        files: { 'README.md': `${readme}\nHoraires : du mardi au samedi.\n` },
      });
    },
    note: `Dépôt Git prêt dans ~/projets (vous êtes sur main ; main et ${branch} ont chacune un commit de leur côté).`,
  };
}

/**
 * `main` and `branch` both changed the `<title>` of index.html since they
 * split: merging `branch` stops on a real conflict.
 */
export function gitRepoWithConflict(branch: string): LessonSetup {
  const withTitle = (title: string) => `${INDEX_HTML.replace('<title>Mon App</title>', `<title>${title}</title>`)}\n`;
  return {
    apply: (s, env = 'linux') => {
      const base = withGit(s, env, {}, true);
      const onBranch = commitOn(base, branch, {
        hash: BRANCH_HASH,
        message: `feat(${topic(branch)}): nouveau titre de la page`,
        time: T0 + DAY + 4.5 * 3600,
        files: { 'index.html': withTitle(`${topic(branch)} — Mon App`) },
      });
      return commitOn(onBranch, 'main', {
        hash: MAIN_HASH,
        message: 'feat: passe le titre en v2',
        time: T0 + 2 * DAY + 2 * 3600,
        files: { 'index.html': withTitle('Mon App v2') },
      });
    },
    note: `Dépôt Git prêt dans ~/projets (vous êtes sur main ; main et ${branch} ont chacune changé le titre de index.html).`,
  };
}

const REMOTE_URL = 'https://github.com/user/mon-projet.git';
/** The commit a colleague pushed, on GitHub from the start of the exercise. */
export const COLLEAGUE_HASH = 'e5d1a8c3f7b29e04d6a3c81f5b7e2d90c4a6f13b';

/** `main` pushed with `git push -u origin main`: on GitHub, tracked, nothing new on either side. */
export const gitRepoPushed: LessonSetup = {
  apply: (s, env = 'linux') => withGit(s, env, {
    remotes: { origin: REMOTE_URL },
    remoteRefs: { 'origin/main': INITIAL_HASH },
    upstream: { main: 'origin/main' },
  }, true),
  note: 'Dépôt Git prêt dans ~/projets (main envoyée sur GitHub et suivie).',
};

/**
 * `main` pushed with `git push -u origin main`; since then a colleague pushed
 * a commit to GitHub (an Installation section in README.md) that this
 * repository has not fetched. As in real git: `git status` still says up to
 * date, `git fetch` brings the commit, `git pull` fast-forwards, and a push
 * before that is rejected with "fetch first".
 */
export const gitRepoBehindRemote: LessonSetup = {
  apply: (s, env = 'linux') => {
    const base = gitRepoPushed.apply(s, env);
    const g = base.git!;
    const first = g.objects![INITIAL_HASH];
    const readme = first.tree?.['README.md'] ?? '';
    const commit: GitCommit = {
      hash: COLLEAGUE_HASH,
      message: 'docs: ajoute la section Installation au README',
      author: 'alice',
      date: '2026-01-16',
      tree: { ...first.tree, 'README.md': `${readme}\n## Installation\n\nnpm install\n` },
      parents: [INITIAL_HASH],
      time: T0 + DAY + 3 * 3600,
      tz: BRUSSELS_WINTER,
    };
    return {
      ...base,
      git: syncGit({ ...g, objects: { ...g.objects, [COLLEAGUE_HASH]: commit }, remoteServer: { 'origin/main': COLLEAGUE_HASH } }),
    };
  },
  note: 'Dépôt Git prêt dans ~/projets (main envoyée sur GitHub et suivie ; depuis, une collègue a poussé un commit).',
};

/** Your commit, made without knowing that a colleague had just pushed hers. */
export const MY_HASH = '5c8d0b7e4a2f9163d7e0c5b8a1f4d6923e7b0c5a';
/** You committed a page, a colleague pushed first: GitHub is going to refuse yours. */
export const gitRepoBothMoved: LessonSetup = {
  apply: (s, env = 'linux') => commitOn(gitRepoBehindRemote.apply(s, env), 'main', {
    hash: MY_HASH,
    message: 'feat: ajoute la page contact',
    time: T0 + 2 * DAY + 2 * 3600,
    files: { 'contact.html': '<h1>Contact</h1>\n' },
  }),
  note: 'Dépôt Git prêt dans ~/projets, relié à GitHub. Vous avez un commit pas encore envoyé : la page contact.',
};

/** The library project, cloned, with the pull request of a colleague waiting for a review. */
export const gitLibraryCloned: LessonSetup = {
  apply: (s, env = 'linux') => {
    const target = [...s.cwd, 'bibliotheque'];
    const { newState } = handleGit(s, ['clone', '-q', LIBRARY_URL], env, () => target);
    return handleGit({ ...newState, cwd: target }, ['status'], env).newState;
  },
  note: 'Le site de la bibliothèque est déjà cloné dans ~/bibliotheque, et vous y êtes. L\'outil gh est prêt : ici, il agit sur un GitHub fictif.',
};

/**
 * A GitHub Actions workflow, as checked on 1 October 2026: actions/checkout
 * v7 is the current major. It runs the repository's own script, so it would
 * pass on GitHub as it is.
 */
const CI_WORKFLOW = 'name: CI\non:\n  push:\n    branches: [main]\n  pull_request:\n\njobs:\n  verifier:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v7\n      - run: bash script.sh';

/**
 * `main` pushed and tracked, and a workflow written at the root of ~/projets
 * (`ci.yml`, not tracked yet): GitHub only runs it from `.github/workflows/`.
 */
export const gitRepoWithWorkflow: LessonSetup = {
  apply: (s, env = 'linux') => {
    const state = gitRepoPushed.apply(s, env);
    return { ...state, root: withNode(state.root, [...PROJECT_DIR, 'ci.yml'], file(CI_WORKFLOW, '-rw-r--r--')) };
  },
  note: 'Dépôt Git prêt dans ~/projets (main envoyée sur GitHub et suivie ; un workflow ci.yml attend à la racine, pas encore suivi).',
};

/**
 * The PowerShell profile that `$PROFILE` points to (see terminalEngine), so
 * `cat $PROFILE` shows a real profile instead of "file not found". It lives in
 * ~/Documents, the simulated C:\Users\user\Documents; on Linux and macOS it is
 * just a folder the lesson never mentions.
 */
export const powershellProfile: LessonSetup = {
  apply: (s, env) => ({
    ...s,
    // A profile that exists has been read at startup: this account already allows its scripts.
    ...(env === 'windows' ? { executionPolicy: 'RemoteSigned' } : {}),
    root: withNode(s.root, ['home', 'user', 'Documents', 'PowerShell'], {
      type: 'directory',
      permissions: 'drwxr-xr-x',
      owner: 'user',
      group: 'user',
      children: {
        'Microsoft.PowerShell_profile.ps1': file(
          '# Profil PowerShell — chargé à chaque ouverture de PowerShell\nSet-Alias ll Get-ChildItem\n$env:EDITOR = "code"\nfunction gs { git status }',
          '-rw-r--r--',
        ),
      },
    }),
  }),
  note: '',
  noteByEnv: { windows: 'Votre profil PowerShell ($PROFILE) existe déjà.' },
};

/** A `~/.ssh` directory with the permissions a correct setup has (700 / 600 / 644). */
export const sshDirectory: LessonSetup = {
  apply: (s) => ({
    ...s,
    root: withNode(s.root, ['home', 'user', '.ssh'], {
      type: 'directory',
      permissions: 'drwx------',
      owner: 'user',
      group: 'user',
      children: {
        // Deliberately not shaped like a key: secret scanners flag the PEM header even on a fake.
        id_ed25519: file('(clé privée simulée — une vraie clé ne se partage et ne s\'affiche jamais)', '-rw-------'),
        'id_ed25519.pub': file('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAISimulatedKeyOnly user@terminal-lab', '-rw-r--r--'),
        known_hosts: file('github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAISimulatedHostKey', '-rw-r--r--'),
      },
    }),
  }),
  note: 'Un dossier ~/.ssh (simulé) contient une paire de clés.',
};

/**
 * The same `~/.ssh`, with the classic mistake: the private key is readable by
 * everyone (`-rw-r--r--`). A real `ssh` refuses such a key ("UNPROTECTED
 * PRIVATE KEY FILE"); the exercise is to spot it and close it.
 */
export const sshDirectoryOpenKey: LessonSetup = {
  apply: (s, env = 'linux') => {
    const base = sshDirectory.apply(s, env);
    const key = file('(clé privée simulée — une vraie clé ne se partage et ne s\'affiche jamais)', '-rw-r--r--');
    return {
      ...base,
      // On Windows, a profile is closed to the other accounts: this key was opened by hand.
      root: withNode(base.root, ['home', 'user', '.ssh', 'id_ed25519'], env === 'windows' ? { ...key, acl: ['BUILTIN\\Users:(RX)'] } : key),
    };
  },
  note: 'Un dossier ~/.ssh (simulé) contient une paire de clés. La clé privée y est lisible par tout le monde.',
};

/** `projets/script.sh` without its execute right: the chmod exercise gives it back. `outil.sh` is there to practise the theory. */
export const scriptNotExecutable: LessonSetup = {
  apply: (s) => {
    const script = nodeAt(s.root, ['home', 'user', 'projets', 'script.sh']);
    if (script?.type !== 'file') return s;
    const root = withNode(s.root, ['home', 'user', 'projets', 'script.sh'], { ...script, permissions: '-rw-r--r--' });
    return { ...s, root: withNode(root, ['home', 'user', 'outil.sh'], file('#!/bin/bash\necho "Outil prêt"\n', '-rw-r--r--')) };
  },
  note: 'Le script projets/script.sh a perdu son droit d\'exécution.',
  noteByEnv: { windows: '' },
};

/** PID of the server the kill exercise is about: the theory stops another one, `node`. */
export const STUCK_SERVER = { pid: 3107, name: 'python3' } as const;

/** A forgotten `python3` server runs next to the usual processes. */
export const stuckServer: LessonSetup = {
  apply: (s) => ({ ...s, processes: [...processesOf(s), { ...STUCK_SERVER, owner: 'user' }] }),
  note: 'Un serveur python3 oublié tourne dans ce terminal.',
};

/**
 * `~/Documents/rapport.txt` was created with sudo: it belongs to root, the
 * learner can read it but no longer owns it. The chown exercise is to see it
 * and take it back.
 */
export const rootOwnedReport: LessonSetup = {
  apply: (s) => ({
    ...s,
    root: withNode(s.root, ['home', 'user', 'Documents', 'rapport.txt'], {
      ...file('Rapport du mois : à compléter', '-rw-r--r--'),
      owner: 'root',
      group: 'root',
    }),
  }),
  note: 'Le fichier Documents/rapport.txt appartient à root.',
  noteByEnv: { windows: '' },
};

/** A program of the simulated system, owned by root (`ELF <name>` stands for the binary, in any language). */
function program(name: string, permissions: string, group: string): FSNode {
  return { ...file(`ELF ${name}`, permissions), owner: 'root', group };
}

/**
 * A system with the usual setuid programs of Ubuntu 24.04 (passwd, su, sudo,
 * mount, umount), a setgid one (chage, group shadow), and one an
 * administrator should never have made setuid root: /usr/local/bin/sauvegarde.
 * The exercise is the auditor's routine: find it, then remove its setuid bit.
 */
export const suidAudit: LessonSetup = {
  apply: (s, env) => {
    // root's group is `wheel` on macOS (the Mac's own list of setuid programs differs: not checked).
    const wheel = env === 'macos' ? 'wheel' : 'root';
    const dir = (children: Record<string, FSNode>): FSNode =>
      ({ type: 'directory', children, permissions: 'drwxr-xr-x', owner: 'root', group: wheel });
    const root = (name: string, permissions: string) => program(name, permissions, wheel);
    const usr = dir({
      bin: dir({
        chage: program('chage', '-rwxr-sr-x', 'shadow'),
        ls: root('ls', '-rwxr-xr-x'),
        mount: root('mount', '-rwsr-xr-x'),
        passwd: root('passwd', '-rwsr-xr-x'),
        su: root('su', '-rwsr-xr-x'),
        sudo: root('sudo', '-rwsr-xr-x'),
        umount: root('umount', '-rwsr-xr-x'),
      }),
      local: dir({ bin: dir({ sauvegarde: root('sauvegarde', '-rwsr-xr-x') }) }),
    });
    return { ...s, root: { ...s.root, children: { ...s.root.children, usr } } };
  },
  note: 'Le dossier /usr contient les programmes du système : à auditer.',
  noteByEnv: { windows: '' },
};

/**
 * The tidy-up mission of the Files module: ~/Downloads as it often looks.
 * Two invoices, two photos and meeting notes in a heap, plus an empty folder
 * `ancien` left behind. Fake files: a short line of text each.
 */
/** The loose files of mission-fichiers and what each one holds: a renamed one is told apart by it. */
export const MESSY_FILES: Record<string, string> = {
  'facture-janvier.pdf': 'Facture de janvier (simulée)',
  'facture-fevrier.pdf': 'Facture de février (simulée)',
  'photo-plage.jpg': 'Photo de plage (simulée)',
  'photo-chat.jpg': 'Photo du chat (simulée)',
  'notes-reunion.txt': 'Réunion du lundi : préparer le planning',
};

export const messyDownloads: LessonSetup = {
  apply: (s) => {
    let root = s.root;
    for (const [name, content] of Object.entries(MESSY_FILES)) {
      root = withNode(root, ['home', 'user', 'Downloads', name], file(content, '-rw-r--r--'));
    }
    root = withNode(root, ['home', 'user', 'Downloads', 'ancien'], {
      type: 'directory', permissions: 'drwxr-xr-x', owner: 'user', group: 'user', children: {},
    });
    return { ...s, root };
  },
  note: 'Le dossier Downloads est en désordre : factures, photos et notes mélangées.',
};

/** arborescence: a folder that is safe to delete. A system folder such as Downloads is not one. */
export const emptyFolder: LessonSetup = {
  apply: (s) => ({
    ...s,
    root: withNode(s.root, ['home', 'user', 'temporaire'], {
      type: 'directory', permissions: 'drwxr-xr-x', owner: 'user', group: 'user', children: {},
    }),
  }),
  note: 'Un dossier vide, temporaire, attend dans votre dossier personnel.',
};

/** shell-history: where each shell keeps the history it saved on disk. */
export const SHELL_HISTORY_FILE: Record<TerminalEnv, string[]> = {
  linux: ['home', 'alice', '.bash_history'],
  // Oh My Zsh writes the extended format (`: start:duration;command`).
  macos: ['home', 'alice', '.zsh_history'],
  windows: ['home', 'user', 'AppData', 'Roaming', 'Microsoft', 'Windows', 'PowerShell', 'PSReadLine', 'ConsoleHost_history.txt'],
};
const HISTORY_LINES = ['cd /var/www/site', 'git pull', 'mysql -u admin -pSoleil2026', 'exit'];

/**
 * A history file that gives away a password typed on the command line (fake).
 * Linux and macOS: the one of `alice`, another account of the server, left
 * readable by everyone (bash creates it `-rw-------`). Windows: the learner's
 * own PSReadLine history, which keeps the line (no keyword it filters out).
 */
export const exposedShellHistory: LessonSetup = {
  apply: (s, env = 'linux') => {
    const path = SHELL_HISTORY_FILE[env];
    if (env === 'windows') {
      let root = s.root;
      for (let i = 3; i < path.length; i++) {
        root = withNode(root, path.slice(0, i), { type: 'directory', permissions: 'drwxr-xr-x', owner: 'user', group: 'user', children: {} });
      }
      return { ...s, root: withNode(root, path, file(HISTORY_LINES.join('\n').replace('/var/www/site', 'projets'), '-rw-r--r--')) };
    }
    const lines = env === 'macos' ? HISTORY_LINES.map((line, i) => `: ${1766217600 + i * 15}:0;${line}`) : HISTORY_LINES;
    const alice = (node: FSNode): FSNode => ({ ...node, owner: 'alice', group: env === 'macos' ? 'staff' : 'alice' });
    const home: FSNode = alice({
      type: 'directory',
      permissions: 'drwxr-xr-x',
      owner: 'alice',
      group: 'alice',
      children: { [path[2]]: alice(file(lines.join('\n'), '-rw-r--r--')) },
    });
    return { ...s, root: withNode(s.root, ['home', 'alice'], home) };
  },
  note: 'Le compte alice partage ce serveur avec vous.',
  noteByEnv: { windows: '' },
};

/** A root-owned folder of the simulated system (`/etc`, `/var`…), created if missing. */
export function systemDir(root: DirectoryNode, path: string[], owner = 'root', group = 'root'): DirectoryNode {
  let result = root;
  for (let i = 1; i <= path.length; i++) {
    if (nodeAt(result, path.slice(0, i))) continue;
    result = withNode(result, path.slice(0, i), { type: 'directory', permissions: 'drwxr-xr-x', owner, group, children: {} });
  }
  return result;
}

/** reconnaissance: the files a tester reads first on a Linux server (Ubuntu 24.04, accounts abridged). */
export const PASSWD_LINES = [
  'root:x:0:0:root:/root:/bin/bash',
  'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin',
  'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin',
  'nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin',
  'user:x:1000:1000:user:/home/user:/bin/bash',
  'alice:x:1001:1001:Alice:/home/alice:/bin/bash',
  'deploy:x:1002:1002::/home/deploy:/bin/bash',
];

/** /etc/os-release, which says which Linux this is. */
export const withRelease = (root: DirectoryNode): DirectoryNode =>
  withNode(systemDir(root, ['etc']), ['etc', 'os-release'], { ...file(OS_RELEASE.join('\n'), '-rw-r--r--'), owner: 'root', group: 'root' });

/** reconnaissance: /etc/passwd and /etc/os-release of the server (Linux only: a Mac keeps its accounts elsewhere). */
export const reconTarget: LessonSetup = {
  apply: (s, env = 'linux') => {
    if (env !== 'linux') return s;
    const owned = (content: string): FSNode => ({ ...file(content, '-rw-r--r--'), owner: 'root', group: 'root' });
    let root = systemDir(s.root, ['etc']);
    root = withNode(root, ['etc', 'passwd'], owned(PASSWD_LINES.join('\n')));
    root = withNode(root, ['etc', 'os-release'], owned(OS_RELEASE.join('\n')));
    // Only root reads the fingerprints of the passwords; none is real here (`*`).
    const shadow = PASSWD_LINES.map((line) => `${line.split(':')[0]}:*:19800:0:99999:7:::`).join('\n');
    root = withNode(root, ['etc', 'shadow'], { ...file(shadow, '-rw-r-----'), owner: 'root', group: 'shadow' });
    return { ...s, root };
  },
  note: 'Vous êtes connecté à la machine à auditer, avec l\'autorisation écrite de son propriétaire.',
};

/**
 * chasse-aux-secrets: a web site left with a backup of its .env and a config
 * readable by every account. Linux/macOS: /var/www/site, owned by the web
 * server's account. Windows: ~/site. Secrets are fake.
 */
export const forgottenSecrets: LessonSetup = {
  apply: (s, env = 'linux') => {
    const dir = SITE_DIR[env];
    const [owner, group] = [SITE_OWNER[env], SITE_OWNER[env]];
    const own = (node: FSNode): FSNode => ({ ...node, owner, group });
    let root = env === 'windows' ? s.root : systemDir(s.root, dir.slice(0, -1));
    root = withNode(root, dir, own({ type: 'directory', permissions: 'drwxr-xr-x', owner, group, children: {} }));
    const put = (name: string, content: string) => { root = withNode(root, [...dir, name], own(file(content, '-rw-r--r--'))); };
    put('index.html', '<h1>Bienvenue sur le site de la boulangerie</h1>');
    put('config.php', "<?php\n$db_host = 'localhost';\n$db_user = 'site';\n$db_pass = 'Soleil2026';");
    put('.env.bak', 'DB_USER=site\nDB_PASS=Soleil2026\nMAIL_API_KEY=EXAMPLE_KEY_NOT_REAL');
    // The other site, the one of the theory: the learner can replay its examples.
    const other = env === 'windows' ? [...dir.slice(0, -1), 'exemple'] : ['srv', 'exemple'];
    if (env !== 'windows') root = systemDir(root, ['srv']);
    root = withNode(root, other, own({ type: 'directory', permissions: 'drwxr-xr-x', owner, group, children: {} }));
    root = withNode(root, [...other, 'ancien.sql'], own(file('CREATE USER boutique;', '-rw-r--r--')));
    root = withNode(root, [...other, 'reglages.php'], own(file("<?php\n$db_host = 'localhost';\n$db_user = 'boutique';", '-rw-r--r--')));
    return { ...s, root };
  },
  note: 'Le site web du client est dans /var/www/site : à auditer.',
  noteByEnv: { windows: 'Le site web du client est dans le dossier site : à auditer.' },
};

/** navigation/ls-la: ~/projets as a colleague hands it over, with the hidden `.git` folder in it. */
export const colleagueFolder: LessonSetup = {
  apply: (state, env = 'linux') => ({ ...state, root: withNode(state.root, [...PROJECT_DIR, '.git'], dotGit(env)) }),
  note: 'Le dossier projets contient le travail qu\'un collègue vous a transmis.',
};
