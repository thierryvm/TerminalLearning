/** Helps of the level 3 Admin épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const ADMIN_LEVEL3_HELP: Record<string, TaskHelp> = {
  disque: {
    review: ['fichiers/espace-disque', 'fichiers/rm', 'permissions/sudo', 'lecture/head-tail'],
    hint: {
      fr: 'Mesure chaque dossier avant d’en ouvrir un. Les noms contiennent la date : rangés par ordre alphabétique, ils sont aussi rangés du plus ancien au plus récent.',
      en: 'Measure each folder before opening one. The names hold the date: in alphabetical order, they also go from the oldest to the most recent.',
    },
  },
  service: {
    review: ['depannage/services', 'journaux/lire-un-journal'],
    hint: {
      fr: 'Le service dit lui-même ce qui le bloque : lis son état, puis son journal. Le message donne un fichier et un numéro de ligne ; la faute est parfois juste au-dessus.',
      en: 'The service itself says what blocks it: read its state, then its log. The message gives a file and a line number; the mistake is sometimes just above.',
    },
  },
  reglage: {
    review: ['administrer/editeur-nano', 'administrer/editeur-vim', 'donnees/remplacer'],
    hint: {
      fr: 'Un fichier du système s’ouvre avec les droits d’administrateur, sinon il refuse de s’enregistrer. Change le nombre, garde la lettre et le point-virgule.',
      en: 'A system file opens with administrator rights, otherwise it refuses to be saved. Change the number, keep the letter and the semicolon.',
    },
  },
  paquets: {
    review: ['administrer/paquets'],
    hint: {
      fr: 'Tant que la liste n’est pas rafraîchie, le serveur ignore ce qui l’attend. Rafraîchir, mettre à jour, installer : trois gestes différents.',
      en: 'Until the list is refreshed, the server does not know what is waiting. Refresh, update, install: three different gestures.',
    },
  },
  arrivee: {
    review: ['administrer/comptes', 'administrer/groupes'],
    hint: {
      fr: 'Un compte, puis son groupe : deux gestes. Pour le second, une option ajoute et une autre remplace tout ; vérifie ensuite à quels groupes il appartient.',
      en: 'An account, then its group: two gestures. For the second one, one option adds and another replaces everything; then check which groups it belongs to.',
    },
  },
  depart: {
    review: ['administrer/comptes'],
    hint: {
      fr: 'Verrouiller n’est pas supprimer. L’état du mot de passe se lit ensuite d’une seule lettre.',
      en: 'Locking is not deleting. The state of the password then reads in a single letter.',
    },
  },
  dossier: {
    review: ['administrer/groupes', 'permissions/chown', 'permissions/chmod'],
    hint: {
      fr: 'Deux réglages : à quel groupe appartient le dossier, puis ce que peuvent le propriétaire, le groupe et les autres.',
      en: 'Two settings: which group the folder belongs to, then what the owner, the group and the others can do.',
    },
  },
  ssh: {
    review: ['securite-offensive/durcir-une-machine', 'administrer/editeur-nano'],
    hint: {
      fr: 'Deux réglages à changer, un troisième à laisser ouvert. Une ligne qui commence par # ne compte pas, et la première valeur lue l’emporte.',
      en: 'Two settings to change, a third one to leave open. A line that starts with # does not count, and the first value read wins.',
    },
  },
  script: {
    review: ['scripts/arguments', 'scripts/lire-une-liste', 'scripts/mission-scripts'],
    hint: {
      fr: 'Commence par refuser : pas de liste, pas de travail. Ensuite, lis la liste ligne par ligne et retiens dans une variable qu’il manque quelque chose : elle devient le code de retour.',
      en: 'Start by refusing: no list, no work. Then read the list line by line and remember in a variable that something is missing: it becomes the return code.',
    },
  },
  chiffre: {
    review: ['donnees/colonnes', 'donnees/calculer'],
    hint: {
      fr: 'Deux conditions sur la même ligne, la page et le code, puis une addition sur la dernière colonne. Le total ne s’affiche qu’à la fin.',
      en: 'Two conditions on the same line, the page and the code, then an addition over the last column. The total only shows at the end.',
    },
  },
  trace: {
    review: ['journaux/lire-un-journal', 'administrer/mission-systeme', 'lecture/cut'],
    hint: {
      fr: 'Tes propres essais de ce matin sont aussi dans le journal : c’est la première chute de la nuit qui compte, pas les suivantes. Une phrase courte par ligne suffit.',
      en: 'Your own attempts of this morning are in the log too: it is the first fall of the night that counts, not the next ones. One short sentence per line is enough.',
    },
  },
};
