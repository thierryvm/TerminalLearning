/**
 * Starting states of the « Données & calculs » lessons: the learner stands in
 * ~/boutique, with made-up tables. The files the theory uses are never the
 * ones the exercise asks for. Amounts are whole numbers: a French Windows
 * shows decimals with a comma, and an English one with a dot.
 */
import type { TerminalEnv, TerminalState } from './commands/types';
import { withOwnFiles, type LessonSetup } from './lessonSetup';

export const SHOP = 'boutique';

const lesson = (files: Record<string, string[]>, note: string): LessonSetup => ({
  apply: (state: TerminalState, env: TerminalEnv = 'linux') => ({
    ...withOwnFiles(state, env, Object.fromEntries(Object.entries(files).map(([name, lines]) => [name, lines.join('\n')])), SHOP),
    cwd: ['home', 'user', SHOP],
  }),
  note,
});

export const SITE = [
  '# réglages de la boutique',
  'adresse=http://boutique.test',
  'images=http://boutique.test/img',
  'secours=http://miroir.test http://copie.test',
  'port=8080',
];
export const replaceText = lesson(
  { 'menu.txt': ['soupe 6 euros', 'tarte 5 euros', 'jus 2 euros, eau 2 euros'], 'site.conf': SITE },
  'Vous êtes dans le dossier ~/boutique, avec un menu et les réglages d\'un site.',
);

export const ORDERS = [
  'numero;client;ville;montant',
  '101;Durand;Liège;250',
  '102;Petit;Namur;80',
  '103;Lopez;Liège;45',
  '104;Martin;Mons;120',
  '105;Adam;Liège;900',
  '106;Roy;Namur;300',
];
export const columns = lesson(
  { 'stock.csv': ['produit;rayon;quantite', 'farine;epicerie;12', 'savon;hygiene;40', 'huile;epicerie;7'], 'factures.csv': ORDERS },
  'Vous êtes dans le dossier ~/boutique, avec un stock et des factures.',
);

export const SALES = [
  'date;vendeur;ville;montant',
  '2026-03-02;Lina;Liège;120',
  '2026-03-02;Noah;Namur;75',
  '2026-03-03;Lina;Liège;60',
  '2026-03-03;Sacha;Namur;200',
  '2026-03-04;Noah;Liège;45',
];
export const compute = lesson(
  { 'trajets.csv': ['jour;chauffeur;km', 'lundi;Ana;120', 'lundi;Bruno;80', 'mardi;Ana;190', 'mercredi;Bruno;10'], 'ventes.csv': SALES },
  'Vous êtes dans le dossier ~/boutique, avec des trajets et des ventes.',
);

/** mission-donnees: one till writes « Liege », and two sales of the week were cancelled. */
export const WEEK_10 = [
  'date;vendeur;ville;montant;statut',
  '2026-03-02;Lina;Liège;120;payee',
  '2026-03-02;Noah;Namur;95;payee',
  '2026-03-03;Lina;Liege;60;payee',
  '2026-03-03;Sacha;Namur;200;annulee',
  '2026-03-04;Noah;Liège;45;payee',
  '2026-03-05;Sacha;Mons;310;payee',
  '2026-03-05;Lina;Liege;90;annulee',
  '2026-03-06;Noah;Namur;150;payee',
];
export const WEEK_11 = [
  'date;vendeur;ville;montant;statut',
  '2026-03-09;Sacha;Mons;80;payee',
  '2026-03-10;Lina;Liege;210;payee',
  '2026-03-11;Noah;Liège;40;payee',
  '2026-03-12;Noah;Namur;130;payee',
  '2026-03-13;Sacha;Mons;500;annulee',
];
export const weeks = lesson(
  { 'ventes-s10.csv': WEEK_10, 'ventes-s11.csv': WEEK_11 },
  'Vous êtes dans le dossier ~/boutique, avec les ventes de deux semaines.',
);

/** donnees/python: two clients have the separator inside their name, and the program has two mistakes. */
export const CLIENTS = [
  'client;ville;montant',
  '"Petit; Anne";Namur;80',
  'Durand;Liège;250',
  '"Roy; Marc";Namur;300',
  'Lopez;Liège;45',
];
export const TOTAL_PY = [
  'import csv',
  '',
  'total = 0',
  'with open("commandes.csv", encoding="utf-8") as source:',
  '    for ligne in csv.DictReader(source, delimiter=","):',
  '        total = total + ligne["montant"]',
  '',
  'print("Total :", total)',
];
export const PIECES_PY = [
  'import csv',
  '',
  'somme = 0',
  'with open("stock.csv", encoding="utf-8") as source:',
  '    for ligne in csv.DictReader(source, delimiter=";"):',
  '        print(ligne["produit"])',
  '        somme = somme + int(ligne["quantite"])',
  '',
  'print("Somme :", somme)',
];
export const programs = lesson(
  { 'stock.csv': ['produit;quantite', '"vis; acier";40', 'clous;12'], 'pieces.py': PIECES_PY, 'commandes.csv': CLIENTS, 'total.py': TOTAL_PY },
  'Vous êtes dans le dossier ~/boutique, avec deux tableaux et deux programmes Python.',
);
