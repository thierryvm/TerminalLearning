/** Helps of the level 3 Cybersecurity épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const CYBER_LEVEL3_HELP: Record<string, TaskHelp> = {
  preuves: {
    review: ['journaux/mission-enquete', 'securite-offensive/encoder-hacher-chiffrer'],
    hint: {
      fr: 'Copie d’abord, calcule ensuite. L’outil d’empreinte accepte plusieurs fichiers à la fois, et sa sortie se garde dans un fichier.',
      en: 'Copy first, compute next. The fingerprint tool accepts several files at once, and its output can be kept in a file.',
    },
  },
  entree: {
    review: ['journaux/force-brute', 'lecture/grep'],
    hint: {
      fr: 'Ne regarde que les connexions acceptées, et compare leurs adresses à la liste. Le plus bruyant n’est pas forcément celui qui est entré, et une adresse extérieure peut être connue.',
      en: 'Look only at the accepted logins, and compare their addresses with the list. The noisiest one is not always the one who got in, and an outside address may be known.',
    },
  },
  pages: {
    review: ['journaux/journal-web', 'donnees/colonnes'],
    hint: {
      fr: 'Chaque ligne du journal du site a toujours les mêmes colonnes. Filtre sur l’adresse et sur le code, puis garde la colonne de la page.',
      en: 'Each line of the log of the site always has the same columns. Filter on the address and on the code, then keep the column of the page.',
    },
  },
  chronologie: {
    review: ['journaux/mission-enquete', 'redirection/redirection-sortie', 'lecture/grep'],
    hint: {
      fr: 'Les deux journaux sont déjà dans l’ordre. Compare l’heure de la première ligne de chacun : elle te dit lequel vient d’abord dans ton fichier.',
      en: 'Both logs are already in order. Compare the time of the first line of each: it tells you which one comes first in your file.',
    },
  },
  touches: {
    review: ['securite-offensive/encoder-hacher-chiffrer', 'lecture/diff'],
    hint: {
      fr: 'Calcule les empreintes du site d’aujourd’hui, sous-dossiers compris, mets les deux listes dans le même ordre et compare-les. Un fichier ajouté n’existe que dans une des deux.',
      en: 'Compute the fingerprints of the site of today, subfolders included, put the two lists in the same order and compare them. An added file exists in only one of them.',
    },
  },
  controle: {
    review: ['journaux/force-brute', 'scripts/arguments', 'donnees/calculer'],
    hint: {
      fr: 'Trouve d’abord la suite de commandes qui compte les refus par adresse sur ssh.log, puis ne garde que les grands nombres. Dans le script, le nom du journal devient ce qu’il reçoit.',
      en: 'First find the chain of commands that counts the refusals per address on ssh.log, then keep only the large numbers. In the script, the name of the log becomes what it receives.',
    },
  },
  programme: {
    review: ['processus/ps', 'processus/kill'],
    hint: {
      fr: 'La liste complète des programmes montre le compte de chacun. Deux portent le même nom : vise un numéro. Ce programme n’est pas à toi, il faut les droits de l’administrateur.',
      en: 'The full list of programs shows the account of each one. Two have the same name: aim at a number. This program is not yours, it takes the rights of the administrator.',
    },
  },
  ssh: {
    review: ['securite-offensive/durcir-une-machine'],
    hint: {
      fr: 'Un réglage lu en premier l’emporte sur les suivants. Après ta correction, demande au service ce qu’il applique vraiment : si une valeur n’a pas changé, un autre fichier passe avant le tien.',
      en: 'A setting that is read first wins over the next ones. After your correction, ask the service what it really applies: if a value did not change, another file comes before yours.',
    },
  },
  parefeu: {
    review: ['securite-reseau/pare-feu'],
    hint: {
      fr: 'Autorise SSH avant de mettre le pare-feu en marche, sinon tu te fermes la porte au nez.',
      en: 'Allow SSH before starting the firewall, otherwise you shut the door on yourself.',
    },
  },
  resume: {
    review: ['securite-offensive/rapport-pentest', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Tout est déjà dans tes fichiers. Pour la porte, regarde ce que l’adresse a fait juste avant d’entrer : des refus en série, ou la lecture d’un fichier qui n’aurait pas dû être publié.',
      en: 'Everything is already in your files. For the door, look at what the address did just before getting in: a series of refusals, or the reading of a file that should not have been published.',
    },
  },
};
