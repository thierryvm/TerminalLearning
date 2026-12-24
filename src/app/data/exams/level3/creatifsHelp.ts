/** Helps of the level 3 Creatives épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const CREATIFS_LEVEL3_HELP: Record<string, TaskHelp> = {
  copie: {
    review: ['fichiers/cp', 'fichiers/mission-fichiers'],
    hint: {
      fr: 'La copie d’un dossier demande une option pour emporter aussi son contenu. Si tu as déjà renommé ou supprimé quelque chose, « Nouveau chantier » te rend un dossier intact.',
      en: 'Copying a folder needs an option to take its content along. If you have already renamed or deleted something, “New site” gives you an untouched folder.',
    },
  },
  menage: {
    review: ['fichiers/rm', 'fichiers/mission-fichiers'],
    hint: {
      fr: 'Affiche d’abord les fichiers qui portent cette fin de nom. Quand la liste est juste, garde le même motif pour les supprimer.',
      en: 'First display the files with that ending. When the list is right, keep the same pattern to delete them.',
    },
  },
  renommer: {
    review: ['scripts/renommer', 'scripts/boucles'],
    hint: {
      fr: 'Un tour par photo : retire l’ancienne fin du nom, puis ajoute le début et la nouvelle fin. Affiche les noms avant de renommer, et pense au nom qui contient un espace.',
      en: 'One turn per photo: remove the old ending from the name, then add the beginning and the new ending. Print the names before renaming, and mind the name that holds a space.',
    },
  },
  ranger: {
    review: ['fichiers/mv', 'fichiers/mission-fichiers'],
    hint: {
      fr: 'Crée les dossiers, puis déplace une série à la fois avec un motif : la série se lit encore au milieu du nouveau nom.',
      en: 'Create the folders, then move one series at a time with a pattern: the series can still be read in the middle of the new name.',
    },
  },
  liste: {
    review: ['redirection/redirection-sortie', 'fichiers/find'],
    hint: {
      fr: 'Relis le fichier obtenu : pas de titre de dossier, pas de ligne vide, pas le nom de la liste elle-même. Tu peux aussi l’écrire en plusieurs fois, dossier par dossier.',
      en: 'Read the resulting file again: no folder heading, no empty line, not the name of the list itself. You can also write it in several goes, folder by folder.',
    },
  },
  script: {
    review: ['scripts/arguments', 'scripts/renommer'],
    hint: {
      fr: 'Reprends ta boucle, mais dans le dossier reçu en argument. Le plus simple est d’y entrer d’abord : les noms n’ont alors plus de chemin devant eux.',
      en: 'Take your loop again, but in the folder received as an argument. The simplest is to go into it first: the names then have no path in front of them.',
    },
  },
  essai: {
    review: ['scripts/conditions', 'scripts/arguments'],
    hint: {
      fr: 'Le mot essai est le deuxième argument. Dans la boucle, une condition choisit : afficher le nouveau nom, ou renommer.',
      en: 'The word essai is the second argument. Inside the loop, a condition chooses: print the new name, or rename.',
    },
  },
};
