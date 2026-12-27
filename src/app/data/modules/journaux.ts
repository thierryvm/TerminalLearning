/**
 * Module « Journaux et détection » (level 5): the defender's side. Read a log,
 * check who logged in, spot a brute-force attack, follow it on the web site,
 * then lead an investigation alone. Everything is simulated.
 * Text in French here, English in i18n/lessons/journaux.ts (same blocks, same order).
 */
import type { Lesson, Module } from '../curriculum';
import { homeFileContent } from '../exerciseSteps';
import { INTRUDER, nightLogins, SERVER_LOG, serverJournal } from '../journauxSetup';
import { forceBrute, journalWeb } from './journauxAnalyse';
import { shownEvents, shownFrom, shownLines, showsExactly } from './journauxChecks';
import { missionEnquete } from './journauxMission';
import { missionAtelierMatin } from './missionAtelierMatin';
import { output } from './offensiveChecks';

const LAST_FIVE = SERVER_LOG.split('\n').slice(-5);

const lireUnJournal: Lesson = {
  id: 'lire-un-journal',
  title: 'Lire un journal — La mémoire de la machine',
  description: 'Où sont les journaux, comment se lit une ligne, et comment trouver la bonne parmi des milliers',
  blocks: [
    {
      type: 'text',
      content:
        'Une machine note tout ce qui lui arrive : un service qui démarre, une personne qui se connecte, une panne. Ces notes s\'appellent les **journaux** (en anglais, « logs »). Pendant une attaque, c\'est souvent le seul témoin.\n\nChaque ligne répond aux mêmes questions : **quand**, **quelle machine**, **quel programme**, et **ce qui s\'est passé**.',
    },
    {
      type: 'code',
      content: '$ sudo journalctl -n 2\nDec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\nDec 14 08:02:13 boulangerie systemd-logind[688]: New session 42 of user user.',
      contentByEnv: {
        macos: '$ tail -n 2 journaux/serveur.log\nDec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\nDec 14 08:02:13 boulangerie systemd-logind[688]: New session 42 of user user.',
        windows: 'PS> Get-WinEvent -LogName System -MaxEvents 1\n\n   ProviderName: Service Control Manager\n\nTimeCreated                     Id LevelDisplayName Message\n-----------                     -- ---------------- -------\n12/14/2026 7:58:41 AM         7036 Information      The Print Spooler service entered the running state.',
      },
      label: 'Les dernières lignes du journal',
      labelByEnv: { windows: 'Le dernier événement du journal System' },
    },
    {
      type: 'text',
      content:
        '**Où regarder sous Linux.** `journalctl` lit le journal du système. Il faut `sudo` pour voir les lignes des autres comptes. Sans option, il affiche tout : apprenez à couper.\n• `-n 2` : seulement les 2 dernières lignes.\n• `-u cron` : seulement un service, ici `cron`. C\'est le nom du service, pas toujours celui écrit dans la ligne : les lignes `sshd` viennent du service `ssh`.\n• `-p warning` : seulement ce qui est grave, à partir de ce niveau.\n• `--since "1 hour ago"` : seulement depuis une heure.\n\nBeaucoup de programmes écrivent aussi dans des fichiers, sous `/var/log`. Le site web y a son dossier, par exemple `/var/log/nginx`.',
      contentByEnv: {
        macos:
          '**Où regarder.** Le journal d\'un Mac se lit avec l\'application Console, ou avec `log show`. Il compte des millions de lignes. En sécurité, vous lirez surtout les journaux des **serveurs**, presque toujours sous Linux, exportés dans un fichier. C\'est le cas ici.\n• `tail -n 2` : seulement les 2 dernières lignes d\'un fichier.\n• `grep CRON` : seulement les lignes d\'un programme, ici `CRON`.\n• `grep "New session"` : seulement les lignes qui contiennent ces mots, dans cet ordre. Les guillemets gardent les mots ensemble.',
        windows:
          '**Où regarder sous Windows.** Windows range ses événements dans plusieurs journaux : `System` (le système), `Application` (les programmes) et `Security` (les connexions). `Get-WinEvent` les lit, du plus récent au plus ancien.\n• `-LogName Application` : choisit le journal.\n• `-MaxEvents 1` : seulement le dernier événement.\n• `-FilterHashtable @{ LogName=\'Application\'; Level=3 }` : un filtre, entre `@{` et `}`, avec un point-virgule entre les conditions.\n\nLe journal `Security` demande un PowerShell ouvert en administrateur.',
      },
    },
    {
      type: 'info',
      content:
        '**Les niveaux de gravité**, du pire au plus banal : `emerg`, `alert`, `crit`, `err` (erreur), `warning` (avertissement), `notice`, `info`, `debug`. `-p warning` garde ce niveau **et tous ceux qui sont pires**. Commencez toujours par les erreurs : elles tiennent souvent sur un écran.',
      contentByEnv: {
        macos:
          '**Les mots qui comptent.** Dans un fichier, le niveau de gravité n\'est pas toujours écrit. Cherchez les mots des pannes : `error`, `failed`, `denied`, `Failed to start` (un service n\'a pas démarré). `grep -i` ignore les majuscules et les trouve sous toutes leurs formes.',
        windows:
          '**Les niveaux de gravité** sont des numéros dans un filtre : `Level=1` (critique), `Level=2` (erreur), `Level=3` (avertissement), `Level=4` (information). Chaque type d\'événement a aussi un numéro, son `Id` : cherchez-le sur Internet, sa signification est documentée par Microsoft.',
      },
    },
    {
      type: 'warning',
      content:
        'Un attaquant qui devient administrateur peut effacer les journaux. Un trou de deux heures dans un journal est donc déjà un indice. La parade : envoyer une copie de chaque ligne vers une **autre** machine, au moment où elle est écrite. Vérifiez aussi l\'heure des machines : si leurs horloges diffèrent, l\'enquête mélange tout.',
    },
    {
      type: 'tip',
      content:
        'Un journal contient des données personnelles : des comptes, des adresses, des horaires. Le RGPD s\'applique. On ne le garde pas « au cas où » pour toujours : la CNIL conseille une durée de six mois à un an dans la plupart des cas. Et on ne le lit que si c\'est son travail.',
    },
  ],
  exercise: {
    instruction: 'Vous arrivez au travail et la boulangerie dit : « le site est bizarre depuis cette nuit ». Interrogez le journal du serveur.',
    instructionByEnv: { windows: 'Vous arrivez au travail et la boulangerie dit : « la machine est bizarre depuis cette nuit ». Interrogez les journaux de Windows.' },
    hint: 'La théorie montre chaque filtre avec un autre exemple : à vous de l\'adapter.',
    steps: [
      {
        instruction: 'Commencez par la fin : affichez les 5 dernières lignes du journal, ni plus ni moins.',
        instructionByEnv: {
          macos: 'Commencez par la fin : affichez les 5 dernières lignes de `journaux/serveur.log`, ni plus ni moins.',
          windows: 'Commencez par la fin : affichez les 5 derniers événements du journal `System`, ni plus ni moins.',
        },
        hint: 'Une option donne le nombre de lignes. Et ce journal ne se montre qu\'à l\'administrateur.',
        hintByEnv: { macos: 'La commande qui montre la fin d\'un fichier prend une option pour le nombre de lignes.', windows: 'Deux paramètres : le nom du journal, puis le nombre maximum d\'événements.' },
        check: (ctx) => {
          if (ctx.env === 'windows') return shownEvents(ctx).length === 5 && shownEvents(ctx)[0] === 7036;
          const shown = shownFrom(SERVER_LOG, ctx);
          return shown.length === 5 && shown.every((l) => LAST_FIVE.includes(l));
        },
        warn: ({ env, lines, command }) =>
          env === 'linux' && /^journalctl/.test(command.trim()) && !output(lines).includes('boulangerie')
            ? 'Le journal vous cache les lignes des autres comptes : recommencez avec les droits d\'administrateur.'
            : undefined,
      },
      {
        instruction: 'Qui est entré par SSH ? N\'affichez que les lignes de ce service, toutes ses lignes.',
        instructionByEnv: {
          macos: 'Qui est entré par SSH ? N\'affichez que les lignes de ce programme, qui s\'appelle `sshd` dans le journal.',
          windows: 'Qui est entré sur la machine ? Affichez tout le journal qui garde les connexions, et seulement lui.',
        },
        hint: 'Une option choisit le service. Celui-ci s\'appelle `ssh`.',
        hintByEnv: { macos: 'Cherchez le nom du programme dans le fichier.', windows: 'La théorie cite trois journaux. L\'un d\'eux parle des connexions.' },
        check: (ctx) =>
          ctx.env === 'windows'
            ? shownEvents(ctx).length === 6 && shownEvents(ctx).every((id) => id === 4624 || id === 4625)
            : showsExactly(SERVER_LOG, (l) => l.includes(' sshd['), ctx),
        warn: ({ env, lines, command }) => {
          if (env !== 'linux' || output(lines).includes('boulangerie')) return undefined;
          if (/^journalctl/.test(command.trim())) return 'Le journal vous cache les lignes des autres comptes : recommencez avec les droits d\'administrateur.';
          return /journalctl\b.*(-u|--unit)/.test(command) ? 'Aucune ligne : vérifiez le nom du service.' : undefined;
        },
      },
      {
        instruction: 'Une connexion à 02:31, quand tout le monde dort : notez-la, vous y reviendrez. Autre chose est en panne. N\'affichez que les erreurs du journal : quel service n\'a pas démarré ?',
        instructionByEnv: {
          macos: 'Une connexion à 02:31, quand tout le monde dort : notez-la, vous y reviendrez. Autre chose est en panne. Affichez la seule ligne qui dit qu\'un service n\'a pas démarré.',
          windows: 'Une connexion à 2 h 31, quand tout le monde dort : notez-la, vous y reviendrez. Autre chose est en panne. N\'affichez que les erreurs du journal `System` : quel service n\'a pas démarré ?',
        },
        hint: 'Filtrez par gravité, à partir du niveau des erreurs. Son nom est dans la liste des niveaux.',
        hintByEnv: { macos: 'La théorie donne les mots exacts que le système écrit dans ce cas.', windows: 'Un filtre avec deux conditions : le journal, et le numéro du niveau « erreur ».' },
        check: (ctx) =>
          ctx.env === 'windows'
            ? shownEvents(ctx).length === 1 && shownEvents(ctx)[0] === 7000
            : showsExactly(SERVER_LOG, (l) => l.includes('Failed to start'), ctx),
        warn: (ctx) =>
          ctx.env === 'linux' && shownFrom(SERVER_LOG, ctx).length > 1 && /-p|--priority/.test(ctx.command)
            ? 'Vous voyez aussi des lignes moins graves. Choisissez le niveau des erreurs, un cran au-dessus de `warning`.'
            : undefined,
      },
    ],
    setup: serverJournal,
    successMessage: 'Bravo ! La sauvegarde de nuit a échoué, et quelqu\'un est entré à 02:31. En trois filtres, vous êtes passé d\'un « c\'est bizarre » à deux faits précis. La suite de l\'enquête : qui était-ce ?',
  },
};

const PROOF = 'preuves.txt';
const proof = (ctx: { state: Parameters<typeof homeFileContent>[0] }): string => homeFileContent(ctx.state, PROOF) ?? '';

const connexions: Lesson = {
  id: 'connexions',
  title: 'Qui est entré ? — Lire les connexions',
  description: 'Qui est connecté maintenant, qui l\'a été, depuis où, et comment mettre cette preuve à l\'abri',
  blocks: [
    {
      type: 'text',
      content:
        'Un attaquant préfère un vrai compte à une faille : avec le mot de passe d\'un employé, il ressemble à un employé. On le repère à ce qui ne colle pas : **l\'heure**, **l\'adresse d\'origine**, **la durée**. Il faut donc connaître la vie normale du compte pour voir l\'anomalie.',
    },
    {
      type: 'code',
      content: '$ last user\nuser     pts/0        192.168.1.20     Mon Dec 14 08:02   still logged in\nuser     pts/0        192.168.1.20     Fri Dec 11 08:04 - 17:12  (09:08)\nuser     pts/0        192.168.1.20     Thu Dec 10 08:01 - 17:34  (09:33)\n\nwtmp begins Tue Dec  1 00:00:00 2026',
      contentByEnv: {
        macos: '$ last user\nuser       ttys000  192.168.1.20           Mon Dec 14 08:02   still logged in\nuser       ttys000  192.168.1.20           Fri Dec 11 08:04 - 17:12  (09:08)\nuser       ttys000  192.168.1.20           Thu Dec 10 08:01 - 17:34  (09:33)\n\nwtmp begins Tue Dec  1 00:00:00 2026',
        windows: 'PS> Get-WinEvent -FilterHashtable @{ LogName=\'Security\'; Id=4625 } -MaxEvents 1 | Format-List\n\nTimeCreated  : 12/14/2026 2:30:28 AM\nProviderName : Microsoft-Windows-Security-Auditing\nId           : 4625\nMessage      : An account failed to log on.\n\n               Logon Type:              10\n               Account Name:            Administrator\n               Source Network Address:  203.0.113.66',
      },
      label: 'L\'historique d\'un compte',
      labelByEnv: { windows: 'Un échec de connexion, en détail' },
    },
    {
      type: 'text',
      content:
        '**Deux commandes, deux questions.**\n• `who` : qui est là **en ce moment** ? Entre parenthèses, l\'adresse d\'où vient la personne.\n• `last` : qui est **venu**, du plus récent au plus ancien, avec la durée. `last user` ne garde qu\'un compte. `still logged in` veut dire : toujours connecté.\n\nLes adresses en `192.168.` ou `10.` viennent du réseau interne. Ici, toute autre adresse vient d\'Internet : est-ce normal pour ce compte ?',
      contentByEnv: {
        windows:
          '**Deux commandes, deux questions.**\n• `query user` : qui est là **en ce moment** ? `console` désigne l\'écran de la machine, `rdp-tcp` le bureau à distance.\n• `Get-WinEvent` avec un filtre sur `Id` : qui est **venu** ? `4624` est une connexion réussie, `4625` un échec.\n\nLe tableau coupe le message à sa première ligne. Ajoutez `| Format-List` pour le lire en entier, avec l\'adresse d\'origine. Ici, les messages sont raccourcis : les vrais font une trentaine de lignes. `Logon Type: 10` veut dire bureau à distance.\n\nLes adresses en `192.168.` ou `10.` viennent du réseau interne. Ici, toute autre adresse vient d\'Internet : est-ce normal pour ce compte ?',
      },
    },
    {
      type: 'info',
      content:
        '**D\'abord la preuve, ensuite la réparation.** Le réflexe est de couper la session tout de suite. Prenez avant cela dix secondes pour copier ce que vous voyez dans un fichier, avec `>`, par exemple `who > sessions.txt`. Une fois la machine redémarrée ou réinstallée, ces traces n\'existent plus. Dans une vraie affaire, copiez-les sur une autre machine.',
      contentByEnv: {
        windows:
          '**D\'abord la preuve, ensuite la réparation.** Le réflexe est de couper la session tout de suite. Prenez avant cela dix secondes pour copier ce que vous voyez dans un fichier, avec `>`, par exemple `query user > sessions.txt`. Une fois la machine redémarrée ou réinstallée, ces traces n\'existent plus. Dans une vraie affaire, copiez-les sur une autre machine.',
      },
    },
    {
      type: 'warning',
      content:
        'Une adresse n\'est pas une personne. L\'attaquant passe presque toujours par la machine d\'une autre victime ou par un réseau qui le masque. N\'attaquez jamais « en retour » : c\'est interdit, et vous viseriez sans doute un innocent. Votre rôle est de protéger, de noter, puis de prévenir votre responsable et les autorités.',
    },
    {
      type: 'tip',
      content:
        'Les serveurs Windows, eux, donnent un numéro à chaque événement. Cinq à connaître : `4624` (connexion réussie), `4625` (connexion ratée), `4720` (un compte a été créé), `4672` (une connexion avec des droits d\'administrateur) et `1102` (le journal de sécurité a été effacé). Le dernier devrait toujours réveiller quelqu\'un.',
      contentByEnv: {
        windows: 'Autres numéros à connaître : `4720` (un compte a été créé), `4672` (une connexion avec des droits d\'administrateur) et `1102` (le journal de sécurité a été effacé). Le dernier devrait toujours réveiller quelqu\'un.',
      },
    },
  ],
  exercise: {
    instruction: 'Quelqu\'un est entré cette nuit à 02:31. Trouvez de quel compte il s\'agit, comparez avec ses habitudes, puis mettez la preuve à l\'abri.',
    hint: 'Une commande pour maintenant, une autre pour le passé. La théorie explique les deux.',
    hintByEnv: { windows: 'Une commande pour maintenant, une autre pour le passé. La théorie montre la seconde sur un échec.' },
    steps: [
      {
        instruction: 'Quelles sessions sont ouvertes en ce moment sur la machine ?',
        hint: 'La commande est une question en anglais : « qui ? ».',
        hintByEnv: { windows: 'Deux mots : interroger, puis utilisateur, en anglais.' },
        check: (ctx) => /\b(who|w|query|quser)\b/i.test(ctx.command) && shownLines(ctx).some((l) => /\bdeploy\b/.test(l)),
      },
      {
        instruction: 'Le compte `deploy` est connecté depuis la nuit. Est-ce son habitude ? Affichez l\'historique de ce compte, et de lui seul. Comparez les adresses et les heures.',
        instructionByEnv: { windows: 'Le compte `deploy` est connecté. Depuis où, et est-ce son habitude ? Affichez toutes les connexions **réussies**, en détail, avec l\'adresse d\'origine.' },
        hint: 'La commande de l\'historique accepte le nom d\'un compte.',
        hintByEnv: { windows: 'Reprenez l\'exemple des échecs avec le numéro des réussites, sans limiter le nombre. Pour voir l\'adresse, il faut le message entier.' },
        check: (ctx) => {
          const shown = shownLines(ctx);
          if (ctx.env === 'windows') return shownEvents(ctx).filter((id) => id === 4624).length >= 4 && !shownEvents(ctx).includes(4625) && shown.some((l) => l.includes('Source Network Address')) ;
          return shown.filter((l) => l.startsWith('deploy ')).length === 3 && !shown.some((l) => l.startsWith('user '));
        },
        warn: (ctx) => {
          if (ctx.env === 'windows') return shownEvents(ctx).includes(4624) && !output(ctx.lines).includes('Source Network Address') ? 'Le tableau coupe le message. Demandez le détail en liste pour voir l\'adresse d\'origine.' : undefined;
          const shown = shownLines(ctx);
          if (!/\blast\b/.test(ctx.command) || !shown.some((l) => l.startsWith('user '))) return undefined;
          return shown.some((l) => l.startsWith('deploy ')) ? 'Vous voyez tous les comptes. Ajoutez le nom de celui qui vous intéresse.' : 'Ce compte n\'est pas le bon : l\'étape parle de `deploy`.';
        },
      },
      {
        instruction: 'D\'habitude : le jour, depuis le réseau interne. Cette nuit : depuis Internet. Gardez la preuve : enregistrez cet historique dans le fichier `preuves.txt`, dans votre dossier personnel.',
        hint: 'Rappelez votre dernière commande avec la flèche du haut, puis envoyez son résultat dans un fichier.',
        // The usual address too: a history, not one line copied by hand.
        check: (ctx) => proof(ctx).includes(INTRUDER) && proof(ctx).includes('192.168.1.30') && /\bdeploy\b/.test(proof(ctx)),
        warn: (ctx) => (homeFileContent(ctx.state, PROOF) !== undefined ? 'Le fichier existe, mais il ne contient pas tout l\'historique de `deploy` : la connexion de la nuit et les précédentes, avec leurs adresses. Enregistrez le résultat de l\'étape précédente.' : undefined),
      },
    ],
    setup: nightLogins,
    successMessage: 'Bravo ! Un compte, une heure, une adresse, et une preuve gardée. La suite, dans l\'ordre : couper la session, changer le mot de passe de `deploy`, retirer les clés SSH que vous ne reconnaissez pas, puis chercher ce que l\'attaquant a fait.',
  },
};

export const journaux: Module = {
  id: 'journaux',
  title: 'Journaux et détection',
  description: 'Le côté du défenseur : lire un journal, repérer une intrusion, suivre l\'attaquant et mener l\'enquête, sur des machines fictives',
  iconName: 'ScrollText',
  color: '#0ea5e9',
  level: 5,
  prerequisites: ['permissions', 'redirection', 'reseau'],
  unlocks: [],
  lessons: [lireUnJournal, connexions, forceBrute, journalWeb, missionEnquete, missionAtelierMatin],
};
