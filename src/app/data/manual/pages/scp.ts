import { everywhere } from '../git/rows';
import type { OptionRow, UnixManual } from '../types';

const opt = (term: string, fr: string, en: string): OptionRow => [term, term, fr, en];
const USAGE = ['scp [-346ABCOpqRrsTv] [-c cipher] [-D sftp_server_path] [-F ssh_config] [-i identity_file] [-J destination] [-l limit] [-o ssh_option] [-P port] [-S program] [-X sftp_option] source ... target'];

export default {
  kind: 'unix',
  name: 'scp',
  title: ['copie des fichiers entre deux machines', 'copies files between two machines'],
  brief: [
    'Comme `cp`, à travers une connexion ssh. Le fichier de l\'autre machine s\'écrit `compte@machine:chemin`. Les deux points sont indispensables : sans eux, scp fait une copie ici, dans un fichier qui porte ce nom.',
    'Like `cp`, through an ssh connection. The file on the other machine is written `account@machine:path`. The colon is essential: without it, scp makes a copy here, in a file with that name.',
  ],
  examples: [
    ['scp menu.txt lea@atelier.example.com:', 'envoie un fichier dans le dossier personnel de lea', 'sends a file to the home folder of lea'],
    ['scp lea@atelier.example.com:notes/idees.txt .', 'le rapporte ici', 'brings it back here'],
    ['scp -r photos lea@atelier.example.com:albums/', 'envoie un dossier entier', 'sends a whole folder'],
  ],
  usage: { linux: USAGE, macos: USAGE },
  options: [
    opt('-r', 'Copie des dossiers entiers. Suit les liens rencontrés.', 'Copies whole folders. Follows the links it meets.'),
    opt('-P port', 'Le port du serveur. Un grand `P`, car `-p` a un autre sens.', 'The port of the server. A capital `P`, because `-p` means something else.'),
    opt('-i identity_file', 'La clé privée à utiliser.', 'The private key to use.'),
    opt('-p', 'Garde les dates et les droits d\'origine.', 'Keeps the original dates and permissions.'),
    opt('-q', 'Ni avancement ni messages.', 'No progress and no messages.'),
    opt('-v', 'Raconte ce qui se passe, pour comprendre un échec.', 'Tells what happens, to understand a failure.'),
    opt('-C', 'Compresse pendant le transport.', 'Compresses during transport.'),
    opt('-l limit', 'Limite la vitesse, en kilobits par seconde.', 'Limits the speed, in kilobits per second.'),
    opt('-J destination', 'Passe d\'abord par cette autre machine.', 'Goes through this other machine first.'),
    opt('-F ssh_config', 'Un autre fichier de configuration que `~/.ssh/config`.', 'A configuration file other than `~/.ssh/config`.'),
    opt('-o ssh_option', 'Un réglage de ssh : `-o ConnectTimeout=5`.', 'An ssh setting: `-o ConnectTimeout=5`.'),
    opt('-B', 'Ne pose aucune question : échoue s\'il faut un mot de passe. Pour les scripts.', 'Asks no question: fails if a password is needed. For scripts.'),
    opt('-3', 'Entre deux machines distantes, fait passer les données par la vôtre (par défaut).', 'Between two remote machines, sends the data through yours (the default).'),
    opt('-R', 'Entre deux machines distantes, les fait parler directement.', 'Between two remote machines, makes them talk directly.'),
    opt('-A', 'Prête vos clés au serveur. Seulement si vous lui faites confiance.', 'Lends your keys to the server. Only if you trust it.'),
    opt('-4', 'N\'utilise que des adresses IPv4.', 'Uses only IPv4 addresses.'),
    opt('-6', 'N\'utilise que des adresses IPv6.', 'Uses only IPv6 addresses.'),
    opt('-c cipher', 'La méthode de chiffrement.', 'The encryption method.'),
    opt('-O', 'Utilise l\'ancien protocole scp, pour un vieux serveur.', 'Uses the old scp protocol, for an old server.'),
    opt('-s', 'Utilise le protocole SFTP (par défaut).', 'Uses the SFTP protocol (the default).'),
    opt('-T', 'Ne vérifie pas que les noms reçus sont bien ceux demandés. À éviter.', 'Does not check that the names received are those asked for. To avoid.'),
    opt('-D sftp_server_path', 'Parle à un programme SFTP d\'ici, pour les essais.', 'Talks to an SFTP program here, for tests.'),
    opt('-X sftp_option', 'Réglage du protocole SFTP : `nrequests=` ou `buffer=`.', 'A setting of the SFTP protocol: `nrequests=` or `buffer=`.'),
    opt('-S program', 'Le programme à utiliser au lieu de `ssh`.', 'The program to use instead of `ssh`.'),
  ],
  notes: [
    {
      title: ['DANS CE TERMINAL', 'IN THIS TERMINAL'],
      text: [['La connexion est imitée : personne ne répond vraiment. Essayez-la, votre machine ne risque rien.', 'The connection is imitated: nobody really answers. Try it, your machine runs no risk.']],
    },
  ],
  status: [
    ['0', 'tout est copié', 'everything is copied'],
    ['1', 'au moins une copie a échoué', 'at least one copy failed'],
  ],
  see: ['ssh', 'cp'],
  source: {
    linux: { version: 'OpenSSH 9.6', url: 'https://man.openbsd.org/scp.1' },
    macos: { version: 'OpenSSH 9.9', url: 'https://man.openbsd.org/scp.1' },
    windows: { version: 'OpenSSH for Windows 9.5', url: 'https://learn.microsoft.com/windows-server/administration/openssh/openssh-overview' },
  },
  plays: everywhere('-r -P -i'),
} satisfies UnixManual;
