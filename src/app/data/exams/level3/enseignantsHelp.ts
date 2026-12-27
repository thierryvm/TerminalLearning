/** Helps of the level 3 Teachers épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const ENSEIGNANTS_LEVEL3_HELP: Record<string, TaskHelp> = {
  absents: {
    review: ['lecture/diff', 'navigation/ls', 'lecture/sort', 'lecture/cut'],
    hint: {
      fr: 'Tu as deux listes : les élèves, et les fichiers rendus. Mets-les dans le même ordre avant de les comparer. Avec une dizaine de noms, l’œil peut aussi vérifier.',
      en: 'You have two lists: the pupils, and the files handed in. Put them in the same order before comparing them. With about ten names, your eyes can check too.',
    },
  },
  incompletes: {
    review: ['lecture/grep', 'scripts/conditions'],
    hint: {
      fr: 'Chercher un mot dit où il est. Ici, tu veux les fichiers où il n’est pas : une option le fait, ou bien compare la liste de ceux qui l’ont avec la liste complète.',
      en: 'Searching for a word tells where it is. Here you want the files where it is not: one option does it, or compare the list of those that have it with the full list.',
    },
  },
  jumelles: {
    review: ['lecture/cat', 'lecture/uniq'],
    hint: {
      fr: 'Chaque copie a une ligne d’observation. Affiche ces lignes pour toutes les copies : une seule revient deux fois. Cherche ensuite dans quels fichiers elle se trouve.',
      en: 'Each paper has an observation line. Display those lines for all the papers: only one comes back twice. Then look for the files it is in.',
    },
  },
  ranger: {
    review: ['fichiers/mv', 'fichiers/mission-fichiers'],
    hint: {
      fr: 'Cherche d’abord quelles copies appartiennent à un groupe, puis déplace celles-là. Un groupe après l’autre, en vérifiant ce qui reste dans copies/.',
      en: 'First look for the papers that belong to one group, then move those. One group after another, checking what is left in copies/.',
    },
  },
  consignes: {
    review: ['fichiers/cp', 'scripts/boucles'],
    hint: {
      fr: 'Une copie par dossier. Copier n’est pas déplacer : le premier fichier doit encore être là après la troisième copie.',
      en: 'One copy per folder. Copying is not moving: the first file must still be there after the third copy.',
    },
  },
  script: {
    review: ['scripts/boucles', 'scripts/conditions', 'variables/scripts'],
    hint: {
      fr: 'Un tour de boucle par fichier du dossier, et dans la boucle un choix : le mot est-il dans ce fichier ? N’écris aucun nom d’élève dans le script, il doit marcher pour les suivants.',
      en: 'One turn of the loop per file of the folder, and inside the loop a choice: is the word in this file? Write no pupil’s name in the script, it must work for the next ones.',
    },
  },
};
