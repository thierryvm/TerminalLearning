/** « Dépanner un poste », lesson 2: a network failure followed from the nearest machine to the farthest. */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { DEAD_DNS, GATEWAY, noNames } from '../depannageSetup';
import { printed } from '../exerciseSteps';
import { output } from './offensiveChecks';
import { mentions, misplaced, noteOf } from './reseauChecks';

const FILE = 'panne.txt';
const PRIVATE = /^(?:10|127|192\.168|172\.(?:1[6-9]|2\d|3[01]))\./;
const ADDRESS = '(\\d{1,3}(?:\\.\\d{1,3}){3})';

/** The addresses that answered a ping, whichever command sent it. */
function reached({ command, lines }: ExerciseCheckContext): string[] {
  const text = output(lines);
  const found = [
    ...text.matchAll(new RegExp(`(?:bytes from|Reply from) (?:\\S+ \\()?${ADDRESS}`, 'g')),
    ...text.matchAll(new RegExp(`${ADDRESS}\\s+\\d+\\s+\\d+ Success`, 'g')),
    ...(/(?:PingSucceeded|TcpTestSucceeded) +: True/.test(text) ? text.matchAll(new RegExp(`RemoteAddress +: ${ADDRESS}`, 'g')) : []),
    ...(/^True$/m.test(text) ? command.matchAll(new RegExp(`(?<![\\d.])${ADDRESS}(?![\\d.])`, 'g')) : []),
  ].map((m) => m[1]);
  return [...new Set(found)];
}
const nameFailed = ({ command, lines }: ExerciseCheckContext): boolean =>
  (/^False$/m.test(output(lines)) && /test-connection\b.*\b[a-z][\w-]*\.[a-z]{2,}/i.test(command)) ||
  /couldn't get address|find server address|connection timed out; no servers|name resolution|Name resolution of|no servers could be reached|could not find host|cannot resolve|Cannot resolve|Could not resolve|No such host|Request to UnKnown timed-out|timeout period expired|unable to resolve/i.test(printed(lines));
const asksDns = (command: string): boolean => /\b(?:nslookup|dig|resolve-dnsname)\b/i.test(command);
const ticket = ({ state }: ExerciseCheckContext): string => noteOf(state, FILE);
const NEAR_FIRST = 'Le nom ne donne rien : c\'est bien le symptôme. Mais où est la coupure ? Commencez par la machine la plus proche, avec son adresse.';

export const panneReseau: Lesson = {
  id: 'panne-reseau',
  title: '« Internet ne marche plus » — Du plus proche au plus loin',
  description: 'Quatre questions, toujours dans le même ordre, pour savoir où la connexion est coupée',
  blocks: [
    {
      type: 'text',
      content:
        '« Internet ne marche plus » peut vouloir dire dix choses. Pour ouvrir une page, votre poste a besoin de quatre maillons : sa propre adresse, la **passerelle** (la box ou le routeur du bureau), Internet derrière elle, et le **DNS** qui traduit les noms en adresses. Testez-les **du plus proche au plus loin** : le premier qui ne répond pas est le coupable.',
    },
    {
      type: 'text',
      content:
        '**1. Ai-je une adresse, et qui est ma passerelle ?** `ip a` montre l\'adresse du poste, `ip route` celle de la passerelle, après `default via`.\n\n**2. La passerelle répond-elle ?** Un `ping` vers son adresse : `ping -c 4` puis l\'adresse fait quatre essais et s\'arrête. `0% packet loss` : rien n\'est perdu, elle répond. `100% packet loss` : personne n\'a répondu. Non : le problème est ici, câble, Wi-Fi ou box.\n\n**3. Internet répond-il ?** Un `ping` vers une adresse publique connue, comme `9.9.9.9`. Non : la box est coupée du monde, c\'est l\'affaire du fournisseur.\n\n**4. Les noms se traduisent-ils ?** Un `ping` ou un `nslookup` vers un nom. Non, alors que l\'étape 3 passe : la connexion est bonne, seul le DNS est en panne.',
      contentByEnv: {
        macos:
          '**1. Ai-je une adresse, et qui est ma passerelle ?** `ifconfig` montre l\'adresse du poste, `route -n get default` celle de la passerelle, à la ligne `gateway`.\n\n**2. La passerelle répond-elle ?** Un `ping` vers son adresse : `ping -c 4` puis l\'adresse fait quatre essais et s\'arrête. `0.0% packet loss` : rien n\'est perdu, elle répond. `100.0% packet loss` : personne n\'a répondu. Non : le problème est ici, câble, Wi-Fi ou box.\n\n**3. Internet répond-il ?** Un `ping` vers une adresse publique connue, comme `9.9.9.9`. Non : la box est coupée du monde, c\'est l\'affaire du fournisseur.\n\n**4. Les noms se traduisent-ils ?** Un `ping` ou un `nslookup` vers un nom. Non, alors que l\'étape 3 passe : la connexion est bonne, seul le DNS est en panne.',
        windows:
          '**1. Ai-je une adresse, et qui est ma passerelle ?** `ipconfig` montre les deux : `IPv4 Address` et `Default Gateway`. Une adresse en `169.254.` veut dire que personne n\'en a donné une au poste.\n\n**2. La passerelle répond-elle ?** Un `ping` vers son adresse. Non : le problème est ici, câble, Wi-Fi ou box.\n\n**3. Internet répond-il ?** Un `ping` vers une adresse publique connue, comme `9.9.9.9`. Non : la box est coupée du monde, c\'est l\'affaire du fournisseur.\n\n**4. Les noms se traduisent-ils ?** Un `ping` ou un `nslookup` vers un nom. Non, alors que l\'étape 3 passe : la connexion est bonne, seul le DNS est en panne.',
      },
    },
    {
      type: 'code',
      content: '# Poser une question à un serveur précis, au lieu de celui du poste\n$ nslookup wikipedia.org 9.9.9.9',
      contentByEnv: {
        windows: '# Poser une question à un serveur précis, au lieu de celui du poste\nPS> nslookup wikipedia.org 9.9.9.9\n\n# Le serveur DNS réglé sur ce poste : ligne « DNS Servers »\nPS> ipconfig /all',
      },
      label: 'La contre-épreuve : demander à quelqu\'un d\'autre',
    },
    {
      type: 'info',
      content:
        '**La contre-épreuve fait la preuve.** Le serveur habituel se tait, un autre répond : ce n\'est ni le site, ni la connexion, c\'est ce serveur-là. Le message d\'erreur de `nslookup` donne l\'adresse du serveur qui n\'a pas répondu, avant `#53`, le numéro du port du DNS. S\'il dit `127.0.0.53`, c\'est un relais installé dans votre propre poste : `resolvectl status` donne alors le vrai serveur, à la ligne `DNS Servers`.',
      contentByEnv: {
        macos:
          '**La contre-épreuve fait la preuve.** Le serveur habituel se tait, un autre répond : ce n\'est ni le site, ni la connexion, c\'est ce serveur-là. Le message d\'erreur ne dit pas qui s\'est tu. `scutil --dns` le dit : lisez la première ligne `nameserver`.',
        windows:
          '**La contre-épreuve fait la preuve.** Le serveur habituel se tait, un autre répond : ce n\'est ni le site, ni la connexion, c\'est ce serveur-là. Quand `nslookup` échoue, sa ligne `Address` donne l\'adresse du serveur qui n\'a pas répondu.',
      },
    },
    {
      type: 'warning',
      content:
        'Un `ping` sans réponse n\'est pas toujours une panne : certains serveurs l\'ignorent exprès. C\'est pour cela qu\'on teste une adresse connue pour répondre. Et ne changez pas le DNS d\'un poste d\'entreprise pour celui d\'un service public : les noms internes (imprimantes, serveurs) disparaîtraient. Signalez plutôt le serveur en panne.',
    },
    {
      type: 'tip',
      content:
        'Demandez toujours : « et votre voisin ? ». Si tout le bureau est coupé, ne perdez pas de temps sur ce poste. S\'il est seul, la panne est chez lui.',
    },
  ],
  exercise: {
    instruction: 'Au service urbanisme, « Internet ne marche plus » : aucun site ne s\'ouvre. Trouvez quel maillon est cassé, du plus proche au plus loin.',
    hint: 'Une question à la fois, dans l\'ordre de la théorie.',
    steps: [
      {
        instruction: 'La passerelle du poste répond-elle ? Trouvez son adresse, puis testez-la.',
        hint: 'La théorie dit où lire l\'adresse de la passerelle. Le test est celui de la leçon « ping ».',
        check: (ctx) => reached(ctx).includes(GATEWAY),
        warn: (ctx) => (nameFailed(ctx) ? NEAR_FIRST : undefined),
      },
      {
        instruction: 'Elle répond. Et Internet, derrière elle ? Testez une **adresse** publique, pas un nom.',
        hint: 'La théorie cite une adresse connue pour répondre.',
        check: (ctx) => reached(ctx).some((a) => !PRIVATE.test(a)),
        warn: (ctx) => (nameFailed(ctx) ? 'Vous avez testé un nom : il faut le DNS pour le traduire. Testez une adresse, écrite en chiffres.' : undefined),
      },
      {
        instruction: 'La connexion marche ! Testez maintenant un **nom**, par exemple `example.com`.',
        hint: 'Le même test que tout à l\'heure, ou la commande qui interroge le DNS.',
        check: nameFailed,
      },
      {
        instruction: 'Le nom ne se traduit pas. Faites la contre-épreuve : posez la même question à un **autre** serveur DNS.',
        hint: 'La commande qui interroge le DNS accepte l\'adresse d\'un serveur après le nom.',
        check: (ctx) => asksDns(ctx.command) && !nameFailed(ctx) && /\d{1,3}(?:\.\d{1,3}){3}/.test(output(ctx.lines).replace(/^Server:.*\n^Address:.*$/m, '')),
        warn: (ctx) => (nameFailed(ctx) ? 'Vous interrogez toujours le serveur du poste, et il se tait. Ajoutez l\'adresse d\'un autre serveur à la fin de la commande.' : undefined),
      },
      {
        instruction: 'Un autre serveur répond : le coupable est celui du poste. Écrivez son adresse dans `panne.txt`, dans votre dossier personnel, pour l\'équipe réseau.',
        hint: 'Refaites la question qui échoue, et lisez l\'adresse dans le message d\'erreur.',
        hintByEnv: { macos: 'La théorie donne la commande qui montre les serveurs DNS du poste. Son adresse suit le mot `nameserver`.', windows: 'Refaites la question qui échoue, ou affichez tous les réglages du réseau : une ligne nomme les serveurs DNS.' },
        check: (ctx) => mentions(ticket(ctx), DEAD_DNS),
        warn: (ctx) => {
          if (mentions(ticket(ctx), GATEWAY)) return 'Cette adresse est celle de la passerelle, et elle répond. Cherchez le serveur qui se tait.';
          return ticket(ctx) ? 'Ce n\'est pas l\'adresse du serveur DNS de ce poste. La théorie dit où la lire.' : misplaced(ctx, FILE);
        },
      },
    ],
    setup: noNames,
    successMessage: 'Diagnostic complet : la passerelle répond, Internet aussi, seul le serveur DNS 192.168.1.99 se tait. L\'équipe réseau sait quoi réparer, et vous n\'avez rien débranché pour rien.',
  },
};
