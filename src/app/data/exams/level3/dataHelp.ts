/** Helps of the level 3 Data épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const DATA_LEVEL3_HELP: Record<string, TaskHelp> = {
  trous: {
    review: ['donnees/colonnes', 'lecture/grep'],
    hint: {
      fr: 'La colonne du montant est vide. Repère d’abord son numéro sur la ligne de titres : il change d’une épreuve à l’autre. Puis garde les lignes où cette colonne ne contient rien.',
      en: 'The amount column is empty. First find its number on the line of headings: it changes from one exam to the next. Then keep the lines where this column holds nothing.',
    },
  },
  propre: {
    review: ['donnees/remplacer'],
    hint: {
      fr: 'Un remplacement sur tout le texte, dont le résultat va dans un autre fichier. L’original reste ta seule preuve de ce que tu as reçu.',
      en: 'A replacement over the whole text, whose result goes into another file. The original remains your only proof of what you received.',
    },
  },
  chiffre: {
    review: ['donnees/calculer', 'donnees/colonnes'],
    hint: {
      fr: 'Relis bien le statut demandé et ce qu’on veut : un total ou une moyenne. Filtre d’abord sur la colonne du statut, calcule ensuite sur celle du montant.',
      en: 'Read carefully which status is asked for, and what is wanted: a total or an average. Filter on the status column first, then calculate on the amount column.',
    },
  },
  extremes: {
    review: ['donnees/mission-donnees', 'lecture/sort', 'lecture/head-tail', 'donnees/colonnes'],
    hint: {
      fr: 'Garde les ventes au bon statut, classe-les sur le montant comme des nombres et non comme des mots, puis prends trois lignes.',
      en: 'Keep the sales with the right status, order them on the amount as numbers and not as words, then take three lines.',
    },
  },
  rapport: {
    review: ['donnees/calculer', 'donnees/mission-donnees', 'donnees/colonnes'],
    hint: {
      fr: 'Pars du fichier corrigé. Garde le bon statut, puis additionne les montants par nom : un compteur pour chaque nom rencontré, affiché à la fin.',
      en: 'Start from the corrected file. Keep the right status, then add up the amounts by name: one counter for each name met, printed at the end.',
    },
  },
  script: {
    review: ['scripts/arguments', 'donnees/mission-donnees'],
    hint: {
      fr: 'Reprends les lignes qui ont fait le rapport, corrige la faute au passage, et remplace le nom du fichier par l’argument reçu. Relis ensuite ton script : l’argument y est-il encore ?',
      en: 'Take the lines that made the report, correct the mistake on the way, and replace the file name with the argument received. Then read your script again: is the argument still in it?',
    },
  },
  garde: {
    review: ['scripts/arguments', 'scripts/conditions'],
    hint: {
      fr: 'La garde vient en premier : le fichier reçu existe-t-il ? Sinon, un message et une sortie avec un code d’erreur. Essaie ton script avec un nom inventé, puis lis le code.',
      en: 'The guard comes first: does the file received exist? If not, a message and an exit with an error code. Try your script with an invented name, then read the code.',
    },
  },
};
