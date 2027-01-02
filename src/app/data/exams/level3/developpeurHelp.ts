/** Helps of the level 3 Developer épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const DEVELOPPEUR_LEVEL3_HELP: Record<string, TaskHelp> = {
  jour: {
    review: ['github-collaboration/git-fetch-clone', 'github-collaboration/conflicts'],
    hint: {
      fr: 'Va d’abord chercher ce que le serveur a de nouveau, puis fusionne sa branche main dans la tienne. Git te montrera les deux versions du fichier : écris celle qui réunit ce qu’on te demande.',
      en: 'First fetch what is new on the server, then merge its main branch into yours. Git will show you both versions of the file: write the one that brings together what is asked.',
    },
  },
  fonction: {
    review: ['donnees/remplacer', 'scripts/boucles', 'git/git-add-commit'],
    hint: {
      fr: 'Affiche d’abord les fichiers qui contiennent l’ancien texte, puis compare la liste avec la demande : un dossier et un type de fichier restent intacts. Relis les différences avant d’enregistrer.',
      en: 'First list the files that hold the old text, then compare the list with the request: one folder and one kind of file stay untouched. Read the differences before recording.',
    },
  },
  controle: {
    review: ['scripts/conditions', 'scripts/arguments', 'lecture/grep'],
    hint: {
      fr: 'La recherche sait descendre dans les sous-dossiers et se limiter à un type de fichier. Garde son résultat, puis choisis le code de retour selon qu’il est vide ou non.',
      en: 'The search can go down into subfolders and keep to one kind of file. Keep its result, then choose the exit code depending on whether it is empty or not.',
    },
  },
  workflow: {
    review: ['github-collaboration/github-actions', 'donnees/remplacer'],
    hint: {
      fr: 'GitHub ne lit les workflows que dans un dossier précis, dont le nom commence par un point. Deux lignes de l’exemple changent : l’événement qui le lance, et la commande de la dernière étape.',
      en: 'GitHub reads workflows only in one precise folder, whose name starts with a dot. Two lines of the example change: the event that starts it, and the command of the last step.',
    },
  },
  secrets: {
    review: ['variables/dotenv', 'git/git-diff-gitignore'],
    hint: {
      fr: 'Le fichier qui dit à Git quoi ignorer existe déjà : ajoute une ligne sans effacer les autres. Pour l’exemple, garde le signe égal et ce qui est à sa gauche.',
      en: 'The file that tells Git what to ignore already exists: add a line without erasing the others. For the example, keep the equals sign and what is on its left.',
    },
  },
  relecture: {
    review: ['verifier/ia-dev-valider', 'ia-dev/ia-dev-securite'],
    hint: {
      fr: 'Lis chaque ligne en te demandant ce qui reste si elle se trompe. Regarde de près les noms de variables, les adresses inconnues et tout ce qui touche à .env ou à main.',
      en: 'Read each line asking yourself what is left if it goes wrong. Look closely at variable names, unknown addresses and anything that touches .env or main.',
    },
  },
  publier: {
    review: ['github-collaboration/git-push-pull', 'github-collaboration/pull-requests'],
    hint: {
      fr: 'Vérifie que l’état du dépôt est propre et que tu es sur ta branche. Le premier envoi d’une branche demande de dire où elle va.',
      en: 'Check that the state of the repository is clean and that you are on your branch. The first push of a branch needs to be told where it goes.',
    },
  },
  description: {
    review: ['github-collaboration/pull-requests', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Un fichier de texte ordinaire suffit. Écris la première ligne, puis ajoute les autres sans l’effacer.',
      en: 'An ordinary text file is enough. Write the first line, then add the others without erasing it.',
    },
  },
};
