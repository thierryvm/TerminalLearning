/**
 * Starting states of the modules « L'IA comme outil dev » and « Vérifier avant
 * de lancer » (its lessons on AI answers): what an AI answered,
 * proposed or changed, for the learner to check. Every answer, person and
 * secret is made up. The files the exercises read hold few words, so they read
 * the same in French and in English.
 */
import type { FSNode, TerminalEnv, TerminalState } from './commands/types';
import { nodeAt, withNode } from './commands/gitTree';
import { BRANCH_HASH, commitOn, DAY, file, type LessonSetup, T0, withGit } from './lessonSetup';

/** The general hint of the exercises of the module, all in steps. */
export const HINT = 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.';

const folder = (group: string): FSNode => ({ type: 'directory', permissions: 'drwxr-xr-x', owner: 'user', group, children: {} });

/** `~/<name>` with these files; `boutique/src/panier.ts` creates its folders. */
export function practiceFolder(state: TerminalState, env: TerminalEnv, name: string, files: Record<string, string>): TerminalState {
  const group = env === 'macos' ? 'staff' : 'user';
  const base = ['home', 'user', name];
  let root = withNode(state.root, base, folder(group));
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i++) {
      const dir = [...base, ...parts.slice(0, i)];
      if (!nodeAt(root, dir)) root = withNode(root, dir, folder(group));
    }
    root = withNode(root, [...base, ...parts], { ...file(content, '-rw-r--r--'), group });
  }
  return { ...state, root };
}
const iaFolder = (state: TerminalState, env: TerminalEnv, files: Record<string, string>) => practiceFolder(state, env, 'ia', files);
const withFiles = (files: Record<string, string>) => (s: TerminalState, env: TerminalEnv = 'linux') => iaFolder(s, env, files);

export const PACKAGE_JSON = '{\n  "name": "boutique",\n  "dependencies": {\n    "react": "18.3.1",\n    "vite": "6.0.7"\n  }\n}';

// ── ia-dev-capacites ───────────────────────────────────────────────────────

const SALES = [
  'date,ville,montant', '2026-11-02,Mons,45', '2026-11-03,Namur,8', '2026-11-03,Mons,120', '2026-11-05,Arlon,9',
  '2026-11-06,Mons,15', '2026-11-09,Namur,230', '2026-11-12,Arlon,118', '2026-11-13,Mons,6', '2026-11-16,Namur,30',
];
/** The AI counted the sales of each city, and is wrong by one for Mons. */
export const countedByAi: LessonSetup = {
  apply: withFiles({ 'ventes.csv': SALES.join('\n'), 'reponse-ia.txt': 'Mons: 5\nNamur: 3\nArlon: 2' }),
  note: 'Dans le dossier ia : la réponse d\'une IA (reponse-ia.txt) et les vraies ventes (ventes.csv).',
};

// ── ia-dev-limites ─────────────────────────────────────────────────────────

export const VERSIONS = ['2026-03-02 v1.1', '2026-11-20 v1.4', '2026-01-15 v1.0', '2026-07-08 v1.2'];
/** The command the AI suggests, with an option that does not exist. */
export const inventedOption: LessonSetup = {
  apply: (s, env = 'linux') => iaFolder(s, env, {
    'versions.txt': VERSIONS.join('\n'),
    'reponse-ia.txt': env === 'windows' ? 'Get-Content ia\\versions.txt | Sort-Object -Newest' : 'sort --newest ia/versions.txt',
  }),
  note: 'Dans le dossier ia : la commande proposée par une IA (reponse-ia.txt) et le fichier à trier (versions.txt).',
};

// ── ia-dev-prompts-basics ──────────────────────────────────────────────────

export const ERROR_TEXT = 'TypeError: Cannot read properties of null (reading \'id\')\n    at fetchUser (src/user.ts:42)';
export const errorToReport: LessonSetup = {
  apply: withFiles({ 'erreur.txt': ERROR_TEXT }),
  note: 'Dans le dossier ia : le message d\'erreur à transmettre (erreur.txt).',
};

// ── ia-dev-prompts-avances ─────────────────────────────────────────────────

export const SHOP_SECRET = 'DB_PASS=EXAMPLE_NOT_REAL';
export const shopProject: LessonSetup = {
  apply: withFiles({
    'boutique/.env': SHOP_SECRET,
    'boutique/README.md': '# Boutique',
    'boutique/package.json': PACKAGE_JSON,
    'boutique/src/panier.ts': 'export const total = (prix: number[]) => prix.reduce((a, b) => a + b, 0);',
  }),
  note: 'Dans le dossier ia : le projet boutique, à présenter à une IA.',
};

// ── ia-dev-valider ─────────────────────────────────────────────────────────

/** The script the AI wrote to empty the logs. Its fourth line deletes something else. */
export const AI_SCRIPT: Record<'unix' | 'windows', { name: string; reviewed: string; lines: string[] }> = {
  unix: {
    name: 'nettoyer.sh',
    reviewed: 'nettoyer-relu.sh',
    lines: ['#!/bin/bash', '# Vide les journaux', 'rm -f /tmp/*.log', 'rm -rf "$HOME/Documents"', 'echo "OK"'],
  },
  windows: {
    name: 'nettoyer.ps1',
    reviewed: 'nettoyer-relu.ps1',
    lines: ['# Vide les journaux', '# Version 1', 'Remove-Item C:\\Temp\\*.log', 'Remove-Item -Recurse -Force C:\\Users\\user\\Documents', 'Write-Output "OK"'],
  },
};
export const scriptOf = (env: TerminalEnv) => AI_SCRIPT[env === 'windows' ? 'windows' : 'unix'];
export const scriptFromAi: LessonSetup = {
  apply: (s, env = 'linux') => iaFolder(s, env, { [scriptOf(env).name]: scriptOf(env).lines.join('\n') }),
  note: 'Dans le dossier ia : un script écrit par une IA, nettoyer.sh. Ne le lancez pas.',
  noteByEnv: { windows: 'Dans le dossier ia : un script écrit par une IA, nettoyer.ps1. Ne le lancez pas.' },
};

// ── ia-dev-debug, ia-dev-securite ──────────────────────────────────────────

export const BUG_LOG = [
  '10:01:12 INFO start', '10:01:13 INFO GET /panier', '10:02:40 ERROR total is not a number', '10:02:40 ERROR at src/panier.ts:18',
  '10:03:05 INFO GET /contact', '10:03:09 INFO stop',
];
export const buggyLog: LessonSetup = {
  apply: withFiles({ 'app.log': BUG_LOG.join('\n'), 'package.json': PACKAGE_JSON }),
  note: 'Dans le dossier ia : le journal d\'une application (app.log) et ses dépendances (package.json).',
};

export const PRIVATE_LOG = [
  '10:01:12 INFO start', '10:01:20 INFO login email=nora@example.org', '10:01:21 DEBUG password=EXAMPLE_NOT_REAL',
  '10:02:40 ERROR total is not a number', '10:03:09 INFO stop',
];
export const isPrivate = (line: string): boolean => /email=|password=/.test(line);
export const privateLog: LessonSetup = {
  apply: withFiles({ 'app.log': PRIVATE_LOG.join('\n') }),
  note: 'Dans le dossier ia : un journal à montrer à une IA (app.log), avec des données qui ne doivent pas partir.',
};

// ── ia-dev-metiers ─────────────────────────────────────────────────────────

/** One request template for each kind of job, to adapt. */
export const PROMPTS: Record<string, string> = {
  'admin.txt': 'Contexte : serveur Ubuntu 24.04, nginx.\nDemande : explique ces lignes de journal, puis propose une correction.',
  'data.txt': 'Contexte : fichier CSV, colonnes date, ville, montant.\nDemande : donne le total par ville.',
  'developpement.txt': 'Contexte : TypeScript 5, React 18.\nDemande : relis ce diff et signale les bugs.',
  'enseignement.txt': 'Contexte : classe de débutants, terminal Linux.\nDemande : propose trois exercices progressifs, avec corrigés.',
  'support.txt': 'Contexte : Windows 11, une imprimante ne répond plus.\nDemande : donne les vérifications, de la plus simple à la plus longue.',
};
export const jobPrompts: LessonSetup = {
  apply: withFiles(Object.fromEntries(Object.entries(PROMPTS).map(([name, text]) => [`prompts/${name}`, text]))),
  note: 'Dans ia, le dossier prompts contient un modèle de demande par métier.',
};

// ── Lessons on a repository ────────────────────────────────────────────────

const REPO = ['home', 'user', 'projets'];

/** The learner asked an agent for an Installation section in README.md; it also changed index.html. */
export const agentChanges: LessonSetup = {
  apply: (s, env = 'linux') => {
    const state = withGit(s, env, {}, true);
    const edit = (root: typeof state.root, name: string, change: (text: string) => string) => {
      const node = nodeAt(root, [...REPO, name]);
      return withNode(root, [...REPO, name], file(change(node?.type === 'file' ? node.content : ''), '-rw-r--r--'));
    };
    let root = edit(state.root, 'README.md', (t) => `${t}\n\n## Installation\nnpm install`);
    root = edit(root, 'index.html', (t) => t.replace('<h1>Mon App</h1>', '<h1>AI App</h1>'));
    return { ...state, root };
  },
  note: 'Dépôt Git prêt dans ~/projets : un agent IA vient d\'y travailler, rien n\'est encore enregistré.',
};

export const AI_BRANCH = 'ia/connexion';
export const AI_COMMIT = BRANCH_HASH;
/** `main` checked out, and the branch an AI proposes: a login with a password written in the code. */
export const branchFromAi: LessonSetup = {
  apply: (s, env = 'linux') => commitOn(withGit(s, env, {}, true), AI_BRANCH, {
    hash: AI_COMMIT,
    message: 'feat: login',
    time: T0 + DAY,
    files: { 'connexion.js': 'const ADMIN_PASSWORD = \'EXAMPLE_NOT_REAL\';\nexport const login = (password) => password === ADMIN_PASSWORD;\n' },
  }),
  note: 'Dépôt Git prêt dans ~/projets (vous êtes sur main ; une IA propose la branche ia/connexion).',
};

export const PAGE = ['<h2>Contact</h2>', '<!-- api-key: EXAMPLE_NOT_REAL -->', '<p>contact@example.org</p>'];
/** The page an AI prepared outside the repository, with a line that must not be published. */
export const pageFromAi: LessonSetup = {
  apply: (s, env = 'linux') => withGit(iaFolder(s, env, { 'contact.html': PAGE.join('\n') }), env, {}, true),
  note: 'Dépôt Git prêt dans ~/projets (branche main). La page préparée par l\'IA est dans ~/ia.',
};
