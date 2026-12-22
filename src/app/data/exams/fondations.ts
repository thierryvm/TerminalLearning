/**
 * Épreuve du niveau 1 des parcours métier : « Fondations » (décision @thierry,
 * 19-20 décembre 2026 : le parcours se valide par ses épreuves, jamais par les
 * leçons des modules).
 *
 * Un dossier de chantier est tiré au hasard à partir d'une graine : noms,
 * contenus, nombre d'erreurs du journal, version. Une solution copiée chez un
 * autre élève ne marche donc pas chez soi. L'élève reçoit des objectifs, pas
 * de commande ni d'indice. La note porte sur l'état final du terminal, dans
 * n'importe quel ordre : chaque tâche relit le système de fichiers.
 *
 * Pur et synchrone : le navigateur l'utilise pour corriger la copie, le
 * serveur (api/verify-lesson.ts, via src/lib/verify/replayExam.ts) pour la
 * rejouer et la certifier. Les textes FR et EN sont ici, à côté des tâches,
 * pour qu'ils ne puissent pas diverger.
 *
 * Compétences couvertes (src/app/data/competencies.ts, FOUNDATIONS) :
 * se-reperer, gerer-ses-fichiers, lire-et-chercher, rediriger-enchainer,
 * variables-environnement. lire-une-commande ne se voit pas dans un état final :
 * elle reste évaluée par les leçons et par l'élève qui cherche l'aide seul.
 */
import { childOf, onDiskOf } from '../commands/gitTree';
import type { DirectoryNode, FSNode, FileNode, TerminalEnv, TerminalState } from '../commands/types';
import type { Locale } from '@/app/i18n/locale';

export const FOUNDATIONS_EXAM_ID = 'fondations';

/** Number of tasks; all must be met to pass. */
export const FOUNDATIONS_TASK_COUNT = 7;

// ─── Seeded randomness ───────────────────────────────────────────────────────

/** FNV-1a 32 bits: a seed string becomes a number. */
function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: small, fast, and the same in every JavaScript engine. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The seed of one attempt: bound to the account, so a shared answer fails elsewhere. */
export function examSeed(userId: string, attempt: number): string {
  return `${FOUNDATIONS_EXAM_ID}:${userId}:${attempt}`;
}

// ─── The drawn scenario ──────────────────────────────────────────────────────

export interface FoundationsScenario {
  /** Folder in the home directory, e.g. `chantier-k3p9`. */
  site: string;
  /** Sub-folder of docs/ that holds consignes.txt (two decoys sit beside it). */
  docsDir: string;
  decoys: [string, string];
  consignes: string;
  draft: string;
  draftContent: string;
  tmp: string;
  journal: string[];
  errorCount: number;
  version: string;
}

const DOC_DIRS = ['clients', 'atelier', 'phase-2', 'lot-b', 'audit', 'maquettes', 'reunions', 'archives-mai', 'fournisseurs', 'planning'];
const INFO = [
  'INFO demarrage du service',
  'INFO connexion de alice',
  'INFO sauvegarde terminee',
  'INFO 12 fichiers synchronises',
  'AVERT disque rempli a 81 %',
  'INFO connexion de bob',
  'AVERT reponse lente du serveur',
  'INFO tache planifiee lancee',
  'INFO cache vide',
  'AVERT certificat expire dans 20 jours',
];
const ERRORS = [
  'ERREUR base de donnees injoignable',
  'ERREUR fichier config.json introuvable',
  'ERREUR delai depasse sur /api/commandes',
  'ERREUR droits refuses sur /var/data',
  'ERREUR memoire insuffisante',
  'ERREUR paiement 4021 refuse',
];

export function drawFoundations(seed: string): FoundationsScenario {
  const r = rng(hash32(seed));
  const int = (min: number, max: number) => min + Math.floor(r() * (max - min + 1));
  const pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  const alnum = 'abcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += alnum[Math.floor(r() * alnum.length)];

  const dirs = [...DOC_DIRS];
  const takeDir = () => dirs.splice(Math.floor(r() * dirs.length), 1)[0];
  const docsDir = takeDir();
  const decoys: [string, string] = [takeDir(), takeDir()];

  const errorCount = int(3, 9);
  const infoCount = int(8, 13);
  const lines: { error: boolean }[] = [
    ...Array.from({ length: errorCount }, () => ({ error: true })),
    ...Array.from({ length: infoCount }, () => ({ error: false })),
  ];
  // Fisher-Yates, with the drawn numbers.
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  let minute = int(0, 20);
  const journal = lines.map(({ error }) => {
    minute += int(1, 7);
    const time = `0${8 + Math.floor(minute / 60)}`.slice(-2) + ':' + `0${minute % 60}`.slice(-2);
    return `${time} ${error ? pick(ERRORS) : pick(INFO)}`;
  });

  const ticket = int(100, 999);
  return {
    site: `chantier-${code}`,
    docsDir,
    decoys,
    consignes: `Consignes du chantier ${code}\nLivrer avant vendredi.\nTicket ${ticket} : verifier le journal.`,
    draft: `brouillon-${int(10, 99)}.txt`,
    draftContent: `Brouillon ${int(1, 9)} : idees en vrac pour le ticket ${ticket}.`,
    tmp: `tmp-${int(1000, 9999)}.cache`,
    journal,
    errorCount,
    version: `v${int(1, 4)}.${int(0, 12)}.${int(0, 30)}`,
  };
}

// ─── The starting state ──────────────────────────────────────────────────────

const HOME = ['home', 'user'];
const FILE_MODE = '-rw-r--r--';
const DIR_MODE = 'drwxr-xr-x';

const mkFile = (content: string): FileNode => ({
  type: 'file',
  content,
  permissions: FILE_MODE,
  owner: 'user',
  group: 'user',
  size: new TextEncoder().encode(content).length,
});
const mkDir = (children: Record<string, FSNode>): DirectoryNode => ({
  type: 'directory',
  children,
  permissions: DIR_MODE,
  owner: 'user',
  group: 'user',
});

/** The name of the environment variable to read (task 7). */
export const VERSION_VAR = 'CHANTIER_VERSION';

export function foundationsState(base: TerminalState, s: FoundationsScenario): TerminalState {
  const site = mkDir({
    docs: mkDir({
      [s.docsDir]: mkDir({ 'consignes.txt': mkFile(s.consignes) }),
      [s.decoys[0]]: mkDir({ 'lisezmoi.txt': mkFile('Rien a livrer ici.') }),
      [s.decoys[1]]: mkDir({ 'notes.txt': mkFile('Notes de reunion, sans consignes.') }),
    }),
    src: mkDir({ 'app.js': mkFile('export const chantier = true;') }),
    vieux: mkDir({}),
    [s.draft]: mkFile(s.draftContent),
    [s.tmp]: mkFile('cache temporaire'),
    'journal.log': mkFile(s.journal.join('\n')),
  });
  const home = dirAt(base.root, HOME);
  if (!home) throw new Error('home directory missing');
  const root = withChild(base.root, HOME, s.site, site);
  return { ...base, root, cwd: [...HOME], envVars: { ...base.envVars, [VERSION_VAR]: s.version } };
}

function dirAt(root: DirectoryNode, path: readonly string[]): DirectoryNode | null {
  let node: FSNode = root;
  for (const part of path) {
    if (node.type !== 'directory') return null;
    const next = childOf(node, part);
    if (!next) return null;
    node = next;
  }
  return node.type === 'directory' ? node : null;
}

function withChild(root: DirectoryNode, path: readonly string[], name: string, child: FSNode): DirectoryNode {
  if (path.length === 0) return { ...root, children: { ...root.children, [name]: child } };
  const [head, ...rest] = path;
  const next = root.children[head];
  if (!next || next.type !== 'directory') throw new Error(`missing directory ${head}`);
  return { ...root, children: { ...root.children, [head]: withChild(next, rest, name, child) } };
}

function fileAt(root: DirectoryNode, path: readonly string[]): FileNode | null {
  const dir = dirAt(root, path.slice(0, -1));
  const node = dir ? childOf(dir, path[path.length - 1]) : undefined;
  return node?.type === 'file' ? node : null;
}

// ─── The tasks ───────────────────────────────────────────────────────────────

/** Line endings and trailing spaces do not count: PowerShell and bash end lines differently. */
const norm = (text: string) =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();

export interface ExamTask {
  id: string;
  competency: string;
  text: Record<Locale, (s: FoundationsScenario) => string>;
  check: (state: TerminalState, s: FoundationsScenario) => boolean;
}

const site = (s: FoundationsScenario, ...rest: string[]) => [...HOME, s.site, ...rest];

export const FOUNDATIONS_TASKS: readonly ExamTask[] = [
  {
    id: 'livraison',
    competency: 'gerer-ses-fichiers',
    text: {
      fr: (s) => `Dans ~/${s.site}, crée le dossier livraison (il n’existe pas encore). Tout ce que tu livres va dedans.`,
      en: (s) => `In ~/${s.site}, create the folder livraison (it does not exist yet). Everything you deliver goes in it.`,
    },
    check: (st, s) => dirAt(st.root, site(s, 'livraison')) !== null,
  },
  {
    id: 'consignes',
    competency: 'se-reperer',
    text: {
      fr: () => 'Le fichier consignes.txt est rangé quelque part dans docs/. Trouve-le et copie-le dans livraison/, sans l’enlever de docs/.',
      en: () => 'The file consignes.txt is somewhere inside docs/. Find it and copy it into livraison/, without removing it from docs/.',
    },
    check: (st, s) => {
      const copy = fileAt(st.root, site(s, 'livraison', 'consignes.txt'));
      const original = fileAt(st.root, site(s, 'docs', s.docsDir, 'consignes.txt'));
      return !!copy && !!original && norm(copy.content) === norm(s.consignes) && norm(original.content) === norm(s.consignes);
    },
  },
  {
    id: 'brouillon',
    competency: 'gerer-ses-fichiers',
    text: {
      fr: (s) => `Range ${s.draft} dans le dossier vieux/ : il ne doit plus traîner à la racine du chantier.`,
      en: (s) => `Put ${s.draft} away in the vieux/ folder: it must no longer sit at the root of the site.`,
    },
    check: (st, s) => {
      const moved = fileAt(st.root, site(s, 'vieux', s.draft));
      return !!moved && norm(moved.content) === norm(s.draftContent) && !fileAt(st.root, site(s, s.draft));
    },
  },
  {
    id: 'cache',
    competency: 'gerer-ses-fichiers',
    text: {
      fr: (s) => `Supprime ${s.tmp}. Rien d’autre ne doit disparaître : journal.log, src/ et docs/ restent.`,
      en: (s) => `Delete ${s.tmp}. Nothing else may disappear: journal.log, src/ and docs/ stay.`,
    },
    check: (st, s) => {
      const dir = dirAt(st.root, site(s));
      return (
        !!dir &&
        !childOf(dir, s.tmp) &&
        !!fileAt(st.root, site(s, 'journal.log')) &&
        !!fileAt(st.root, site(s, 'src', 'app.js')) &&
        !!dirAt(st.root, site(s, 'docs', s.decoys[0])) &&
        !!dirAt(st.root, site(s, 'docs', s.decoys[1]))
      );
    },
  },
  {
    id: 'erreurs',
    competency: 'rediriger-enchainer',
    text: {
      fr: () => 'Écris dans livraison/erreurs.txt le nombre de lignes de journal.log qui contiennent ERREUR. Le fichier ne contient que ce nombre.',
      en: () => 'Write into livraison/erreurs.txt the number of lines of journal.log that contain ERREUR. The file holds only that number.',
    },
    check: (st, s) => {
      const f = fileAt(st.root, site(s, 'livraison', 'erreurs.txt'));
      return !!f && norm(f.content) === String(s.errorCount);
    },
  },
  {
    id: 'debut',
    competency: 'lire-et-chercher',
    text: {
      fr: () => 'Enregistre dans livraison/debut.txt les 3 premières lignes de journal.log, et rien d’autre.',
      en: () => 'Save the first 3 lines of journal.log into livraison/debut.txt, and nothing else.',
    },
    check: (st, s) => {
      const f = fileAt(st.root, site(s, 'livraison', 'debut.txt'));
      return !!f && norm(f.content) === norm(s.journal.slice(0, 3).join('\n'));
    },
  },
  {
    id: 'version',
    competency: 'variables-environnement',
    text: {
      fr: () => `La version du chantier est dans la variable d’environnement ${VERSION_VAR}. Écris sa valeur dans livraison/version.txt.`,
      en: () => `The site's version is in the environment variable ${VERSION_VAR}. Write its value into livraison/version.txt.`,
    },
    check: (st, s) => {
      const f = fileAt(st.root, site(s, 'livraison', 'version.txt'));
      return !!f && norm(f.content) === s.version;
    },
  },
];

export interface ExamGrade {
  passed: boolean;
  /** Ids of the tasks met. */
  met: string[];
}

export function gradeFoundations(state: TerminalState, s: FoundationsScenario, env: TerminalEnv): ExamGrade {
  const met = onDiskOf(env, () => FOUNDATIONS_TASKS.filter((t) => t.check(state, s)).map((t) => t.id));
  return { passed: met.length === FOUNDATIONS_TASKS.length, met };
}
