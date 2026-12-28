/**
 * Module « Sécurité réseau » (level 5): what a machine shows to the network,
 * and how to check who is really at the other end. Addresses, open ports,
 * deceptive domains, server fingerprints, firewall, then an audit alone.
 * Everything is simulated. English in i18n/lessons/securite-reseau.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson, Module } from '../curriculum';
import { EXPOSED, GATEWAY, LOCAL_ADDRESS, MAIL, openPorts, strangeMail, twoNetworks, VPN_ADDRESS } from '../reseauSetup';
import { shownLines } from './journauxChecks';
import { mentions, misplaced, noteOf, PASTED, pasted, WIPED } from './reseauChecks';
import { empreinteServeur, pareFeu } from './securiteReseauDefense';
import { missionReseau } from './securiteReseauMission';
import { missionPiratage } from './securiteReseauPiratage';

const NETWORK_NOTE = 'reseau.txt';
const COLLEAGUE = '192.168.1.44';
const network = ({ state }: ExerciseCheckContext) => noteOf(state, NETWORK_NOTE);
const kept = (ctx: ExerciseCheckContext) => mentions(network(ctx), LOCAL_ADDRESS) && !pasted(network(ctx));
const hasLocal = (ctx: ExerciseCheckContext) => kept(ctx) && !mentions(network(ctx), VPN_ADDRESS) && !mentions(network(ctx), '127.0.0.1');

const adressesReseau: Lesson = {
  id: 'adresses-reseau',
  title: 'Adresses et réseau local — Qui me voit ?',
  description: 'Lire les adresses d\'une machine, reconnaître une adresse privée, et trouver par où elle passe pour aller sur Internet',
  blocks: [
    {
      type: 'text',
      content:
        'Avant de protéger une machine, il faut savoir **à quels réseaux elle est branchée**. Chaque branchement s\'appelle une **interface** : le câble, le Wi-Fi, un VPN. Chaque interface a sa propre adresse IP. Une même machine a donc souvent plusieurs adresses, et chacune est vue par des gens différents.',
    },
    {
      type: 'text',
      content:
        '**Trois familles d\'adresses.**\n• `127.0.0.1` : la machine se parle à elle-même. Personne d\'autre ne peut l\'utiliser.\n• Les adresses **privées**, qui commencent par `10.`, par `192.168.`, ou par `172.16.` à `172.31.` : elles ne servent qu\'à l\'intérieur d\'un réseau, à la maison ou au bureau.\n• Toutes les autres, ou presque : des adresses **publiques**, joignables depuis Internet.\n\nLe `/24` après une adresse donne la taille du réseau. Avec `/24`, les machines voisines partagent les **trois premiers nombres** : `192.168.50.7` et `192.168.50.31` sont voisines, `192.168.51.31` ne l\'est pas.',
    },
    {
      type: 'text',
      content:
        '**Lire ses adresses.** La commande `ip a` (pour « address ») montre tout, en détail. Avec `-br` (« brief »), elle tient en une ligne par interface : `ip -br a`. Vous lisez le nom, l\'état, puis l\'adresse. `lo` est la boucle interne, `eth0` le câble, `wlan0` le Wi-Fi, `tun0` un VPN.\n\n**Trouver le chemin vers Internet.** Pour parler au reste du monde, la machine confie tout à une voisine, la **passerelle** : le plus souvent, votre box. La commande `ip route` montre les chemins connus. La ligne qui commence par `default via` donne la passerelle.',
      contentByEnv: {
        macos:
          '**Lire ses adresses.** La commande `ifconfig` montre toutes les interfaces. Cherchez les lignes qui commencent par `inet` : le nombre qui suit est l\'adresse. `lo0` est la boucle interne, `en0` le câble ou le Wi-Fi, `utun` suivi d\'un chiffre un VPN. Le masque `0xffffff00` est une autre façon d\'écrire `/24`.\n\n**Trouver le chemin vers Internet.** Pour parler au reste du monde, la machine confie tout à une voisine, la **passerelle** : le plus souvent, votre box. `route -n get default` montre ce chemin, et la ligne `gateway` donne son adresse.',
        windows:
          '**Lire ses adresses.** La commande `ipconfig` montre toutes les interfaces. La ligne `IPv4 Address` donne l\'adresse. `Ethernet` est le câble, `Wi-Fi` le sans-fil. Le masque `255.255.255.0` est une autre façon d\'écrire `/24`. Sur un Windows en français, les mêmes lignes sont traduites.\n\n**Trouver le chemin vers Internet.** Pour parler au reste du monde, la machine confie tout à une voisine, la **passerelle** : le plus souvent, votre box. La ligne `Default Gateway` donne son adresse. Un VPN n\'en montre pas toujours.',
      },
    },
    {
      type: 'info',
      content:
        '**Pourquoi un attaquant s\'y intéresse.** Une machine branchée à deux réseaux est un **pont**. Entré par l\'un, il peut passer dans l\'autre : c\'est le « pivot ». Un audit commence donc par cette question : cette machine a-t-elle vraiment besoin d\'être des deux côtés ?',
    },
    {
      type: 'tip',
      content:
        'Votre box remplace votre adresse privée par son adresse publique quand vous sortez sur Internet : c\'est la traduction d\'adresses, ou **NAT**. Elle vous cache un peu, mais ce n\'est pas un pare-feu.',
    },
  ],
  exercise: {
    instruction: 'Dressez la fiche réseau de ce serveur : quelle adresse donner à une collègue, et par où sort le trafic.',
    hint: 'Affichez, comparez, puis écrivez votre réponse avec `echo` et une redirection.',
    steps: [
      {
        instruction: 'À quels réseaux ce serveur est-il branché ? Affichez toutes ses adresses.',
        hint: 'La théorie donne la commande de votre système. Aucune option n\'est obligatoire.',
        check: (ctx) => [LOCAL_ADDRESS, VPN_ADDRESS].every((a) => shownLines(ctx).some((l) => mentions(l, a))),
      },
      {
        instruction: 'Claire travaille à la boutique. Son poste a l\'adresse `192.168.1.44`. Quelle adresse de ce serveur doit-elle utiliser ? Écrivez-la dans `reseau.txt`, dans votre dossier personnel.',
        hint: 'Avec un réseau en `/24`, deux voisines partagent les trois premiers nombres.',
        check: hasLocal,
        warn: (ctx) => {
          if (pasted(network(ctx))) return PASTED;
          if (mentions(network(ctx), '127.0.0.1')) return '`127.0.0.1` désigne toujours la machine sur laquelle on se trouve. Chez Claire, ce serait son propre poste.';
          if (mentions(network(ctx), VPN_ADDRESS)) return 'Cette adresse est celle du VPN : Claire n\'y est pas branchée. Comparez les trois premiers nombres avec les siens, et ne gardez que la bonne adresse.';
          if (mentions(network(ctx), COLLEAGUE)) return 'C\'est l\'adresse du poste de Claire. Elle cherche celle de **ce** serveur.';
          return mentions(network(ctx), GATEWAY) ? 'Cette adresse est celle de la passerelle, pas celle de ce serveur.' : misplaced(ctx, NETWORK_NOTE);
        },
      },
      {
        instruction: 'Par quelle machine passe le trafic vers Internet ? Ajoutez son adresse à `reseau.txt`, sans effacer la première.',
        hint: 'Cherchez la passerelle, puis ajoutez avec `>>`.',
        check: (ctx) => kept(ctx) && mentions(network(ctx), GATEWAY),
        warn: (ctx) => (kept(ctx) ? undefined : pasted(network(ctx)) ? PASTED : WIPED),
      },
    ],
    setup: twoNetworks,
    successMessage: 'Bravo ! Vous savez qui voit ce serveur : la boutique d\'un côté, le VPN de l\'autre. Prochaine question : quelles portes trouvent-ils ouvertes ?',
  },
};

const PORT_NOTE = 'constat.md';
const finding = ({ state }: ExerciseCheckContext) => noteOf(state, PORT_NOTE);
/** One port named, the right one: a list of every port is not an answer. */
const hasPort = (ctx: ExerciseCheckContext) => mentions(finding(ctx), String(EXPOSED.port)) && !['22', '443', '3306'].some((p) => mentions(finding(ctx), p));
const portKept = (ctx: ExerciseCheckContext) => mentions(finding(ctx), String(EXPOSED.port)) && !pasted(finding(ctx));

const portsExposes: Lesson = {
  id: 'ports-exposes',
  title: 'Ports ouverts — Quelles portes voit-on ?',
  description: 'Distinguer un service réservé à la machine d\'un service offert à tout le monde, et trouver le programme derrière',
  blocks: [
    {
      type: 'text',
      content:
        'Un serveur est un immeuble, et chaque service attend derrière une porte numérotée : le **port**. Le site web attend sur 443, SSH sur 22. Un port ouvert n\'est pas une faille. Un port ouvert **que personne n\'a voulu ouvrir** en est souvent une.',
    },
    {
      type: 'text',
      content:
        '**L\'adresse dit qui peut entrer.** Un programme choisit l\'adresse sur laquelle il écoute.\n• `127.0.0.1:8080` : seulement la machine elle-même. Un service rangé à l\'intérieur.\n• `0.0.0.0:8080` : toutes les interfaces. Tout réseau branché peut frapper à la porte. macOS l\'écrit avec une étoile : `*:8080`.\n• `192.168.1.20:8080` : une seule interface.\n\nUne base de données en `0.0.0.0` est l\'une des erreurs les plus courantes. Elle a servi pendant l\'installation, puis tout le monde l\'a oubliée.',
    },
    {
      type: 'text',
      content:
        '**Lister les portes.** `ss` montre les connexions, et chaque lettre affine.\n• `-t` : seulement TCP, le mode de connexion le plus courant.\n• `-l` : seulement les ports qui attendent (« listening »).\n• `-n` : des numéros, sans les traduire en noms.\n• `-p` : le programme derrière chaque port. Il faut `sudo` pour voir ceux des autres comptes.\n\nLes lettres se collent : `ss -tn` montre les connexions en cours, en chiffres. À vous d\'assembler la bonne série.',
      contentByEnv: {
        macos:
          '**Lister les portes.** `lsof` liste les fichiers ouverts, et une connexion en est un pour le système.\n• `-i` : seulement le réseau.\n• `-P` : les numéros de port, sans les traduire en noms.\n• `-n` : les adresses, sans les traduire non plus.\n\nIl faut `sudo` pour voir les programmes des autres comptes. `lsof -i :8080` ne regarde qu\'un port. La première colonne donne le programme, la dernière l\'adresse et le port. `(LISTEN)`, en fin de ligne, veut dire que le programme attend qu\'on se connecte.',
        windows:
          '**Lister les portes.** `Get-NetTCPConnection` montre les connexions. `-State Established` ne garde que celles en cours ; `-State Listen` ne garde que les ports qui attendent. `-LocalPort 8080` ne regarde qu\'un port.\n\nLa dernière colonne, `OwningProcess`, est le numéro du programme. Pour connaître son nom, donnez ce numéro à `Get-Process -Id 1234`.',
      },
    },
    {
      type: 'tip',
      content:
        '**Vous croiserez aussi `netstat`.** C\'est l\'ancienne commande : elle répond aux mêmes questions que `ss`, mais beaucoup de Linux récents ne l\'installent plus.\n\n**« Mon PC est-il piraté ? »** Ces commandes montrent qui attend et qui parle, pas si la machine est piratée. Des dizaines de connexions sont normales (navigateur, mises à jour, synchronisation), et un programme malveillant bien fait peut passer inaperçu. Elles servent à repérer un programme ou une adresse que vous ne reconnaissez pas, pour ensuite enquêter.',
      contentByEnv: {
        macos:
          '**Vous croiserez aussi `netstat`.** macOS le fournit toujours, pour lister les connexions, mais `lsof` dit plus clairement quel programme est derrière.\n\n**« Mon PC est-il piraté ? »** Ces commandes montrent qui attend et qui parle, pas si la machine est piratée. Des dizaines de connexions sont normales (navigateur, mises à jour, synchronisation), et un programme malveillant bien fait peut passer inaperçu. Elles servent à repérer un programme ou une adresse que vous ne reconnaissez pas, pour ensuite enquêter.',
        windows:
          '**Vous croiserez aussi `netstat -ano`**, très présent dans les vidéos. C\'est la commande classique, toujours là sous Windows : `-a` ajoute les ports qui attendent, `-n` garde les numéros, `-o` donne le numéro du programme (colonne `PID`). `tasklist` ou `Get-Process -Id 1234` donne ensuite son nom.\n\n**« Mon PC est-il piraté ? »** Ces commandes montrent qui attend et qui parle, pas si la machine est piratée. Des dizaines de connexions sont normales (navigateur, mises à jour, synchronisation), et un programme malveillant bien fait peut passer inaperçu. Elles servent à repérer un programme ou une adresse que vous ne reconnaissez pas, pour ensuite enquêter.',
      },
    },
    {
      type: 'info',
      content:
        '**Quelques ports à connaître.**\n• 22 : SSH, la porte des administrateurs.\n• 80 et 443 : les sites web.\n• 3306 et 5432 : les bases de données MySQL et PostgreSQL.\n• 6379 : Redis, une mémoire rapide pour les sites. Dans sa configuration d\'origine, il ne demande aucun mot de passe.\n• 3389 : le bureau à distance de Windows.',
    },
    {
      type: 'warning',
      content:
        'Regarder les ports de **sa** machine est toujours permis. Essayer un par un les ports d\'une machine qui n\'est pas à vous (un « scan ») demande un accord écrit de son propriétaire. Sans accord, la justice peut y voir une tentative d\'intrusion.',
    },
    {
      type: 'tip',
      content:
        'La vraie réparation se fait dans la configuration du programme : on le fait écouter sur `127.0.0.1`. Le pare-feu, que vous verrez bientôt, est la deuxième barrière. On garde les deux.',
    },
  ],
  exercise: {
    instruction: 'Un service de ce serveur est offert à tous les réseaux par erreur. Trouvez-le, et consignez votre constat.',
    hint: 'Pour chaque port, posez deux questions : qui peut l\'atteindre, et est-ce voulu ?',
    steps: [
      {
        instruction: 'Affichez tous les ports qui attendent une connexion, avec leurs numéros.',
        hint: 'Il faut trois idées : TCP, en attente, en chiffres.',
        hintByEnv: { macos: 'Les services appartiennent à d\'autres comptes : il faut les droits d\'administrateur pour les voir.', windows: 'Le paramètre `-State` choisit les connexions à montrer.' },
        check: (ctx) => ['22', '443', '3306', '6379'].every((p) => shownLines(ctx).some((l) => new RegExp(`[:\\s]${p}\\s`).test(`${l} `))),
        warn: (ctx) => {
          if (ctx.env === 'linux' && /\bss\b/.test(ctx.command)) return shownLines(ctx).some((l) => l.includes(':redis') || l.includes(':https')) ? 'Des noms à la place des numéros : ajoutez l\'option qui garde les chiffres.' : 'Il manque des ports. Demandez ceux qui **attendent**, pas les connexions en cours.';
          return ctx.env === 'macos' && /\blsof\b/.test(ctx.command) && !/sudo/.test(ctx.command) ? 'Vous ne voyez que vos propres programmes. Recommencez avec les droits d\'administrateur.' : undefined;
        },
      },
      {
        instruction: 'Rappel : seuls le site et SSH doivent se voir de l\'extérieur. Quel **numéro de port** est ouvert à tous, et ne devrait pas ? Écrivez-le dans `constat.md`, dans votre dossier personnel.',
        hint: 'Regardez l\'adresse devant chaque port. `127.0.0.1` est à l\'abri.',
        check: hasPort,
        warn: (ctx) => {
          const text = finding(ctx);
          if (pasted(text)) return PASTED;
          if (mentions(text, '3306')) return 'La base de données écoute sur `127.0.0.1` : seule la machine peut l\'atteindre. Cherchez un port visible de partout, et ne gardez que lui.';
          if (['22', '443'].some((p) => mentions(text, p))) return 'Ce port est ouvert exprès : c\'est le site, ou la porte des administrateurs. Ne gardez que l\'intrus.';
          return misplaced(ctx, PORT_NOTE);
        },
      },
      {
        instruction: 'Quel programme se cache derrière ce port ? Ajoutez son nom à `constat.md`, tel que le système l\'affiche.',
        hint: 'Une option de `ss` nomme les programmes, à condition d\'avoir les droits d\'administrateur.',
        hintByEnv: { macos: 'Le nom est dans la première colonne de votre liste.', windows: 'Relevez le numéro du programme (`OwningProcess`, ou `PID`), puis demandez le nom de ce processus.' },
        // macOS cuts the name to nine letters, as lsof does.
        check: (ctx) => portKept(ctx) && /\bredis(-ser(ver)?)?\b/i.test(finding(ctx)),
        warn: (ctx) => {
          if (!portKept(ctx)) return pasted(finding(ctx)) ? PASTED : WIPED;
          return ctx.env === 'linux' && /\bss\b.*-\w*p/.test(ctx.command) && !/sudo/.test(ctx.command) ? 'Le nom manque : ce programme appartient à un autre compte. Il faut les droits d\'administrateur.' : undefined;
        },
      },
    ],
    setup: openPorts,
    successMessage: 'Bravo ! Redis garde souvent les sessions des clients, et il était offert à tous les réseaux. Un port, un programme, une phrase : voilà un constat que le client comprend.',
  },
};

const VERDICT = 'verdict.txt';
const verdict = ({ state }: ExerciseCheckContext) => noteOf(state, VERDICT);
const senderKept = (ctx: ExerciseCheckContext) => mentions(verdict(ctx), MAIL.sender) && !/^From:/m.test(verdict(ctx));
const hasSender = (ctx: ExerciseCheckContext) => senderKept(ctx) && !mentions(verdict(ctx), MAIL.allowed);

const dnsTrompeurs: Lesson = {
  id: 'dns-domaines-trompeurs',
  title: 'DNS et domaines trompeurs — Qui m\'écrit ?',
  description: 'Interroger un domaine, savoir qui a le droit d\'envoyer des courriels en son nom, et repérer un domaine sosie',
  blocks: [
    {
      type: 'text',
      content:
        'Le **DNS** est l\'annuaire d\'Internet : il transforme un nom, comme `moulin.example`, en adresse. Mais il contient bien plus que des adresses, et tout y est public. C\'est une mine pour l\'attaquant, et un détecteur de mensonges pour le défenseur.\n\n**Les types de fiches utiles.**\n• `A` : l\'adresse du site.\n• `MX` : les serveurs qui **reçoivent** les courriels du domaine.\n• `TXT` : du texte libre. On y publie, entre autres, qui a le droit d\'**envoyer** des courriels.',
    },
    {
      type: 'code',
      content: '$ dig +short moulin.example\n203.0.113.80\n$ dig +short MX moulin.example\n10 mail.moulin.example.\n$ dig +short TXT moulin.example\n"v=spf1 ip4:203.0.113.81 -all"',
      contentByEnv: {
        windows: 'PS> Resolve-DnsName moulin.example -Type MX\nName                           Type TTL  Section NameExchange                   Preference\n----                           ---- ---  ------- ------------                   ----------\nmoulin.example                 MX   299  Answer  mail.moulin.example            10\nPS> Resolve-DnsName moulin.example -Type TXT\nName                           Type TTL  Section Strings\n----                           ---- ---  ------- -------\nmoulin.example                 TXT  299  Answer  {v=spf1 ip4:203.0.113.81 -all}',
      },
      label: 'Trois questions au domaine d\'un moulin',
      labelByEnv: { windows: 'Deux questions au domaine d\'un moulin' },
    },
    {
      type: 'text',
      content:
        '**Lire la fiche SPF.** Le texte qui commence par `v=spf1` est la liste des expéditeurs autorisés.\n• `ip4:203.0.113.81` : cette adresse a le droit d\'écrire au nom du domaine.\n• `include:…` : la liste d\'un prestataire compte aussi.\n• `-all` : refusez tous les autres. `~all` est plus souple : acceptez, mais méfiez-vous.\n\nDans un courriel, la ligne `From:` est écrite par l\'expéditeur : elle peut mentir. La ligne `Received:` la plus haute est ajoutée par **votre** serveur : elle donne la vraie adresse d\'où vient le message. Il suffit de comparer cette adresse avec la liste.',
    },
    {
      type: 'text',
      content:
        '**Les domaines sosies.** Pour un site piégé, l\'attaquant ne peut pas prendre le vrai domaine : il ne lui appartient pas. Il en achète un qui lui ressemble.\n• Un caractère remplacé : le chiffre `0` pour la lettre `o`, `rn` pour `m`.\n• Un mot ajouté : `moulin-paiement.example`.\n• Le vrai nom placé au mauvais endroit : `moulin.example.pirate.example` appartient à `pirate.example`. Un nom se lit **de droite à gauche**.',
    },
    {
      type: 'warning',
      content:
        'Le cadenas du navigateur, ou le `https` de l\'adresse, ne prouve pas que le site est honnête. Il dit seulement que la conversation avec **ce** domaine est chiffrée. Un domaine sosie obtient le sien gratuitement, en deux minutes.',
    },
    {
      type: 'tip',
      content:
        'Deux autres fiches complètent SPF : **DKIM** signe chaque message, et **DMARC** relie le tout à la ligne `From:`. SPF seul ne suffit pas : il contrôle le serveur qui envoie, pas le nom que le lecteur voit. Un domaine sans DMARC se laisse donc imiter. C\'est un constat facile à trouver, et gratuit à réparer.',
    },
  ],
  exercise: {
    instruction: 'Le message de `courriel.txt` vient-il vraiment du Fournil ? Trouvez deux preuves, et écrivez-les dans `verdict.txt`.',
    hint: 'Lisez d\'abord le message en entier. Deux détails ne vont pas : son origine, et son lien.',
    steps: [
      {
        instruction: 'Le message se dit envoyé par `fournil.example`. Demandez à ce domaine la liste des serveurs qui ont le droit d\'écrire en son nom.',
        hint: 'Cette liste est du texte libre : choisissez le bon type de fiche.',
        check: (ctx) => shownLines(ctx).some((l) => l.includes('v=spf1') && l.includes(MAIL.allowed)),
        warn: (ctx) => {
          if (!/^(dig|nslookup|resolve-dnsname)\b/i.test(ctx.command.trim())) return undefined;
          if (/moulin/i.test(ctx.command)) return 'C\'est le domaine de la théorie. Interrogez celui de l\'expéditeur.';
          return mentions(ctx.command, MAIL.real) ? 'Vous avez bien interrogé le domaine, mais pas le bon type de fiche. Relisez les trois types de la théorie.' : 'Vérifiez le nom du domaine, lettre par lettre.';
        },
      },
      {
        instruction: 'Comparez avec l\'origine réelle du message. Le serveur qui l\'a envoyé est-il dans la liste ? Écrivez l\'adresse de ce **serveur non autorisé** dans `verdict.txt`.',
        hint: 'L\'origine réelle est sur la ligne `Received:` du message.',
        check: hasSender,
        warn: (ctx) => {
          if (/^From:/m.test(verdict(ctx))) return 'C\'est une copie du message. Un verdict tient en une ligne : gardez seulement l\'adresse.';
          if (mentions(verdict(ctx), MAIL.allowed)) return 'Cette adresse est justement celle qui a le droit d\'écrire. Cherchez d\'où vient **ce** message, et ne gardez que cette adresse.';
          return misplaced(ctx, VERDICT);
        },
      },
      {
        instruction: 'Dernière preuve : le lien ne mène pas au Fournil. Ajoutez à `verdict.txt` le **domaine** trompeur, exactement comme il est écrit.',
        hint: 'Comparez les deux domaines caractère par caractère. Certains chiffres ressemblent à des lettres.',
        check: (ctx) => senderKept(ctx) && mentions(verdict(ctx), MAIL.fake),
        warn: (ctx) => (senderKept(ctx) ? (mentions(verdict(ctx), MAIL.real) ? 'Vous avez écrit le vrai domaine. Regardez de près le dernier caractère avant le point, dans le lien.' : undefined) : WIPED),
      },
    ],
    setup: strangeMail,
    successMessage: 'Bravo ! Un expéditeur non autorisé et un `1` à la place d\'un `l` : le client ne paiera pas. Le bon réflexe ensuite : appeler le Fournil à un numéro déjà connu, jamais à celui du message.',
  },
};

export const securiteReseau: Module = {
  id: 'securite-reseau',
  title: 'Sécurité réseau',
  description: 'Ce qu\'une machine montre au réseau : adresses, ports ouverts, domaines trompeurs, empreintes de serveurs, pare-feu, et que faire quand un PC est piraté, sur des machines fictives',
  iconName: 'Network',
  color: '#14b8a6',
  level: 5,
  prerequisites: ['permissions', 'redirection', 'reseau'],
  unlocks: [],
  lessons: [adressesReseau, portsExposes, dnsTrompeurs, empreinteServeur, pareFeu, missionReseau, missionPiratage],
};
