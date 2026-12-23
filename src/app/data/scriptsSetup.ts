/**
 * Starting states of the « Scripts et automatisation » lessons: the learner
 * stands in ~/atelier, a small folder of made-up files. The files the theory
 * uses are never the ones the exercise asks for.
 */
import type { TerminalEnv, TerminalState } from './commands/types';
import { withOwnFiles, type LessonSetup } from './lessonSetup';

export const WORKSHOP = 'atelier';

/** ~/atelier with its files, as the current folder. On Windows, this account may already run its own scripts. */
const workshop = (files: Record<string, string>, folder?: string): LessonSetup['apply'] => (state: TerminalState, env: TerminalEnv = 'linux') => {
  let next = withOwnFiles(state, env, files, WORKSHOP);
  if (folder) next = withOwnFiles(next, env, {}, `${WORKSHOP}/${folder}`);
  return { ...next, cwd: ['home', 'user', WORKSHOP], ...(env === 'windows' ? { executionPolicy: 'RemoteSigned' } : {}) };
};

const lesson = (files: Record<string, string>, note: string): LessonSetup => ({ apply: workshop(files), note });

export const decide = lesson(
  { 'journal.txt': '08:00 sauvegarde lancée\n08:02 erreur : disque plein' },
  'Vous êtes dans le dossier ~/atelier.',
);

/** boucles: the site's settings. One name holds a space, on purpose. */
export const CONF_FILES: Record<string, string> = {
  'base.conf': 'langue=fr', 'site test.conf': 'titre=La boulangerie', 'site.conf': 'port=8080',
};
export const repeat = lesson(
  { ...CONF_FILES, 'lundi.txt': 'réunion', 'mardi.txt': 'atelier' },
  'Vous êtes dans le dossier ~/atelier, avec trois fichiers de réglages.',
);

export const CONTRACT = 'Contrat no 12, signé le 3 mars';
/** The example script of the theory, already there: `salut`, that asks for a name. */
const GREETING: Record<'sh' | 'ps1', string> = {
  sh: 'if [ -z "$1" ]; then echo "Il manque un nom"; exit 1; fi\necho "Bonjour $1"',
  ps1: 'if (-not $args[0]) { "Il manque un nom"; exit 1 }\n"Bonjour $($args[0])"',
};
export const receive: LessonSetup = {
  apply: (state, env = 'linux') => {
    const ext = env === 'windows' ? 'ps1' : 'sh';
    return workshop({ 'contrat.txt': CONTRACT, [`salut.${ext}`]: GREETING[ext] }, 'archives')(state, env);
  },
  note: 'Vous êtes dans le dossier ~/atelier, avec un contrat, un dossier archives et le script salut de la théorie.',
};

/** renommer: each photo holds its own number, so that a photo lost on the way shows. */
export const PHOTOS = ['01', '02', '03', '04'];
export const photo = (n: string): string => `photo ${n}`;
export const rename = lesson(
  { ...Object.fromEntries(PHOTOS.map((n) => [`IMG_${n}.jpeg`, photo(n)])), 'note-1.txt': 'pain', 'note-2.txt': 'farine' },
  'Vous êtes dans le dossier ~/atelier, avec quatre photos à renommer.',
);

export const PUPILS = ['Lina', 'Noah', 'Adam Martin'];
export const NEWCOMERS = ['Zoé', 'Tom Petit'];
export const readList = lesson(
  { 'eleves.txt': PUPILS.join('\n'), 'nouveaux.txt': NEWCOMERS.join('\n'), 'courses.txt': 'pain\nhuile de noix' },
  'Vous êtes dans le dossier ~/atelier, avec deux listes de noms.',
);

/** mission-scripts: two files already have a copy, and the one of ventes.csv is older than the file. */
export const ACCOUNTS: Record<string, string> = {
  'achats mars.csv': 'mars;420', 'clients.csv': 'Lina;Liège', 'stock.csv': 'farine;12', 'ventes.csv': 'lundi;310\nmardi;295',
};
export const OLD_COPY = 'lundi;310';
export const accounts = lesson(
  { ...ACCOUNTS, 'clients.csv.bak': ACCOUNTS['clients.csv'], 'ventes.csv.bak': OLD_COPY },
  'Vous êtes dans le dossier ~/atelier, avec les tableaux de la comptable.',
);
