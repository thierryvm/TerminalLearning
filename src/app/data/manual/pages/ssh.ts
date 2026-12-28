import { everywhere } from '../git/rows';
import type { OptionRow, UnixManual } from '../types';

const opt = (term: string, fr: string, en: string): OptionRow => [term, term, fr, en];
const LINUX_USAGE = [
  'ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address] [-c cipher_spec] [-D [bind_address:]port] [-E log_file] [-e escape_char] [-F configfile] [-I pkcs11] [-i identity_file] [-J destination] [-L address] [-l login_name] [-m mac_spec] [-O ctl_cmd] [-o option] [-P tag] [-p port] [-R address] [-S ctl_path] [-W host:port] [-w local_tun[:remote_tun]] destination [command [argument ...]]',
  'ssh [-Q query_option]',
];

export default {
  kind: 'unix',
  name: 'ssh',
  title: ['ouvre un terminal sur une autre machine', 'opens a terminal on another machine'],
  brief: [
    'Vous connecte à un serveur à travers un tunnel chiffré : `ssh compte@machine`. Ce que vous tapez s\'exécute là-bas, jusqu\'à `exit`. Pour vous connecter avec une clé, créez-la d\'abord avec `ssh-keygen`. La première fois, ssh montre l\'empreinte du serveur : comparez-la à celle qu\'on vous a donnée avant de répondre `yes`.',
    'Connects you to a server through an encrypted tunnel: `ssh account@machine`. What you type runs over there, until `exit`. To connect with a key, make it first with `ssh-keygen`. The first time, ssh shows the fingerprint of the server: compare it with the one you were given before answering `yes`.',
  ],
  examples: [
    ['ssh lea@atelier.example.com', 'se connecte au compte lea', 'connects to the lea account'],
    ['ssh lea@atelier.example.com uptime', 'lance une seule commande là-bas, puis revient', 'runs a single command over there, then comes back'],
    ['ssh -p 2222 -i ~/.ssh/atelier lea@atelier.example.com', 'un autre port et une clé précise', 'another port and a given key'],
  ],
  usage: { linux: LINUX_USAGE, macos: LINUX_USAGE },
  options: [
    opt('-p port', 'Le port du serveur, s\'il n\'est pas le 22.', 'The port of the server, if it is not 22.'),
    opt('-i identity_file', 'La clé privée à utiliser. `ssh-keygen` en crée une.', 'The private key to use. `ssh-keygen` makes one.'),
    opt('-l login_name', 'Le compte, comme `compte@` devant la machine.', 'The account, like `account@` in front of the machine.'),
    opt('-v', 'Raconte ce qui se passe : le premier réflexe quand la connexion échoue. Jusqu\'à `-vvv`.', 'Tells what happens: the first thing to do when connecting fails. Up to `-vvv`.'),
    opt('-q', 'Cache presque tous les messages.', 'Hides almost every message.'),
    opt('-V', 'Affiche la version.', 'Shows the version.'),
    opt('-J destination', 'Passe d\'abord par cette autre machine, appelée rebond.', 'Goes through this other machine first, called a jump host.'),
    opt('-o option', 'Un réglage écrit comme dans le fichier de configuration : `-o ConnectTimeout=5`.', 'A setting written as in the configuration file: `-o ConnectTimeout=5`.'),
    opt('-F configfile', 'Un autre fichier de configuration que `~/.ssh/config`.', 'A configuration file other than `~/.ssh/config`.'),
    opt('-G', 'Affiche les réglages qui s\'appliqueraient à cette machine, sans se connecter.', 'Shows the settings that would apply to this machine, without connecting.'),
    opt('-P tag', 'Donne une étiquette, pour choisir des réglages dans ce fichier.', 'Gives a tag, to choose settings in that file.'),
    opt('-L address', 'Ouvre ici un port qui mène là-bas : `-L 8080:localhost:80`.', 'Opens a port here that leads over there: `-L 8080:localhost:80`.'),
    opt('-R address', 'L\'inverse : ouvre là-bas un port qui mène ici.', 'The reverse: opens a port over there that leads here.'),
    opt('-D [bind_address:]port', 'Fait de la connexion un proxy SOCKS, sur ce port.', 'Turns the connection into a SOCKS proxy, on this port.'),
    opt('-W host:port', 'Utilise le serveur comme un simple tuyau vers cette autre machine. C\'est ce que fait `-J`.', 'Uses the server as a plain pipe to this other machine. This is what `-J` does.'),
    opt('-g', 'Laisse d\'autres machines utiliser les ports ouverts ici.', 'Lets other machines use the ports opened here.'),
    opt('-N', 'Ne lance aucune commande : utile quand seuls les ports comptent.', 'Runs no command: useful when only the ports matter.'),
    opt('-f', 'Passe à l\'arrière-plan une fois connecté.', 'Goes to the background once connected.'),
    opt('-n', 'Ne lit pas le clavier. `-f` le fait déjà.', 'Does not read the keyboard. `-f` already does this.'),
    opt('-t', 'Demande un vrai terminal, pour lancer un programme en plein écran.', 'Asks for a real terminal, to run a full-screen program.'),
    opt('-T', 'N\'en demande pas.', 'Does not ask for one.'),
    opt('-C', 'Compresse les données : utile sur une ligne lente.', 'Compresses the data: useful on a slow line.'),
    opt('-4', 'N\'utilise que des adresses IPv4.', 'Uses only IPv4 addresses.'),
    opt('-6', 'N\'utilise que des adresses IPv6.', 'Uses only IPv6 addresses.'),
    opt('-A', 'Prête vos clés au serveur pendant la connexion. Seulement si vous lui faites confiance ; préférez `-J`.', 'Lends your keys to the server during the connection. Only if you trust it; prefer `-J`.'),
    opt('-a', 'Ne les prête pas.', 'Does not lend them.'),
    opt('-K', 'S\'identifie avec Kerberos, et le prête au serveur.', 'Signs in with Kerberos, and lends it to the server.'),
    opt('-k', 'Ne le prête pas.', 'Does not lend it.'),
    opt('-X', 'Affiche ici les fenêtres des programmes de là-bas (X11).', 'Shows here the windows of the programs over there (X11).'),
    opt('-Y', 'La même chose, sans protection.', 'The same, without protection.'),
    opt('-x', 'L\'interdit.', 'Forbids it.'),
    opt('-b bind_address, -B bind_interface', 'L\'adresse, ou la carte réseau, d\'où partir.', 'The address, or the network card, to start from.'),
    opt('-c cipher_spec', 'Les méthodes de chiffrement, par ordre de préférence.', 'The encryption methods, in order of preference.'),
    opt('-m mac_spec', 'Les méthodes de contrôle des données.', 'The methods that check the data.'),
    opt('-Q query_option', 'Liste ce que ce ssh sait faire : `ssh -Q cipher`.', 'Lists what this ssh can do: `ssh -Q cipher`.'),
    opt('-E log_file', 'Écrit les messages de contrôle dans ce fichier.', 'Writes the debugging messages in this file.'),
    opt('-y', 'Envoie les messages au journal du système.', 'Sends the messages to the system log.'),
    opt('-e escape_char', 'Le caractère qui parle à ssh lui-même (`~`). `none` le retire.', 'The character that talks to ssh itself (`~`). `none` removes it.'),
    opt('-M', 'Garde la connexion ouverte pour en faire passer d\'autres dedans.', 'Keeps the connection open so that others can go through it.'),
    opt('-S ctl_path', 'L\'endroit où se retrouver pour cela.', 'Where to meet for that.'),
    opt('-O ctl_cmd', 'Donne un ordre à cette connexion : `check`, `exit`, `stop`…', 'Gives an order to that connection: `check`, `exit`, `stop`…'),
    opt('-s', 'Demande un service du serveur, comme `sftp`, au lieu d\'une commande.', 'Asks for a service of the server, such as `sftp`, instead of a command.'),
    opt('-I pkcs11', 'La bibliothèque d\'une carte à puce ou d\'une clé matérielle.', 'The library of a smart card or a hardware key.'),
    opt('-w local_tun[:remote_tun]', 'Relie les deux machines par une carte réseau virtuelle.', 'Links the two machines through a virtual network card.'),
  ],
  notes: [
    {
      title: ['DANS CE TERMINAL', 'IN THIS TERMINAL'],
      text: [['La connexion est imitée : personne ne répond vraiment. Essayez-la, votre machine ne risque rien.', 'The connection is imitated: nobody really answers. Try it, your machine runs no risk.']],
    },
    {
      title: ['ÇA NE MARCHE PAS ?', 'IT DOES NOT WORK?'],
      text: [
        ['`Permission denied` : le compte, le mot de passe ou la clé n\'est pas le bon. `Connection refused` : rien n\'écoute sur ce port. `Could not resolve hostname` : le nom de la machine est mal écrit. Ajoutez `-v` pour voir où ça bloque.', '`Permission denied`: the account, the password or the key is not the right one. `Connection refused`: nothing listens on that port. `Could not resolve hostname`: the name of the machine is misspelt. Add `-v` to see where it stops.'],
      ],
    },
    {
      title: ['SORTIR D\'UNE CONNEXION BLOQUÉE', 'LEAVING A FROZEN CONNECTION'],
      text: [['Tapez Entrée, puis `~` et `.` : ssh ferme la connexion. `~?` montre les autres touches.', 'Type Enter, then `~` and `.`: ssh closes the connection. `~?` shows the other keys.']],
    },
    {
      title: ['LES FICHIERS', 'THE FILES'],
      text: [
        ['Dans le dossier `.ssh` de votre dossier personnel : `config` (vos machines et leurs réglages), `known_hosts` (les empreintes déjà acceptées), `id_ed25519` (votre clé privée, à ne donner à personne) et `id_ed25519.pub` (la clé publique, celle qu\'on donne).', 'In the `.ssh` folder of your home folder: `config` (your machines and their settings), `known_hosts` (the fingerprints already accepted), `id_ed25519` (your private key, to give to nobody) and `id_ed25519.pub` (the public key, the one you give).'],
        ['`WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!` : l\'empreinte n\'est plus la même. Le serveur a été réinstallé, ou quelqu\'un se fait passer pour lui. Demandez avant de continuer. S\'il a bien changé, `ssh-keygen -R machine` oublie l\'ancienne.', '`WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!`: the fingerprint is no longer the same. The server was installed again, or someone is passing for it. Ask before going on. If it did change, `ssh-keygen -R machine` forgets the old one.'],
      ],
    },
  ],
  status: [
    ['255', 'la connexion a échoué', 'connecting failed'],
    ['0', 'tout s\'est bien passé là-bas', 'everything went well over there'],
    ['1…254', 'le code de la commande lancée là-bas', 'the status of the command run over there'],
  ],
  see: ['ssh-keygen', 'scp', 'curl'],
  source: {
    linux: { version: 'OpenSSH 9.6', url: 'https://man.openbsd.org/ssh.1' },
    macos: { version: 'OpenSSH 9.9', url: 'https://man.openbsd.org/ssh.1' },
    windows: { version: 'OpenSSH for Windows 9.5', url: 'https://learn.microsoft.com/windows-server/administration/openssh/openssh-overview' },
  },
  plays: everywhere('-p -i -l'),
} satisfies UnixManual;
