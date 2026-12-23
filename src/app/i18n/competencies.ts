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
import { REFERENTIALS_BEYOND_EN, REFERENTIALS_EN } from './referentials';

const fr = {
  title: 'Ce que ce parcours valide',
  intro:
    'Chaque parcours est un référentiel de compétences en trois niveaux. Chaque niveau se valide par une épreuve pratique dans le simulateur : sans qu’on te donne les commandes, sur des données fictives tirées au hasard, notée sur le résultat obtenu. Les compétences citent l’objectif public qui les reconnaît, quand il existe.',
  promise: 'La promesse : ta maîtrise du terminal pour ce métier, vérifiée par des épreuves. Pas un diplôme, ni une garantie d’emploi.',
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
  notInExam: 'Enseignée, pas évaluée par l’épreuve',
  takeExam: (level: number) => `Passer l’épreuve du niveau ${level}`,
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
    'Each path is a framework of competencies in three levels. Each level is validated by a practical exam in the simulator: without being given the commands, on fictional data drawn at random, marked on the result you obtain. The competencies cite the public objective that recognises them, when there is one.',
  promise: 'The promise: your command of the terminal for this job, checked by exams. Not a diploma, nor a job guarantee.',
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
  notInExam: 'Taught, not checked by the exam',
  takeExam: (level: number) => `Take the level ${level} exam`,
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
  ...REFERENTIALS_EN,
  'se-reperer': {
    statement: 'Know where you are and move between folders, with absolute and relative paths.',
  },
  'lire-une-commande': {
    statement: 'Read a command (name, options, arguments) and find its help without leaving the terminal.',
  },
  'gerer-ses-fichiers': {
    statement: 'Create, copy, move, rename, find and delete files and folders without losing anything.',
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
  'versionner-proprement': {
    statement: 'Save your work in short, readable commits: see what changed, choose what goes in, write a message that says why.',
    practice: 'A clean history is what a team reads first when something breaks.',
  },
  'lire-l-historique': {
    statement: 'Find in the history who changed what and when, and compare two versions of a file.',
    practice: 'Understanding where a bug comes from almost always starts with the history.',
  },
  'annuler-sans-perdre': {
    statement: "Undo a change or a commit without losing other people's work, by choosing the right command.",
    practice: 'Everyone makes mistakes; a developer knows how to go back without damaging the repository.',
  },
  'brancher-fusionner': {
    statement: 'Work on a branch, switch from one branch to another and merge your work.',
    practice: 'Each feature lives on its own branch until it is reviewed: that is the rule in almost every team.',
  },
  'mettre-de-cote': {
    statement: 'Set work in progress aside to handle an emergency, then pick it up again.',
    practice: 'An urgent fix always lands in the middle of something else.',
  },
  'corriger-partout': {
    statement: 'Replace a value everywhere in a configuration file, check the result, and know how to go back.',
    practice: 'An address or a version number often changes in ten places at once.',
  },
  'regler-son-terminal': {
    statement: 'Create your own shortcuts and prompt, choose a theme, and keep them in the right configuration file.',
    practice: 'A terminal set up once saves time every day, and the prompt always says where you are.',
  },
  'proteger-ses-secrets': {
    statement: 'Keep secrets and generated files out of the repository with .gitignore and a .env file.',
    practice: 'An API key pushed to a public repository is exploited within minutes.',
  },
  'synchroniser-avec-l-equipe': {
    statement: "Link your repository to a remote one, fetch other people's work and publish your own.",
    practice: "A team's code lives on a shared server, not on a single computer.",
  },
  'resoudre-un-conflit': {
    statement: 'Resolve a merge conflict by reading both versions, then finish the merge.',
    practice: 'Two people touching the same file happens every day.',
  },
  'liberer-un-port': {
    statement: 'Spot a forgotten local server in the process list, then stop it to free its port.',
  },
  'dialoguer-avec-un-serveur': {
    statement: 'Query an API from the command line and connect to a server with an SSH key.',
    practice: 'Before blaming the code, check what the server really answers.',
  },
  'faire-tourner-les-tests': {
    statement: 'Set up a GitHub Actions workflow that runs the tests on every Pull Request.',
    practice: 'A team merges what its tests have checked, not what it is promised.',
  },
  'proposer-une-pull-request': {
    statement: 'Prepare a contribution that is easy to review: up-to-date branch, clean commits, Pull Request description.',
    practice: 'A clear Pull Request is reviewed quickly and merged even faster.',
  },
  'corriger-un-fichier-sur-un-serveur': {
    statement: 'Change a line of a file with nano or vim, without a graphical interface, and leave the editor without losing anything.',
    practice: 'The day Git opens vim for a commit message, or when the server has nothing else.',
  },
  'automatiser-une-tache': {
    statement: 'Write a small script that chains commands and make it executable.',
  },
  'relire-le-code-de-l-ia': {
    statement: 'Review and check what an AI assistant suggests before accepting it: commands, secrets, side effects.',
    practice: 'AI writes fast; the developer stays responsible for what goes to production.',
  },
  'mission-livrer-une-fonctionnalite': {
    statement: 'Deliver a feature end to end on your own: branch, clean commits, protected secrets, resolved conflict, check script, contribution ready for review.',
    practice: "It is a junior developer's typical day in a team.",
  },
  'explorer-un-gros-fichier': {
    statement: 'Explore a data file too big for a spreadsheet: number of lines, header, first and last lines.',
  },
  'filtrer-des-lignes': {
    statement: 'Keep or discard the lines that match a pattern, and count them.',
  },
  'extraire-des-colonnes': {
    statement: 'Extract a column from a CSV file, without its title line.',
  },
  'trier-compter-frequences': {
    statement: 'Sort values (text or numbers), remove duplicates and bring out the most frequent values.',
  },
  'comparer-deux-exports': {
    statement: 'Compare two exports of the same dataset and read what changed.',
    practice: 'Check that a processing step or a new extraction changed nothing unexpected before publishing a figure.',
  },
  'trouver-ses-donnees': {
    statement: 'Find all the data files of a project and run a command on each one.',
    availableWhen: 'the lesson on xargs, which runs a command on each file found',
  },
  'archiver-un-jeu': {
    statement: 'Compress and decompress a dataset (tar.gz, zip).',
  },
  'transformer-des-champs': {
    statement: 'Replace text and compute on columns (sum, average) without opening a spreadsheet.',
  },
  'relire-un-programme-python': {
    statement: 'Run a small Python program, read its error message and correct the faulty line.',
    practice: 'Many analyses arrive as a program written by someone else: you have to know how to run it and understand why it stops.',
  },
  'rejouer-une-analyse': {
    statement: 'Write a script that replays a complete analysis on a new file, with an argument and a return code.',
  },
  'mission-rapport-du-lundi': {
    statement: 'Produce on your own the summary of a fictional sales file: totals, biggest sales, anomalies, result saved to a file.',
  },
  'cadrer-un-test': {
    statement: 'Frame a penetration test: written permission, scope, stages, and a timestamped log of every move.',
    practice: 'Without written permission, a penetration test is a crime; without a log, nothing proves what the tester did.',
  },
  'reconnaitre-un-systeme': {
    statement: 'Run reconnaissance on an unknown machine: which account, which groups, which system, which hidden files, which processes.',
    practice: 'The first step of any penetration test: know where you are before touching anything.',
  },
  'chasser-les-fichiers': {
    statement: 'Find files by name, size, owner or permissions, hidden files included.',
  },
  'reperer-droits-dangereux': {
    statement: 'Spot a file that anyone can read or modify, explain why it is a flaw, then close it.',
    practice: 'Permissions that are too open are one of the most common ways into a Linux server.',
  },
  'traquer-les-secrets': {
    statement: 'Find a leaking secret (.env file, shell history, Git history), then remove it.',
    practice: 'A password forgotten in plain text is often all an attacker needs: you have to find it before they do.',
  },
  'trier-le-butin': {
    statement: 'Isolate the useful line in a large amount of data and keep your findings in a file.',
  },
  'encoder-n-est-pas-chiffrer': {
    statement: 'Tell encoding, hashing and encryption apart, and decode a base64 text.',
    practice: 'A secret "hidden" in base64 can be read in one command: testers need to know it, and so do developers.',
  },
  'interroger-un-service-web': {
    statement: 'Query a web server from the command line and read its headers.',
    practice: "A server's headers often give away its software and version: useful to the attacker and the defender alike.",
  },
  'elever-ses-privileges': {
    statement: 'Spot and prove a privilege escalation (sudo too wide, writable scheduled task, forgotten SSH key), then fix it.',
    practice: 'Going from a plain account to administrator is the heart of a penetration test, and the first thing to prevent in defence.',
  },
  'lire-un-script-inconnu': {
    statement: 'Read a script written by someone else, spot the mistake that opens a door, and repeat a check over a whole list.',
  },
  'durcir-une-machine': {
    statement: 'Harden a machine: read the setting in force, fix it, check it (SSH access, firewall), without cutting off your own access.',
    practice: 'A tester who can repair what they find is worth two testers: the client expects the fix, not only the finding.',
  },
  'auditer-le-reseau': {
    statement: 'Lead a small network audit: exposed port, server that does not show the right fingerprint, sender that is not allowed, then close what can be closed.',
    practice: 'This is the first morning of a real mission: look at what the machine shows before searching further.',
  },
  'suivre-les-traces': {
    statement: 'Find the traces of an attack in the logs: logins, brute force, pages visited, and seal the evidence.',
    practice: 'Knowing what the defender sees lets you tell them how to detect the next attack.',
  },
  'rediger-le-rapport': {
    statement: 'Write a report: scope, findings ranked by severity, proof, fix, retest, without leaking a secret in it.',
    practice: 'The report is all that remains of a penetration test: it is what the client pays for and what the recruiter reads.',
  },
  'mission-serveur-pme': {
    statement: "Run on your own an authorised test on a small business's fictional server: capture the flags, fix every flaw, write the report (scope, findings, severity, fixes).",
    practice: 'A penetration test is only worth its report: what was found, how serious it is and how to fix it.',
  },
};

/**
 * What each job needs beyond the terminal, in English, by path slug. Same order
 * as `beyond` in data/competencies.ts: reorder both lists together.
 */
export const BEYOND_EN: Record<string, string[]> = {
  ...REFERENTIALS_BEYOND_EN,
  developpeur: [
    'A programming language: JavaScript/TypeScript or Python to start with',
    'Writing automated tests in your language',
    'Code review in a team (Pull Request review)',
  ],
  data: [
    'An analysis language: Python (pandas) or R',
    'SQL, to query a database',
    'The basics of descriptive statistics',
  ],
  'hacking-ethique': [
    'Networking: TCP/IP, ports and protocols, before scanning tools such as nmap',
    "The web and its vulnerabilities (OWASP Top 10), for example on PortSwigger's Web Security Academy",
    'Attack tools (nmap, Burp Suite, Metasploit), only on legal labs: TryHackMe, Hack The Box, Root-Me',
    'A language for scripts that automate: Python or advanced bash',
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
