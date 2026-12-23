/** Lessons to review and nudges of the developer épreuve: the idea, never the command. */
import type { TaskHelp } from '../exam';

export const DEVELOPPEUR_HELP: Record<string, TaskHelp> = {
  commit: {
    review: ['git/git-add-commit', 'git/git-status-log'],
    hint: {
      fr: 'Prépare ce seul fichier, vérifie l’état du dépôt, puis enregistre.',
      en: 'Prepare that single file, check the state of the repository, then record.',
    },
  },
  historique: {
    review: ['git/git-history', 'git/git-diff-gitignore'],
    hint: {
      fr: 'L’historique peut se limiter à un seul fichier : il ne montre alors que les commits qui l’ont touché.',
      en: 'The history can be limited to a single file: it then shows only the commits that touched it.',
    },
  },
  annuler: {
    review: ['git/git-undo'],
    hint: {
      fr: 'Deux façons d’annuler existent : l’une efface des commits, l’autre en ajoute un qui fait l’inverse. Seule la seconde convient à un travail déjà partagé.',
      en: 'There are two ways to undo: one erases commits, the other adds one that does the opposite. Only the second suits work already shared.',
    },
  },
  secrets: {
    review: ['git/git-diff-gitignore', 'variables/dotenv'],
    hint: {
      fr: 'Un fichier du dépôt dit à Git quels noms ignorer. Il se partage comme les autres : il lui faut son propre commit.',
      en: 'One file of the repository tells Git which names to ignore. It is shared like the others: it needs a commit of its own.',
    },
  },
  reprise: {
    review: ['git/git-stash'],
    hint: {
      fr: 'Regarde la liste des travaux mis de côté dans ce dépôt, remets le dernier dans les fichiers, puis enregistre-le comme n’importe quelle modification.',
      en: 'Look at the list of work set aside in this repository, put the latest back into the files, then record it like any change.',
    },
  },
  fusion: {
    review: ['git/git-merge', 'git/git-branch'],
    hint: {
      fr: 'Place-toi d’abord sur la branche qui doit recevoir le travail, puis demande-lui d’intégrer l’autre.',
      en: 'First stand on the branch that must receive the work, then ask it to take in the other one.',
    },
  },
  conflit: {
    review: ['github-collaboration/conflicts'],
    hint: {
      fr: 'Git a laissé les deux versions dans le fichier, entre des marques. Le fichier final ne garde qu’un titre et aucune marque. Prépare-le, puis conclus la fusion.',
      en: 'Git left both versions in the file, between marks. The final file keeps a single title and no mark. Prepare it, then conclude the merge.',
    },
  },
  equipe: {
    review: ['github-collaboration/git-push-pull', 'github-collaboration/git-fetch-clone'],
    hint: {
      fr: 'Un envoi refusé veut dire que le serveur a un commit que tu n’as pas. Récupère d’abord, envoie ensuite, et ne force jamais.',
      en: 'A refused push means the server has a commit you do not have. Fetch first, send afterwards, and never force it.',
    },
  },
  partout: {
    review: ['donnees/remplacer'],
    hint: {
      fr: 'Le nom peut revenir plusieurs fois, même sur une seule ligne. Regarde le résultat à l’écran avant de changer le fichier, puis cherche s’il reste l’ancien nom.',
      en: 'The name may come back several times, even on one line. Look at the result on screen before changing the file, then search for any old name left.',
    },
  },
  port: {
    review: ['processus/ps', 'processus/kill'],
    hint: {
      fr: 'Chaque programme en cours a un numéro. Trouve la ligne du serveur oublié et arrête ce numéro, lui seul.',
      en: 'Every running program has a number. Find the line of the forgotten server and stop that number, and it alone.',
    },
  },
  raccourci: {
    review: ['personnaliser/raccourcis'],
    hint: {
      fr: 'Un raccourci tapé au clavier disparaît avec la fenêtre. Ajoute sa ligne à la fin du fichier que ton terminal lit à l’ouverture, sans écraser ce qui s’y trouve.',
      en: 'A shortcut typed at the keyboard disappears with the window. Add its line at the end of the file your terminal reads when it opens, without overwriting what is there.',
    },
  },
  serveur: {
    review: ['reseau/curl', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Demande cette adresse depuis le terminal, regarde la réponse, puis envoie-la dans le fichier au lieu de l’écran.',
      en: 'Ask for that address from the terminal, look at the answer, then send it into the file instead of the screen.',
    },
  },
};
