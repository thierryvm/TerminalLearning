import { EVERYDAY_ROWS } from '../curl/everydayRows';
import { NETWORK_ROWS } from '../curl/networkRows';
import { everywhere } from '../git/rows';
import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'curl',
  title: ['parle à un serveur : demande une page, télécharge, envoie', 'talks to a server: asks for a page, downloads, sends'],
  brief: [
    'Demande l\'adresse que vous donnez et affiche la réponse telle quelle : du HTML, du JSON ou du texte. Rien ne s\'enregistre sans `-o` ou `-O`. Mettez l\'adresse entre guillemets si elle contient `&` ou `?`, que le shell comprendrait autrement.',
    'Asks for the address you give and shows the response as it is: HTML, JSON or text. Nothing is saved without `-o` or `-O`. Put the address in quotes if it holds `&` or `?`, which the shell would understand differently.',
  ],
  examples: [
    ['curl https://example.com/heure', 'affiche la réponse', 'shows the response'],
    ['curl -o page.html https://example.com', 'l\'enregistre dans un fichier', 'saves it in a file'],
    ['curl -sS -o page.html -w "%{http_code}" https://example.com', 'n\'affiche que le code de la réponse', 'shows only the status code of the response'],
    ['curl -d "ville=Namur" https://example.com/recherche', 'envoie une donnée, comme un formulaire', 'sends a piece of data, like a form'],
  ],
  usage: { linux: ['curl [options...] <url>'], macos: ['curl [options...] <url>'] },
  options: [...EVERYDAY_ROWS, ...NETWORK_ROWS],
  notes: [
    {
      title: ['DANS CE TERMINAL', 'IN THIS TERMINAL'],
      text: [['Les sites sont imités : la réponse est inventée, sauf celle du serveur que vous démarrez dans une leçon. Les options qui parlent au serveur (en-têtes, certificats, proxy) sont acceptées, sans rien changer.', 'The sites are imitated: the answer is made up, except that of the server you start in a lesson. The options that talk to the server (headers, certificates, proxy) are accepted, and change nothing.']],
    },
    {
      title: ['LES CODES DE RÉPONSE DU WEB', 'THE STATUS CODES OF THE WEB'],
      text: [
        ['Ils viennent du serveur, pas de curl. `200` : tout va bien. `301` et `302` : la page est ailleurs, ajoutez `-L`. `401` et `403` : accès refusé. `404` : page introuvable. `500` et plus : panne du serveur.', 'They come from the server, not from curl. `200`: all is well. `301` and `302`: the page is elsewhere, add `-L`. `401` and `403`: access refused. `404`: page not found. `500` and more: failure of the server.'],
      ],
    },
    {
      title: ['ANNULER UNE OPTION', 'CANCELLING AN OPTION'],
      text: [
        ['Une option longue sans valeur s\'annule avec `no-` : `--no-location`. Les lettres se collent : `-sSL` vaut `-s -S -L`.', 'A long option with no value is cancelled with `no-`: `--no-location`. Letters can be joined: `-sSL` means `-s -S -L`.'],
      ],
    },
    {
      title: ['PRUDENCE', 'BE CAREFUL'],
      text: [
        ['`curl ... | bash` lance un programme sans l\'avoir lu. Enregistrez-le d\'abord avec `-o`, lisez-le, puis lancez-le.', '`curl ... | bash` runs a program without reading it. Save it first with `-o`, read it, then run it.'],
      ],
    },
    {
      on: 'windows',
      title: ['SOUS WINDOWS', 'ON WINDOWS'],
      text: [
        ['Dans PowerShell 7, `curl` est bien ce programme. Dans l\'ancien Windows PowerShell 5.1, `curl` est un autre nom d\'`Invoke-WebRequest` : tapez `curl.exe`.', 'In PowerShell 7, `curl` really is this program. In the old Windows PowerShell 5.1, `curl` is another name of `Invoke-WebRequest`: type `curl.exe`.'],
      ],
    },
  ],
  status: [
    ['0', 'le serveur a répondu, même par une page d\'erreur', 'the server answered, even with an error page'],
    ['2', 'la commande est mal écrite', 'the command is written wrong'],
    ['3', 'l\'adresse est mal écrite', 'the address is written wrong'],
    ['6', 'ce nom de site n\'existe pas, ou pas de réseau', 'this site name does not exist, or no network'],
    ['7', 'le serveur ne répond pas sur ce port', 'the server does not answer on this port'],
    ['22', 'avec `-f` : le serveur a répondu par une erreur', 'with `-f`: the server answered with an error'],
    ['23', 'impossible d\'écrire le fichier', 'the file cannot be written'],
    ['28', 'temps dépassé', 'out of time'],
    ['60', 'le certificat du site n\'est pas reconnu', 'the certificate of the site is not recognised'],
  ],
  see: ['ssh', 'scp', 'grep'],
  source: {
    linux: { version: 'curl 8.5.0', url: 'https://curl.se/docs/manpage.html' },
    macos: { version: 'curl 8.7.1', url: 'https://curl.se/docs/manpage.html' },
    windows: { version: 'curl 8.23.0', url: 'https://curl.se/docs/manpage.html' },
  },
  plays: everywhere('-s --silent -S --show-error -L --location -X --request -d --data --data-raw -F --form -I --head -i --include -f --fail -o --output -O --remote-name -w --write-out -h --help -M --manual'),
} satisfies UnixManual;
