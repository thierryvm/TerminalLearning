/** Helps of the level 3 ethical hacking épreuve: lessons to review, then a nudge without any command. */
import type { TaskHelp } from '../exam';

export const HACKING_LEVEL3_HELP: Record<string, TaskHelp> = {
  elevation: {
    review: ['securite-offensive/elevation-privileges', 'variables/cron'],
    hint: {
      fr: 'Croise deux listes : les scripts que root lance, et ceux que les autres comptes peuvent écrire. Un script ouvert à tous mais lancé par un autre compte, ou par personne, n’est pas la réponse.',
      en: 'Cross two lists: the scripts that root starts, and those that other accounts can write. A script open to all but started by another account, or by nobody, is not the answer.',
    },
  },
  cle: {
    review: ['reseau/ssh', 'securite-offensive/chasse-aux-secrets', 'lecture/grep'],
    hint: {
      fr: 'Le nom du fichier ne dit rien. Une clé privée commence toujours par la même ligne, qui contient le mot PRIVATE : cherche-le dans tout le dossier.',
      en: 'The name of the file says nothing. A private key always starts with the same line, which holds the word PRIVATE: search for it in the whole folder.',
    },
  },
  scripts: {
    review: ['scripts/conditions', 'permissions/security-permissions'],
    hint: {
      fr: 'Affiche chaque script avec ses numéros de ligne. Demande-toi pour chacune : d’où vient ce qu’elle exécute, et qui y gagne un droit ?',
      en: 'Show each script with its line numbers. Ask yourself for each line: where does what it runs come from, and who gains a right?',
    },
  },
  adresses: {
    review: ['securite-reseau/dns-domaines-trompeurs', 'scripts/lire-une-liste'],
    hint: {
      fr: 'La même question posée à cinq noms : c’est le travail d’une boucle. Fais-la d’abord marcher pour un seul.',
      en: 'The same question asked about five names: that is the job of a loop. First make it work for one of them.',
    },
  },
  serveur: {
    review: ['securite-reseau/empreinte-serveur'],
    hint: {
      fr: 'Demande sa clé à chaque machine, calcule son empreinte, et compare-la à la fiche. Une seule diffère.',
      en: 'Ask each machine for its key, compute its fingerprint, and compare it with the sheet. Only one differs.',
    },
  },
  courriel: {
    review: ['securite-reseau/dns-domaines-trompeurs'],
    hint: {
      fr: 'La liste des expéditeurs autorisés est un enregistrement texte du domaine. Compare-la à la ligne Received de chaque message.',
      en: 'The list of allowed senders is a text record of the domain. Compare it with the Received line of each message.',
    },
  },
  port: {
    review: ['securite-reseau/ports-exposes', 'securite-reseau/pare-feu', 'lecture/cut'],
    hint: {
      fr: 'Un service qui écoute sur 127.0.0.1 ne se voit pas du dehors. Pour le pare-feu, autorise SSH avant de le mettre en marche.',
      en: 'A service that listens on 127.0.0.1 cannot be seen from outside. For the firewall, allow SSH before starting it.',
    },
  },
  durcir: {
    review: ['securite-offensive/durcir-une-machine'],
    hint: {
      fr: 'Un réglage lu en premier l’emporte sur les suivants. Si le service n’applique pas ta valeur, regarde ce que contient déjà le dossier des réglages.',
      en: 'A setting that is read first wins over the next ones. If the service does not apply your value, look at what the settings folder already holds.',
    },
  },
  traces: {
    review: ['journaux/journal-web', 'journaux/mission-enquete'],
    hint: {
      fr: 'Plusieurs adresses ont demandé ce fichier. Le code de la réponse dit laquelle l’a reçu.',
      en: 'Several addresses asked for this file. The code of the answer tells which one received it.',
    },
  },
  drapeaux: {
    review: ['navigation/ls-la', 'securite-offensive/encoder-hacher-chiffrer', 'securite-offensive/web-ligne-de-commande', 'lecture/cut'],
    hint: {
      fr: 'Le fichier caché commence par un point. La note du script est encodée, pas chiffrée. Pour la page, cherche dans le journal une adresse du site que tu n’as pas encore ouverte.',
      en: 'The hidden file starts with a dot. The note of the script is encoded, not encrypted. For the page, look in the log for an address of the site you have not opened yet.',
    },
  },
  contrevisite: {
    review: ['securite-offensive/rapport-pentest', 'redirection/redirection-sortie'],
    hint: {
      fr: 'Repose à la machine les trois questions du début, et ajoute chaque réponse à la suite dans le même fichier.',
      en: 'Ask the machine the three questions of the start again, and add each answer one after the other in the same file.',
    },
  },
  rapport: {
    review: ['securite-offensive/rapport-pentest', 'securite-offensive/methode-pentest'],
    hint: {
      fr: 'Lis la grille avant d’écrire : elle change d’un client à l’autre. Trois colonnes séparées par des points-virgules, la plus grave d’abord.',
      en: 'Read the grid before writing: it changes from one client to the next. Three columns separated by semicolons, the most serious first.',
    },
  },
};
