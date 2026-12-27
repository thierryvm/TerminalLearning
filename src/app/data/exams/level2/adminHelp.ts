/** Lessons to review and nudges of the system administrator épreuve: the idea, never the command. */
import type { TaskHelp } from '../exam';

export const ADMIN_HELP: Record<string, TaskHelp> = {
  proprietaires: {
    review: ['permissions/chown', 'permissions/sudo'],
    hint: {
      fr: 'Changer le propriétaire demande les droits d’administrateur, et une option pour descendre dans les sous-dossiers. Le groupe se donne en même temps.',
      en: 'Changing the owner takes administrator rights, and an option to go down into the subfolders. The group is given at the same time.',
    },
  },
  droits: {
    review: ['permissions/chmod', 'permissions/security-permissions'],
    hint: {
      fr: 'Trois groupes de droits : le propriétaire, le groupe, les autres. Le premier garde lecture et écriture, les deux autres tombent à zéro.',
      en: 'Three sets of rights: the owner, the group, the others. The first keeps read and write, the other two drop to zero.',
    },
  },
  suid: {
    review: ['permissions/suid-sgid-sticky', 'permissions/sudo'],
    hint: {
      fr: 'Dans la liste détaillée, ce droit se voit à une lettre s à la place du x du propriétaire. Il se retire comme il se donne, sans toucher aux autres droits.',
      en: 'In the detailed list, this right shows as a letter s in place of the owner’s x. It is removed the way it is given, without touching the other rights.',
    },
  },
  processus: {
    review: ['processus/top', 'processus/kill', 'permissions/sudo'],
    hint: {
      fr: 'Regarde la colonne du processeur et le compte qui a lancé le programme. S’il n’est pas à toi, un simple arrêt sera refusé.',
      en: 'Look at the processor column and at the account that started the program. If it is not yours, a plain stop will be refused.',
    },
  },
  trace: {
    review: ['redirection/stderr', 'variables/scripts'],
    hint: {
      fr: 'Un programme a deux sorties : l’une pour ses résultats, l’autre, numérotée 2, pour ses erreurs. Chacune peut aller dans son propre fichier.',
      en: 'A program has two outputs: one for its results, the other, numbered 2, for its errors. Each can go into its own file.',
    },
  },
  frequence: {
    review: ['lecture/uniq', 'lecture/sort', 'lecture/grep', 'lecture/cut', 'lecture/head-tail'],
    hint: {
      fr: 'Garde les lignes d’erreur, n’en retiens que le code, rapproche les codes identiques, compte-les, puis classe les comptes.',
      en: 'Keep the error lines, retain only the code, bring identical codes together, count them, then rank the counts.',
    },
  },
  config: {
    review: ['donnees/remplacer', 'fichiers/cp'],
    hint: {
      fr: 'Mets l’ancienne version à l’abri avant de toucher au fichier. L’adresse revient plusieurs fois : contrôle ensuite qu’il n’en reste aucune.',
      en: 'Put the old version somewhere safe before touching the file. The address comes back several times: check afterwards that none is left.',
    },
  },
  chemin: {
    review: ['variables/path-variable', 'variables/shell-config'],
    hint: {
      fr: 'Une ligne ajoutée à la fin du fichier que ton shell lit à l’ouverture suffit. Elle reprend l’ancienne valeur du PATH, puis ajoute le dossier après un deux-points.',
      en: 'One line added at the end of the file your shell reads when it opens is enough. It takes the old value of PATH, then adds the folder after a colon.',
    },
  },
  reseau: {
    review: ['reseau/dns'],
    hint: {
      fr: 'Interroge l’annuaire des noms, pas la machine. Sa réponse longue cite aussi le serveur de noms : ce n’est pas l’adresse demandée.',
      en: 'Ask the directory of names, not the machine. Its long answer also quotes the name server: that is not the address you want.',
    },
  },
  planifier: {
    review: ['variables/cron'],
    hint: {
      fr: 'Cinq champs avant la commande : minute, heure, jour du mois, mois, jour de la semaine. Une étoile veut dire « tous ».',
      en: 'Five fields before the command: minute, hour, day of the month, month, day of the week. A star means “all”.',
    },
  },
  panne: {
    review: ['journaux/lire-un-journal'],
    hint: {
      fr: 'Le journal complet demande les droits d’administrateur. Il sait n’afficher que les messages graves : commence par là.',
      en: 'The full journal takes administrator rights. It can show serious messages only: start there.',
    },
  },
  disque: {
    review: ['fichiers/espace-disque', 'fichiers/tar'],
    hint: {
      fr: 'Compare la taille totale de chaque dossier. Contrôle la liste de l’archive avant de supprimer quoi que ce soit.',
      en: 'Compare the total size of each folder. Check the list of the archive before deleting anything.',
    },
  },
};
