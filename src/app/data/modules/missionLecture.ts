/**
 * Mission of the module « Lecture de fichiers »: sum up a sales file without
 * being given a command. English in i18n/lessons/lecture-texte.ts.
 */
import type { Lesson } from '../curriculum';
import { printedError } from '../exerciseSteps';
import { salesTable, TEXT_FILES } from '../textSetup';
import { countedRows, fileLost, screenLines, showsAnyOrder, showsLines, sortedAsText } from './textChecks';

const SALES = TEXT_FILES['ventes.csv'];
/** Column `n` (from 0) without its title. */
const column = (n: number): string[] => SALES.slice(1).map((l) => l.split(',')[n]);
const RANKED = '4 Mons,3 Namur,2 Arlon,1 Bruges';
const TITLE_LEFT = 'La ligne de titre est encore là : elle fausserait les comptes. Commencez à la deuxième ligne.';
const NOT_RANKED = 'Les comptes sont bons. Il reste à les classer, du plus grand au plus petit.';
const NOT_TOGETHER = 'Une même ville revient sur plusieurs lignes : rapprochez les lignes identiques avant de compter.';
const AS_TEXT = 'Ces montants sont triés comme du texte : 9 passe avant 230. Demandez un tri par nombre.';

export const missionLecture: Lesson = {
  id: 'mission-lecture',
  title: 'Mission — Faire parler un fichier de ventes',
  description: 'Sans commande donnée : résumez un tableau CSV en quatre étapes',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, et personne ne vous donne la commande. On vous confie `documents/ventes.csv`, les ventes de novembre, avec trois questions : dans quelles villes vend-on, laquelle vend le plus souvent, et quelles sont les plus grosses ventes ? Pas de tableur : un terminal suffit.',
    },
    {
      type: 'info',
      content:
        'Une question se découpe en petits gestes : laisser le titre de côté, garder une colonne, rapprocher les lignes identiques, compter, classer, garder le haut de la liste. Vous connaissez une commande pour chacun, et `|` les met bout à bout.',
    },
    {
      type: 'tip',
      content:
        'Construisez la chaîne morceau par morceau : lancez la première commande, regardez, ajoutez `|` et la suivante, regardez encore. La flèche du haut rappelle la dernière commande pour la compléter.',
    },
  ],
  exercise: {
    instruction: 'Répondez aux questions de l\'équipe à partir de `documents/ventes.csv`. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: salesTable,
    steps: [
      {
        instruction: 'Avant tout, regardez comment le fichier est fait : affichez ses premières lignes.',
        hint: 'La deuxième leçon du module montre le début d\'un fichier.',
        check: (ctx) => screenLines(ctx)[0] === SALES[0] && screenLines(ctx).length > 1,
        warn: (ctx) => fileLost(ctx, 'ventes.csv'),
      },
      {
        instruction: 'Affichez la ville de chaque vente, sans la ligne de titre et sans les autres colonnes.',
        hint: 'Deux gestes : commencer à la deuxième ligne, puis garder une colonne.',
        hintByEnv: { windows: 'Deux gestes : sauter la première ligne, puis garder un morceau de chaque ligne. On compte à partir de 0.' },
        check: showsAnyOrder(...column(1)),
        warn: (ctx) => fileLost(ctx, 'ventes.csv') ?? (showsLines(...SALES.map((l) => l.split(',')[1]))(ctx) ? TITLE_LEFT : undefined),
      },
      {
        instruction: 'Quelle ville vend le plus souvent ? Affichez le nombre de ventes par ville, la première en tête.',
        hint: 'Reprenez votre commande et ajoutez la chaîne de la leçon sur les répétitions.',
        check: (ctx) => countedRows(ctx).join() === RANKED,
        warn: (ctx) => {
          const rows = countedRows(ctx);
          return fileLost(ctx, 'ventes.csv')
            ?? (rows.includes('1 ville') ? TITLE_LEFT : rows.length > 4 ? NOT_TOGETHER : rows.sort().join() === RANKED.split(',').sort().join() ? NOT_RANKED : undefined);
        },
      },
      {
        instruction: 'Quels sont les trois plus gros montants ? N\'affichez que ces trois nombres, le plus grand en premier.',
        hint: 'Une autre colonne, un tri fait pour les nombres, puis seulement le début du résultat.',
        check: showsLines('230', '120', '118'),
        warn: (ctx) => fileLost(ctx, 'ventes.csv') ?? (printedError(ctx.lines) && screenLines(ctx).join() === '230,120,118' ? TITLE_LEFT : sortedAsText(ctx, column(2)) ? AS_TEXT : undefined),
      },
    ],
    successMessage: 'Mission accomplie : Mons vend le plus souvent, mais la plus grosse vente, 230, vient de Namur. Vous venez de faire une petite analyse de données, sans tableur.',
  },
};
