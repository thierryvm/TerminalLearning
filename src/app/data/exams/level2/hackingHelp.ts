/** Lessons to review and nudges of the ethical hacking épreuve: the idea, never the command. */
import type { TaskHelp } from '../exam';

export const HACKING_HELP: Record<string, TaskHelp> = {
  perimetre: {
    review: ['securite-offensive/methode-pentest'],
    hint: {
      fr: 'L’autorisation a deux listes. Une machine absente de la première ne se teste pas, même si elle répond.',
      en: 'The permission has two lists. A machine missing from the first one is not tested, even if it answers.',
    },
  },
  cache: {
    review: ['navigation/ls-la', 'fichiers/find'],
    hint: {
      fr: 'Un nom qui commence par un point reste invisible par défaut. Cherche ces noms-là dans tous les sous-dossiers à la fois.',
      en: 'A name that starts with a dot stays invisible by default. Search for such names in every subfolder at once.',
    },
  },
  proprietaire: {
    review: ['securite-offensive/chasse-aux-secrets', 'fichiers/find'],
    hint: {
      fr: 'La recherche de fichiers sait trier par compte propriétaire. Ouvre seulement celui qu’elle te donne.',
      en: 'The search for files can filter by owner account. Open only the one it gives you.',
    },
  },
  code: {
    review: ['lecture/grep', 'securite-offensive/chasse-aux-secrets'],
    hint: {
      fr: 'Tu connais la forme d’un drapeau. Cherche-la dans tous les fichiers du dossier d’un coup, au lieu de les ouvrir un par un.',
      en: 'You know the shape of a flag. Search for it in every file of the folder at once, instead of opening them one by one.',
    },
  },
  historique: {
    review: ['git/git-history', 'git/git-status-log'],
    hint: {
      fr: 'L’historique peut montrer le contenu de chaque commit, pas seulement son message. Une ligne retirée y figure toujours.',
      en: 'The history can show the content of each commit, not only its message. A removed line is still in it.',
    },
  },
  tri: {
    review: ['lecture/uniq', 'lecture/sort'],
    hint: {
      fr: 'Les lignes identiques doivent d’abord se toucher. Une option ne garde ensuite que celles qui n’apparaissent qu’une fois.',
      en: 'Identical lines must first touch each other. One option then keeps only those that appear once.',
    },
  },
  encode: {
    review: ['securite-offensive/encoder-hacher-chiffrer'],
    hint: {
      fr: 'Le nom du fichier dit quel encodage a servi. Il se défait sans aucun mot de passe.',
      en: 'The name of the file says which encoding was used. It is undone without any password.',
    },
  },
  web: {
    review: ['securite-offensive/web-ligne-de-commande', 'reseau/curl'],
    hint: {
      fr: 'Un petit fichier à la racine d’un site s’adresse aux moteurs de recherche. Il cite parfois ce qu’il voudrait cacher.',
      en: 'A small file at the root of a site speaks to search engines. It sometimes names what it would like to hide.',
    },
  },
  fermer: {
    review: ['permissions/security-permissions', 'permissions/chmod'],
    hint: {
      fr: 'Le propriétaire garde la lecture et l’écriture, le groupe et les autres n’ont plus rien.',
      en: 'The owner keeps read and write, the group and the others have nothing left.',
    },
  },
  depublier: {
    review: ['securite-offensive/web-ligne-de-commande', 'permissions/sudo'],
    hint: {
      fr: 'Le dossier du site appartient au serveur web : il te faut les droits d’administrateur. Redemande ensuite l’adresse pour prouver qu’elle ne répond plus.',
      en: 'The folder of the site belongs to the web server: you need administrator rights. Then ask for the address again to prove it no longer answers.',
    },
  },
  ignorer: {
    review: ['git/git-diff-gitignore', 'git/git-undo'],
    hint: {
      fr: 'Ignorer un fichier déjà suivi ne suffit pas : il faut d’abord le sortir du suivi sans l’effacer du disque, puis enregistrer les deux changements.',
      en: 'Ignoring a file already tracked is not enough: first take it out of tracking without erasing it from the disk, then record both changes.',
    },
  },
};
