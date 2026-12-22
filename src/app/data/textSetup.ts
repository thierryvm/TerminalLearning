/**
 * Files of the lessons that sort, count, cut and compare text (module
 * « Lecture de fichiers »). Each lesson gets one file for its theory and
 * another for its exercise. Where cities are
 * ranked, alphabetical order (either way) is not the ranking: only a real count
 * passes. No accents: sort order then does not depend on the
 * language of the machine. Every person, price and address is made up.
 */
import type { FSNode, TerminalState } from './commands/types';
import { withNode } from './commands/gitTree';
import type { LessonSetup } from './lessonSetup';

export const TEXT_FILES = {
  'prenoms.txt': ['Nora', 'Adam', 'Lina', 'Adam', 'Victor'],
  'scores.txt': ['120', '9', '45', '300'],
  'courses.txt': ['pain', 'lait', 'beurre', 'pain', 'farine', 'lait'],
  'depenses.txt': ['45', '8', '120', '15', '230', '60'],
  'votes.txt': ['pizza', 'soupe', 'pizza', 'salade', 'soupe', 'pizza'],
  'visites.txt': ['Mons', 'Namur', 'Mons', 'Bruges', 'Namur', 'Mons', 'Arlon', 'Mons', 'Namur', 'Arlon'],
  'contacts.csv': ['nom,ville,email', 'Nora,Namur,nora@example.org', 'Adam,Mons,adam@example.org', 'Lina,Bruges,lina@example.org'],
  'stock.csv': ['article;rayon;quantite', 'lampe;maison;12', 'cahier;bureau;140', 'stylo;bureau;95', 'tasse;cuisine;30'],
  'lundi.txt': ['Adam', 'Lina', 'Nora'],
  'mardi.txt': ['Adam', 'Nora', 'Victor'],
  'config-avant.txt': ['port=8080', 'langue=fr', 'cache=oui', 'debug=non'],
  'config-apres.txt': ['port=8008', 'langue=fr', 'cache=oui', 'debug=non'],
  'config-copie.txt': ['port=8080', 'langue=fr', 'cache=oui', 'debug=non'],
  'ventes.csv': [
    'date,ville,montant', '2026-11-02,Mons,45', '2026-11-03,Namur,8', '2026-11-03,Mons,120', '2026-11-05,Arlon,9',
    '2026-11-06,Mons,15', '2026-11-09,Namur,230', '2026-11-10,Bruges,45', '2026-11-12,Arlon,118', '2026-11-13,Mons,6',
    '2026-11-16,Namur,30',
  ],
} as const satisfies Record<string, readonly string[]>;

export type TextFile = keyof typeof TEXT_FILES;

const node = (content: string): FSNode => ({
  type: 'file', content, permissions: '-rw-r--r--', owner: 'user', group: 'user', size: content.length,
});

const withFiles = (...names: TextFile[]) => (s: TerminalState): TerminalState => ({
  ...s,
  root: names.reduce((root, name) => withNode(root, ['home', 'user', 'Documents', name], node(TEXT_FILES[name].join('\n'))), s.root),
});

export const listsToSort: LessonSetup = {
  apply: withFiles('prenoms.txt', 'scores.txt', 'courses.txt', 'depenses.txt'),
  note: 'Quatre listes en désordre dans Documents : prenoms.txt, scores.txt, courses.txt et depenses.txt.',
};

export const listsToCount: LessonSetup = {
  apply: withFiles('votes.txt', 'visites.txt'),
  note: 'Deux listes avec des répétitions dans Documents : votes.txt et visites.txt.',
};

export const tablesToCut: LessonSetup = {
  apply: withFiles('contacts.csv', 'stock.csv'),
  note: 'Deux tableaux dans Documents : contacts.csv et stock.csv.',
};

export const filesToCompare: LessonSetup = {
  apply: withFiles('lundi.txt', 'mardi.txt', 'config-avant.txt', 'config-apres.txt', 'config-copie.txt'),
  note: 'Dans Documents : deux listes de présence (lundi.txt, mardi.txt) et trois fichiers de réglages (config-avant.txt, config-apres.txt, config-copie.txt).',
};

export const salesTable: LessonSetup = {
  apply: withFiles('ventes.csv'),
  note: 'Le fichier du mois est arrivé : Documents/ventes.csv.',
};
