/** Lessons to review and nudges of the cybersecurity épreuve: the idea, never the command. */
import type { TaskHelp } from '../exam';

export const CYBER_HELP: Record<string, TaskHelp> = {
  machine: {
    review: ['securite-offensive/reconnaissance', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Le système sait se présenter : son nom, son noyau, sa version. La seconde réponse doit s’ajouter à la première, pas la remplacer.',
      en: 'The system can introduce itself: its name, its kernel, its version. The second answer must be added to the first, not replace it.',
    },
  },
  caches: {
    review: ['navigation/ls-la', 'lecture/grep'],
    hint: {
      fr: 'Un fichier caché a un nom qui commence par un point. Une option les affiche ; il reste à ne garder que ceux-là.',
      en: 'A hidden file has a name that starts with a dot. One option shows them; then keep only those.',
    },
  },
  partage: {
    review: ['permissions/comprendre-permissions', 'permissions/chmod'],
    hint: {
      fr: 'Lis les trois derniers caractères des droits : ce sont ceux des autres. Retire une seule lettre, plutôt que de redonner tous les droits en chiffres.',
      en: 'Read the last three characters of the rights: they are those of the others. Take away a single letter, rather than giving all the rights again as digits.',
    },
  },
  suid: {
    review: ['permissions/suid-sgid-sticky'],
    hint: {
      fr: 'Ce droit se voit à la lettre s à la place du x du propriétaire. Trois programmes l’ont, deux sont dans la liste.',
      en: 'This right shows as the letter s in place of the owner’s x. Three programs have it, two are on the list.',
    },
  },
  intrus: {
    review: ['processus/ps', 'processus/kill', 'permissions/sudo'],
    hint: {
      fr: 'Compare la liste des programmes en cours à la liste habituelle. Note ce que tu vois avant d’arrêter : après, l’information a disparu. Le programme n’est pas à toi.',
      en: 'Compare the list of running programs with the usual one. Write down what you see before stopping it: afterwards the information is gone. The program is not yours.',
    },
  },
  journal: {
    review: ['lecture/grep', 'redirection/pipes'],
    hint: {
      fr: 'Deux conditions à la fois : l’échec et le compte. Un premier filtre peut nourrir le second.',
      en: 'Two conditions at once: the failure and the account. A first filter can feed the second.',
    },
  },
  podium: {
    review: ['donnees/colonnes', 'lecture/uniq', 'lecture/sort'],
    hint: {
      fr: 'Ne garde que les lignes refusées, puis la colonne du compte. Rapproche les noms identiques avant de les compter, et classe les comptes.',
      en: 'Keep only the refused lines, then the column of the account. Bring identical names together before counting them, and rank the counts.',
    },
  },
  secret: {
    review: ['securite-offensive/chasse-aux-secrets', 'permissions/security-permissions'],
    hint: {
      fr: 'Cherche le mot dans tous les sous-dossiers d’un coup ; une option n’affiche que les noms des fichiers. Un secret vu par tous doit ensuite être changé.',
      en: 'Search the word in every subfolder at once; one option shows only the names of the files. A secret seen by all must then be changed.',
    },
  },
  empreinte: {
    review: ['securite-offensive/encoder-hacher-chiffrer', 'lecture/diff'],
    hint: {
      fr: 'Calcule l’empreinte des quatre fichiers et compare-les à la liste. Un seul caractère changé donne une empreinte toute différente.',
      en: 'Work out the fingerprint of the four files and compare them with the list. A single character changed gives a completely different fingerprint.',
    },
  },
  domaine: {
    review: ['reseau/dns'],
    hint: {
      fr: 'Interroge l’annuaire des noms. L’adresse du serveur de noms apparaît aussi dans la réponse longue : ce n’est pas elle.',
      en: 'Ask the directory of names. The address of the name server also appears in the long answer: that is not the one.',
    },
  },
  ports: {
    review: ['securite-reseau/ports-exposes', 'permissions/sudo'],
    hint: {
      fr: 'Un port sur 127.0.0.1 ne se voit que de la machine elle-même. Le nom du programme d’un autre compte ne s’affiche qu’à l’administrateur.',
      en: 'A port on 127.0.0.1 can only be seen from the machine itself. The name of another account’s program only shows to the administrator.',
    },
  },
  identite: {
    review: ['securite-reseau/empreinte-serveur'],
    hint: {
      fr: 'Demande sa clé publique à chaque serveur, sans t’y connecter, puis transforme-la en empreinte pour la comparer à la fiche.',
      en: 'Ask each server for its public key, without logging in, then turn it into a fingerprint to compare with the sheet.',
    },
  },
};
