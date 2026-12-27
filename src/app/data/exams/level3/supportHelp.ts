/** Helps of the level 3 Support épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const SUPPORT_LEVEL3_HELP: Record<string, TaskHelp> = {
  fiche: {
    review: ['depannage/fiche-du-poste'],
    hint: {
      fr: 'Trois questions, trois lectures. La durée se compte en jours entiers, sans les heures. La mémoire demandée est le total, pas ce qui reste libre.',
      en: 'Three questions, three readings. The duration counts in whole days, without the hours. The memory asked for is the total, not what is left free.',
    },
  },
  ralentit: {
    review: ['processus/ps', 'processus/top', 'processus/kill'],
    hint: {
      fr: 'Regarde les deux colonnes, processeur et mémoire : un seul programme dépasse largement les autres dans l’une des deux. Son numéro suffit pour l’arrêter, lui seul.',
      en: 'Look at both columns, processor and memory: a single program is far above the others in one of them. Its number is enough to stop it, and it alone.',
    },
  },
  disque: {
    review: ['fichiers/espace-disque', 'fichiers/rm', 'depannage/mission-poste'],
    hint: {
      fr: 'Le plus gros fichier n’est pas forcément celui dont on peut se passer. Une copie en cours, ou pas encore vérifiée, ne compte pas comme une copie.',
      en: 'The biggest file is not always the one you can do without. A copy still running, or not checked yet, does not count as a copy.',
    },
  },
  service: {
    review: ['depannage/services'],
    hint: {
      fr: 'Pars de ce que la personne ne peut plus faire, puis cherche parmi les services arrêtés celui qui s’en occupe. Tourner maintenant et démarrer avec la machine sont deux réglages différents.',
      en: 'Start from what the person can no longer do, then look among the stopped services for the one in charge. Running now and starting with the machine are two different settings.',
    },
  },
  panne: {
    review: ['lecture/grep', 'journaux/lire-un-journal', 'lecture/head-tail', 'lecture/cut'],
    hint: {
      fr: 'Le journal mélange plusieurs programmes. Garde seulement les lignes du service que tu as trouvé : elles sont dans l’ordre de la matinée, et la dernière est celle qui compte.',
      en: 'The log mixes several programs. Keep only the lines of the service you found: they follow the order of the morning, and the last one is the one that matters.',
    },
  },
  script: {
    review: ['scripts/lire-une-liste', 'scripts/conditions', 'scripts/arguments'],
    hint: {
      fr: 'Pour chaque nom de la liste, une question : ce fichier existe-t-il dans le dossier reçu ? Retiens dans une variable qu’il en manque au moins un : elle dira à la fin s’il faut écrire complet.',
      en: 'For each name on the list, one question: does this file exist in the folder received? Remember in a variable that at least one is missing: in the end it tells whether to write complet.',
    },
  },
  'compte-rendu': {
    review: ['depannage/mission-poste'],
    hint: {
      fr: 'Une phrase par problème : la cause, puis ce que tu as fait. Nomme le programme et les fichiers disparus : la personne pourrait les chercher.',
      en: 'One sentence per problem: the cause, then what you did. Name the program and the files that are gone: the person might look for them.',
    },
  },
};
