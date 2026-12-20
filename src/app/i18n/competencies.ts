/**
 * The competency framework of the career paths in each language.
 *
 * The French text stays in data/competencies.ts; the English text below is
 * laid over it by id, so lessons, commands and objectives are the same in
 * both languages. Guarded by src/test/i18n/competencies.test.ts.
 */
import {
  FOUNDATIONS, findReferential, type CareerReferential, type Competency, type CompetencyLevel,
} from '../data/competencies';
import type { Locale } from './locale';

const fr = {
  title: 'Ce que ce parcours valide',
  intro:
    'Chaque parcours devient un référentiel de compétences en trois niveaux. Chaque niveau se validera par une épreuve pratique dans le simulateur : sans indice, sur des données fictives tirées au hasard, notée sur le résultat obtenu. Les compétences citent l’objectif public qui les reconnaît, quand il existe.',
  promise: 'La promesse : ta maîtrise du terminal pour ce métier, vérifiée sans aide. Pas un diplôme, ni une garantie d’emploi.',
  levels: {
    fondations: 'Fondations',
    operationnel: 'Opérationnel',
    autonome: 'Autonome',
  } satisfies Record<CompetencyLevel, string>,
  levelNotes: {
    fondations: 'Le socle commun à tous les parcours : réussi une fois, il compte pour tous.',
    operationnel: 'Les gestes du métier, sur des cas courants.',
    autonome: 'Une mise en situation réelle, en plusieurs étapes, sans consigne détaillée.',
  } satisfies Record<CompetencyLevel, string>,
  examSoon: 'Épreuve en préparation',
  examReady: 'Épreuve disponible',
  takeExam: 'Passer l’épreuve du niveau 1',
  waitsFor: (what: string) => `Évaluable après : ${what}`,
  noObjective: 'Pratique du métier',
  lessonsLabel: 'Leçons',
  referenceLabel: 'Référence',
  beyondTitle: 'À apprendre ailleurs pour ce métier',
  beyondIntro: 'Le terminal n’est qu’une partie du métier. Voici le reste, honnêtement :',
  newTab: '(nouvel onglet)',
  noReferential: 'Le référentiel détaillé de ce métier arrive bientôt. Le socle Fondations compte déjà.',
};

export type CompetenciesCopy = typeof fr;

const en: CompetenciesCopy = {
  title: 'What this path validates',
  intro:
    'Each path is becoming a framework of competencies in three levels. Each level will be validated by a practical exam in the simulator: no hints, on fictional data drawn at random, marked on the result you obtain. The competencies cite the public objective that recognises them, when there is one.',
  promise: 'The promise: your command of the terminal for this job, checked without help. Not a diploma, nor a job guarantee.',
  levels: {
    fondations: 'Foundations',
    operationnel: 'Operational',
    autonome: 'Autonomous',
  },
  levelNotes: {
    fondations: 'The core shared by every path: passed once, it counts for all of them.',
    operationnel: 'The everyday moves of the job, on common cases.',
    autonome: 'A real-world scenario, in several steps, without detailed instructions.',
  },
  examSoon: 'Exam in preparation',
  examReady: 'Exam available',
  takeExam: 'Take the level 1 exam',
  waitsFor: (what: string) => `Can be assessed after: ${what}`,
  noObjective: 'Job practice',
  lessonsLabel: 'Lessons',
  referenceLabel: 'Reference',
  beyondTitle: 'To learn elsewhere for this job',
  beyondIntro: 'The terminal is only part of the job. Here is the rest, honestly:',
  newTab: '(new tab)',
  noReferential: 'The detailed framework for this job is coming soon. The Foundations core already counts.',
};

export const COMPETENCIES_COPY: Record<Locale, CompetenciesCopy> = { fr, en };

export interface CompetencyText {
  statement: string;
  practice?: string;
  availableWhen?: string;
}

/** English text of every competency, by id. */
export const COMPETENCIES_EN: Record<string, CompetencyText> = {
  'se-reperer': {
    statement: 'Know where you are and move between folders, with absolute and relative paths.',
  },
  'lire-une-commande': {
    statement: 'Read a command (name, options, arguments) and find its help without leaving the terminal.',
  },
  'gerer-ses-fichiers': {
    statement: 'Create, copy, move, rename and delete files and folders without losing anything.',
  },
  'lire-et-chercher': {
    statement: 'Read a file, see its beginning or its end, and find the lines that contain a word.',
  },
  'rediriger-enchainer': {
    statement: 'Save a result to a file and chain commands with a pipe.',
  },
  'variables-environnement': {
    statement: 'Read and set an environment variable, and understand the PATH.',
  },
  'explorer-un-gros-fichier': {
    statement: 'Explore a data file too big for a spreadsheet: number of lines, header, first and last lines.',
  },
  'filtrer-des-lignes': {
    statement: 'Keep or discard the lines that match a pattern, and count them.',
  },
  'extraire-des-colonnes': {
    statement: 'Extract one or more columns from a CSV file.',
    availableWhen: 'the lessons on sorting and cutting text',
  },
  'trier-compter-frequences': {
    statement: 'Sort values (text or numbers), remove duplicates and bring out the most frequent values.',
    availableWhen: 'the lessons on sorting and cutting text',
  },
  'comparer-deux-exports': {
    statement: 'Compare two exports of the same dataset and read what changed.',
    practice: 'Check that a processing step or a new extraction changed nothing unexpected before publishing a figure.',
    availableWhen: 'the lesson on comparing files',
  },
  'trouver-ses-donnees': {
    statement: 'Find all the data files of a project and run a command on each one.',
    availableWhen: 'the lesson on finding files',
  },
  'archiver-un-jeu': {
    statement: 'Compress and decompress a dataset (tar.gz, zip).',
    availableWhen: 'the lessons on archives',
  },
  'transformer-des-champs': {
    statement: 'Replace text and compute on columns (sum, average) without opening a spreadsheet.',
    availableWhen: 'the sed and awk lessons',
  },
  'rejouer-une-analyse': {
    statement: 'Write a script that replays a complete analysis on a new file, with an argument and a return code.',
    availableWhen: 'the Scripts module',
  },
  'mission-rapport-du-lundi': {
    statement: 'Produce on your own the summary of a fictional sales file: totals, best products, anomalies, result saved to a file.',
    availableWhen: 'the sed and awk lessons, then the Scripts module',
  },
};

/**
 * What each job needs beyond the terminal, in English, by path slug. Same order
 * as `beyond` in data/competencies.ts: reorder both lists together.
 */
export const BEYOND_EN: Record<string, string[]> = {
  data: [
    'An analysis language: Python (pandas) or R',
    'SQL, to query a database',
    'The basics of descriptive statistics',
  ],
};

function localizeCompetency(c: Competency, locale: Locale): Competency {
  const t = locale === 'en' ? COMPETENCIES_EN[c.id] : undefined;
  if (!t) return c;
  return {
    ...c,
    statement: t.statement,
    ...(c.practice ? { practice: t.practice ?? c.practice } : {}),
    ...(c.availableWhen ? { availableWhen: t.availableWhen ?? c.availableWhen } : {}),
  };
}

/** The shared Foundations, in the given language. */
export function foundationsIn(locale: Locale): Competency[] {
  return FOUNDATIONS.map((c) => localizeCompetency(c, locale));
}

/** The framework of one path in the given language, or undefined when it is not written yet. */
export function referentialIn(pathSlug: string, locale: Locale): CareerReferential | undefined {
  const ref = findReferential(pathSlug);
  if (!ref) return undefined;
  return {
    ...ref,
    competencies: ref.competencies.map((c) => localizeCompetency(c, locale)),
    beyond: locale === 'en' ? ref.beyond.map((b, i) => BEYOND_EN[pathSlug]?.[i] ?? b) : ref.beyond,
  };
}
