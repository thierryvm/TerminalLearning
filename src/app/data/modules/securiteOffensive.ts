/**
 * Module « Sécurité offensive » (level 5): attack to defend better, always on
 * simulated machines and with a written authorisation. Every exercise finds a
 * weakness, then fixes it. Text in French here, English in
 * i18n/lessons/securite-offensive.ts (same blocks, same order).
 */
import type { EnvId, Module } from '../curriculum';
import type { FSNode, TerminalState } from '../commands/types';
import { nodeAt } from '../commands/gitTree';
import { homeFileContent, printedError, systemFile } from '../exerciseSteps';
import { accountOf } from '../commands/account';
import { SITE_DIR, SITE_OWNER } from '../commands/localSite';
import { forgottenSecrets, reconTarget } from '../lessonSetup';
import { durcirUneMachine } from './durcirUneMachine';
import { elevationPrivileges } from './elevationPrivileges';
import { encoderHacherChiffrer } from './encoderHacherChiffrer';
import { output, refused, typedByHand } from './offensiveChecks';
import { missionAtelierSoir } from './missionAtelierSoir';
import { rapportPentest } from './rapportPentest';
import { webLigneDeCommande } from './webLigneDeCommande';

// ── methode-pentest: the test journal ──────────────────────────────────────

/** The scope line: `Scope:` as testers write it, or its French name. */
const PERIMETER = /\bscope\b|p[ée]rim[eè]tre/i;
const journal = (state: TerminalState): string | undefined => homeFileContent(state, 'test.log');
const journalLines = (state: TerminalState): string[] => (journal(state) ?? '').split('\n').map((l) => l.trim());
const scopeLine = (line: string): boolean => PERIMETER.test(line) && /\bboulangerie\.example\b/i.test(line);
/** The journal names the client of the test. */
const journalScoped = (state: TerminalState): boolean => journalLines(state).some(scopeLine);
/** `whoami` was added: a line is the account (`user`, or `poste\user` in a real PowerShell). */
const journalSigned = (state: TerminalState): boolean =>
  journalLines(state).some((l) => [state.user, accountOf(state)].includes(l.split(/[\s:\\]+/).pop() ?? ''));
const TIME = /\b\d{1,2}:\d{2}\b/;
/** `date` (or `Get-Date`) was added: a line holds a time. */
const journalDated = (state: TerminalState): boolean => journalLines(state).some((l) => TIME.test(l));
const JOURNAL_LOST =
  'Le journal a perdu sa ligne `Scope:`. `>` remplace tout le fichier, `>>` ajoute à la fin. Réécrivez le périmètre avec `>`, puis ajoutez le reste avec `>>`.';
/** What blocks the journal whatever comes next: it is gone, or `>` wiped its first line. */
const journalBroken = (state: TerminalState): string | undefined => {
  if (journal(state) === undefined) return 'Le fichier `test.log` n\'existe plus dans votre dossier personnel. Recommencez par la ligne `Scope:`.';
  return journalScoped(state) ? undefined : JOURNAL_LOST;
};

// ── chasse-aux-secrets: the client's web site ──────────────────────────────

const siteFile = (state: TerminalState, env: EnvId, name: string): FSNode | undefined => systemFile(state, ...SITE_DIR[env], name);
const SITE_PATH: Record<EnvId, string> = { linux: '/var/www/site', macos: '/var/www/site', windows: 'site' };
const holdsBackup = (node: FSNode): boolean =>
  node.type === 'file' ? node.content.includes('DB_PASS=Soleil2026') : Object.values(node.children).some(holdsBackup);
/** The forgotten backup is gone from the site, under its name or any other. */
const backupGone = (state: TerminalState, env: EnvId): boolean => {
  const site = nodeAt(state.root, SITE_DIR[env]);
  return siteFile(state, env, '.env.bak') === undefined && !(site && holdsBackup(site));
};
/** Linux/macOS: config.php is still the web server's, it can still read it, and the other accounts have no right on it. */
const configLocked = (state: TerminalState, env: EnvId): boolean => {
  const node = siteFile(state, env, 'config.php');
  return node !== undefined && node.owner === SITE_OWNER[env] && node.permissions[1] === 'r' && node.permissions.slice(7, 10) === '---';
};
/** What stops the hunt whatever comes next: the site or its configuration is gone, or the configuration changed hands. */
function siteBroken(state: TerminalState, env: EnvId): string | undefined {
  if (nodeAt(state.root, SITE_DIR[env])?.type !== 'directory' || !siteFile(state, env, 'config.php')) {
    return `Le site n'est plus complet : \`${SITE_PATH[env]}\` ou son \`config.php\` a disparu, et le site en a besoin pour fonctionner. Cliquez sur « Réinitialiser » pour retrouver le site de départ.`;
  }
  if (env !== 'windows' && nodeAt(state.root, SITE_DIR[env])?.permissions[3] !== 'x') {
    return 'Vous avez changé les droits du dossier `/var/www/site`, et le serveur web ne peut plus y entrer. Remettez le dossier en `755` : seul `config.php` doit changer.';
  }
  const owner = siteFile(state, env, 'config.php')?.owner;
  if (env !== 'windows' && owner !== SITE_OWNER[env]) {
    return `\`config.php\` appartient maintenant à \`${owner}\` : le serveur web ne peut plus le lire. Rendez-le-lui avec \`sudo chown ${SITE_OWNER[env]} /var/www/site/config.php\`.`;
  }
  return undefined;
}

export const securiteOffensive: Module = {
  id: 'securite-offensive',
  title: 'Sécurité offensive',
  description: 'Attaquer pour mieux défendre : la méthode, chercher, prouver, corriger, durcir, écrire le rapport, sur des machines fictives',
  iconName: 'Crosshair',
  color: '#f43f5e',
  level: 5,
  prerequisites: ['permissions', 'variables', 'reseau'],
  unlocks: [],
  lessons: [
    {
      id: 'methode-pentest',
      title: 'La méthode — Un test d\'intrusion, du mandat au rapport',
      description: 'Le cadre légal, les étapes d\'un test et le journal qui prouve chaque geste',
      blocks: [
        {
          type: 'text',
          content:
            'Un test d\'intrusion (en anglais, « pentest ») consiste à attaquer un système **à la demande de son propriétaire**, pour trouver ses failles avant un vrai criminel. Le testeur pense comme un attaquant, mais il travaille pour la défense : chaque faille trouvée finit dans un rapport, avec la façon de la corriger. C\'est l\'esprit de ce module : attaquer pour mieux défendre.',
        },
        {
          type: 'warning',
          content:
            '**Sans autorisation écrite, c\'est un délit.** En France, l\'article 323-1 du Code pénal punit l\'accès frauduleux à un système informatique, même sans dégât. En Belgique, le Code pénal punit aussi l\'intrusion informatique. La loi belge du 26 avril 2024 (NIS2) protège celui qui découvre une faille de bonne foi, mais à des conditions strictes : rester proportionné, la signaler à l\'organisation et au Centre pour la Cybersécurité Belgique dans les 24 heures, puis en détail dans les 72 heures, et ne pas la rendre publique sans l\'accord de ce Centre. « Je voulais juste voir » n\'est pas une défense.',
        },
        {
          type: 'text',
          content:
            '**Les étapes d\'un test.**\n• **Le mandat** : qui autorise, quelles machines (le périmètre), quelles dates, ce qui est interdit (par exemple : pas de déni de service).\n• **La reconnaissance** : qui suis-je sur la machine, quel système, quels comptes, quels programmes tournent.\n• **La recherche de failles** : secrets oubliés, droits trop larges, logiciels pas à jour.\n• **L\'exploitation** : prouver qu\'une faille est réelle, sans casser ni voler de données.\n• **Le rapport** : chaque faille, sa gravité, la preuve, et la correction.',
        },
        {
          type: 'text',
          content:
            'Pendant tout le test, le testeur tient un **journal** : le périmètre (en anglais, le « scope »), qui agit, à quelle heure, et chaque commande importante. Si un incident arrive pendant le test, ce journal prouve ce qui vient de lui et ce qui n\'en vient pas. Le terminal suffit pour le tenir : `>` crée le fichier, `>>` ajoute une ligne à la fin.',
        },
        {
          type: 'code',
          content: '$ echo "Scope: garage.example" > essai.log\n$ whoami >> essai.log\n$ cat essai.log\nScope: garage.example\nuser',
          contentByEnv: {
            windows: 'PS> echo "Scope: garage.example" > essai.log\nPS> Get-Content essai.log\nScope: garage.example',
          },
          label: 'Un journal d\'essai, pour un autre client',
        },
        {
          type: 'tip',
          content: 'Ajoutez l\'heure avec `date >> essai.log`. Attention : `>` à la place de `>>` efface tout ce que le journal contenait.',
          contentByEnv: {
            windows: 'Ajoutez l\'heure avec `Get-Date >> essai.log`, et le compte utilisé avec `whoami >> essai.log`. Attention : `>` à la place de `>>` efface tout ce que le journal contenait.',
          },
        },
        {
          type: 'info',
          content:
            'Dans ce module, toutes les machines sont fictives : elles vivent dans le simulateur, et rien ne sort de votre navigateur. Pour vous entraîner sur de vraies machines, utilisez les plateformes faites pour ça, comme OverTheWire, Root-Me ou TryHackMe : elles vous donnent l\'autorisation et le périmètre.',
        },
      ],
      exercise: {
        instruction: 'Ouvrez le journal de votre premier test, pour le client `boulangerie.example` : le périmètre, votre compte, l\'heure. Puis relisez-le.',
        hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
        steps: [
          {
            instruction: 'Créez le fichier `test.log`, avec le périmètre en première ligne : `Scope: boulangerie.example`.',
            hint: 'La commande qui affiche un texte, le texte entre guillemets, puis le symbole qui crée le fichier.',
            check: (ctx) => journalScoped(ctx.state),
            warn: ({ command, state }) => {
              if (journal(state) !== undefined) return 'Le journal existe, mais sans la bonne première ligne : elle doit dire `Scope: boulangerie.example`, le client de cet exercice.';
              if (/test\.log/.test(command)) return 'Le journal doit être dans votre dossier personnel : revenez-y avec `cd ~`, puis recommencez.';
              if (/^(echo|write-output)\b/i.test(command.trim()) && !/>/.test(command)) return 'Le texte s\'est affiché, mais il n\'est écrit nulle part : ajoutez `> test.log` à la fin.';
              return undefined;
            },
          },
          {
            instruction: 'Ajoutez au journal une ligne avec le nom de votre compte, sans effacer la première.',
            hint: 'La commande qui dit qui vous êtes, puis les deux chevrons qui ajoutent à la fin.',
            check: (ctx) => journalScoped(ctx.state) && journalSigned(ctx.state),
            warn: ({ state }) => journalBroken(state),
          },
          {
            instruction: 'Ajoutez l\'heure de la même façon.',
            hint: 'La commande qui donne la date et l\'heure : son nom est le premier de ces deux mots. Le reste ne change pas.',
            hintByEnv: { windows: 'L\'applet qui donne la date et l\'heure commence par `Get-`. Le reste ne change pas.' },
            check: (ctx) => journalScoped(ctx.state) && journalSigned(ctx.state) && journalDated(ctx.state),
            warn: ({ state }) => journalBroken(state) ?? (journalSigned(state) ? undefined : 'La ligne de votre compte a disparu du journal : ajoutez-la de nouveau, avec les deux chevrons.'),
          },
          {
            instruction: 'Relisez le journal : trois lignes, le périmètre, le compte et l\'heure.',
            hint: 'La commande qui affiche un fichier, puis son nom.',
            // Observation step: any command that prints the whole journal back (cat, Get-Content…), not an echo of the text.
            check: (ctx) =>
              journalScoped(ctx.state) && journalSigned(ctx.state) && journalDated(ctx.state) && !typedByHand(ctx.command) && output(ctx.lines).split('\n').some(scopeLine) && TIME.test(output(ctx.lines)),
            warn: ({ state }) => journalBroken(state) ?? (journalSigned(state) ? undefined : 'La ligne de votre compte a disparu du journal : ajoutez-la de nouveau, avec les deux chevrons.'),
          },
        ],
        successMessage: 'Bravo ! Votre journal est ouvert : le périmètre, le compte et l\'heure. Un testeur y ajoute chaque geste important, jusqu\'au rapport.',
      },
    },
    {
      id: 'reconnaissance',
      title: 'La reconnaissance — Qui suis-je, où suis-je ?',
      description: 'Les premières commandes d\'un testeur sur une machine : identité, système, comptes et programmes',
      blocks: [
        {
          type: 'text',
          content:
            'Arrivé sur une machine, un testeur ne lance pas d\'attaque : il observe. Quatre questions d\'abord. Qui suis-je, et dans quels groupes ? Quel système, en quelle version ? Quels autres comptes existent ? Quels programmes tournent ? Les réponses disent où chercher ensuite, et elles ne laissent presque aucune trace.',
          contentByEnv: {
            windows:
              'Arrivé sur une machine, un testeur ne lance pas d\'attaque : il observe. Quatre questions d\'abord. Qui suis-je ? Quelle machine ? Quels autres comptes existent ? Quels programmes tournent ? Les réponses disent où chercher ensuite, et elles ne laissent presque aucune trace.',
          },
        },
        {
          type: 'code',
          content: '$ id\nuid=1000(user) gid=1000(user) groups=1000(user),27(sudo)\n$ hostname\nterminal-lab',
          contentByEnv: {
            macos: '$ id\nuid=501(user) gid=20(staff) groups=20(staff),80(admin)\n$ uname -s\nDarwin',
            windows: 'PS> whoami\nPS> hostname\nterminal-lab\nPS> Get-ChildItem C:\\Users',
          },
          label: 'Identité et système',
        },
        {
          type: 'text',
          content:
            '`id` en dit plus que `whoami` : votre numéro de compte (uid), et surtout vos **groupes**. Le groupe `sudo` veut dire que ce compte peut devenir administrateur. C\'est la première chose qu\'un attaquant regarde, et la première qu\'un administrateur devrait limiter. `/etc/os-release` donne la version exacte du système : un système trop vieux a des failles connues et publiées.',
          contentByEnv: {
            macos:
              '`id` en dit plus que `whoami` : votre numéro de compte (uid), et surtout vos **groupes**. Le groupe `admin` veut dire que ce compte peut devenir administrateur avec `sudo`. C\'est la première chose qu\'un attaquant regarde, et la première qu\'un administrateur devrait limiter. `uname -a` donne la version du noyau : un système trop vieux a des failles connues et publiées.',
            windows:
              '`whoami` donne le compte, sous la forme `MACHINE\\user` (le simulateur n\'affiche que le nom). Sur un vrai Windows, `whoami /groups` liste ses groupes : le groupe `Administrateurs` veut dire que ce compte peut tout faire sur la machine. Le dossier `C:\\Users` montre les comptes qui se sont déjà connectés.',
          },
        },
        {
          type: 'code',
          content: '# Les comptes des programmes : leur ligne finit par nologin\n$ grep nologin /etc/passwd\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin',
          contentByEnv: {
            macos: '$ ps aux',
            windows: 'PS> Get-Process',
          },
          label: 'Les comptes et les programmes',
          labelByEnv: { macos: 'Les programmes qui tournent', windows: 'Les programmes qui tournent' },
        },
        {
          type: 'text',
          content:
            '`/etc/passwd` liste tous les comptes, et tout le monde peut le lire : c\'est normal. Chaque ligne donne le nom, l\'uid, le dossier personnel et, tout à la fin, le shell. Les comptes qui finissent par `nologin` servent aux programmes : personne ne s\'y connecte. Ceux qui finissent par `/bin/bash` peuvent ouvrir une session. Un compte de service, qui installe un site par exemple, ne devrait pas en faire partie : c\'est une porte d\'entrée de trop. Les mots de passe, eux, sont dans `/etc/shadow`, qu\'un simple compte ne peut pas lire.',
          contentByEnv: {
            macos:
              '`ps aux` liste tous les programmes en cours, avec leur propriétaire. Un programme qui tourne en `root` et que vous pouvez modifier est une faille classique. Sur un Mac, les comptes ne sont pas dans `/etc/passwd` mais dans une base à part : `dscl . list /Users` les affiche.',
            windows:
              '`Get-Process` liste les programmes en cours. Sur un vrai Windows, `Get-LocalUser` liste les comptes locaux, et `Get-Service` les services : un service qui tourne en administrateur et dont le programme est modifiable par tous est une faille classique.',
          },
        },
        {
          type: 'tip',
          content: 'Complétez avec `uname -a` (le noyau), `ps aux` (les programmes et leur propriétaire) et `sudo -l` (ce que `sudo` vous permet). Notez chaque réponse dans votre journal.',
          contentByEnv: {
            macos: 'Complétez avec `hostname` (le nom de la machine) et `sudo -l` (ce que `sudo` vous permet). Notez chaque réponse dans votre journal.',
            windows: 'Complétez avec `$env:COMPUTERNAME` et `Get-Process`. Notez chaque réponse dans votre journal.',
          },
        },
        {
          type: 'warning',
          content:
            '**Côté défense.** Donnez le groupe `sudo` à ceux qui en ont besoin, pas à tous. Retirez le shell des comptes de service (`sudo usermod -s /usr/sbin/nologin svc-web`). Gardez le système à jour : la version que vous venez de lire, un attaquant la lit aussi.',
          contentByEnv: {
            macos:
              '**Côté défense.** Ne travaillez pas au quotidien avec un compte `admin` : créez un compte standard et gardez l\'admin pour les installations. Gardez macOS à jour : la version que vous venez de lire, un attaquant la lit aussi.',
            windows:
              '**Côté défense.** Ne travaillez pas au quotidien avec un compte administrateur : créez un compte standard et gardez l\'admin pour les installations. Gardez Windows à jour : la version de la machine, un attaquant la lit aussi.',
          },
        },
      ],
      exercise: {
        instruction: 'Faites la reconnaissance du serveur à auditer : qui vous êtes et dans quels groupes, quel système tourne, et quels comptes peuvent ouvrir une session.',
        instructionByEnv: {
          macos: 'Faites la reconnaissance de la machine à auditer : qui vous êtes et dans quels groupes, quel système tourne, et quels programmes sont en cours.',
          windows: 'Faites la reconnaissance du poste à auditer : votre compte, les comptes qui s\'y sont déjà connectés, et les programmes en cours.',
        },
        hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
        steps: [
          {
            instruction: 'Qui êtes-vous ? Affichez votre numéro de compte et vos groupes. Celui qui permet de devenir administrateur est dans la liste.',
            instructionByEnv: { windows: 'Qui êtes-vous ? Affichez le nom de votre compte.' },
            hint: 'Deux lettres suffisent : c\'est la première commande de la théorie.',
            hintByEnv: { windows: 'La première commande de la théorie : elle demande en anglais qui vous êtes, en un seul mot.' },
            // Observation steps: what was printed counts, whatever the command (id, id -Gn…).
            check: ({ env, lines, state }) => {
              const shown = output(lines);
              if (env === 'linux') return /\b27\(sudo\)|^user( \S+)* sudo\b/m.test(shown);
              if (env === 'macos') return /\b80\(admin\)/.test(shown);
              return !printedError(lines) && shown.split('\n').some((l) => l.trim() === state.user || l.trim().endsWith(`\\${state.user}`));
            },
            warn: ({ command, env }) =>
              env === 'windows' && /^id\b/.test(command.trim()) ? 'Sous Windows, `id` n\'existe pas : la théorie donne la commande qui le remplace.' : undefined,
          },
          {
            instruction: 'Quel système, et en quelle version ? Affichez le fichier qui le dit.',
            instructionByEnv: {
              macos: 'Quel système, et en quelle version ? Demandez tout ce que le noyau sait dire de lui. Celui d\'un Mac s\'appelle Darwin.',
              windows: 'Quels comptes ont déjà utilisé ce poste ? Listez le dossier où Windows range leurs fichiers.',
            },
            hint: 'La théorie donne le nom du fichier : il est dans `/etc`, avec le mot anglais pour une version.',
            hintByEnv: {
              macos: 'La théorie utilise une option qui ne donne que le nom. Une autre, `-a`, donne tout.',
              windows: 'La commande qui liste un dossier, puis le chemin que donne la théorie, sous `C:\\`.',
            },
            check: ({ env, lines }) => {
              const shown = output(lines);
              if (env === 'linux') return /Ubuntu 24\.04|VERSION_ID="?24\.04/.test(shown);
              if (env === 'macos') return /Darwin.*\d+\.\d+/.test(shown);
              return /Directory: C:\\Users\s*$/m.test(shown);
            },
            warn: ({ env, lines }) =>
              env === 'macos' && output(lines).trim() === 'Darwin'
                ? 'C\'est le nom du système, sans sa version : une autre option de la même commande donne tout.'
                : undefined,
          },
          {
            instruction: 'Quels comptes peuvent ouvrir une session ? Affichez leurs lignes dans `/etc/passwd`. L\'un d\'eux ne devrait pas en avoir le droit : lequel ?',
            instructionByEnv: {
              macos: 'Quels programmes tournent, et pour quel compte ? Affichez-les tous.',
              windows: 'Quels programmes tournent ? Affichez-les.',
            },
            hint: 'La théorie cherche les comptes sans session. Cherchez l\'autre fin de ligne : le nom du shell.',
            hintByEnv: {
              macos: 'La commande des processus, avec ses trois lettres pour tout voir.',
              windows: 'L\'applet des processus, vue dans la théorie et dans le module Processus.',
            },
            check: ({ env, lines }) => {
              const shown = output(lines);
              if (env === 'linux') return /(^|:)deploy:x:1002:/m.test(shown);
              if (env === 'macos') return /\bPID\b/.test(shown) && /COMMAND/.test(shown);
              return /ProcessName|Image Name/.test(shown);
            },
          },
        ],
        setup: reconTarget,
        successMessage: 'Bravo ! Vous savez qui vous êtes, où vous êtes et qui d\'autre vit sur la machine. C\'est la base de tout le reste : notez-le dans votre journal.',
      },
    },
    {
      id: 'chasse-aux-secrets',
      title: 'La chasse aux secrets — Mots de passe oubliés',
      description: 'Trouvez les copies de sauvegarde et les fichiers de configuration qui trahissent un mot de passe, puis refermez-les',
      blocks: [
        {
          type: 'text',
          content:
            'La faille la plus fréquente n\'est pas un exploit savant : c\'est un mot de passe oublié dans un fichier. Une copie de sauvegarde (`.bak`, `.old`, `~`), un fichier `.env`, une configuration lisible par tous, un historique de commandes. Un testeur les cherche avec deux commandes déjà connues : `find` pour les noms, `grep` pour le contenu.',
          contentByEnv: {
            windows:
              'La faille la plus fréquente n\'est pas un exploit savant : c\'est un mot de passe oublié dans un fichier. Une copie de sauvegarde (`.bak`, `.old`), un fichier `.env`, une configuration lisible par tous, un historique de commandes. Un testeur les cherche avec deux commandes : `Get-ChildItem` pour les noms, `Select-String` pour le contenu.',
          },
        },
        {
          type: 'code',
          content: '# Par le nom : tous les fichiers PHP d\'un autre site\n$ find /srv/exemple -name "*.php"\n/srv/exemple/reglages.php\n\n# Par le contenu : qui parle d\'un utilisateur ?\n$ grep -ri user /srv/exemple\n/srv/exemple/ancien.sql:CREATE USER boutique;\n/srv/exemple/reglages.php:$db_user = \'boutique\';',
          contentByEnv: {
            windows: '# Par le nom : tous les fichiers PHP d\'un autre site\nPS> Get-ChildItem -Recurse -Force -Filter *.php exemple\n\n# Par le contenu : une ligne d\'un fichier\nPS> Select-String -Path exemple\\reglages.php -Pattern user\nexemple\\reglages.php:3:$db_user = \'boutique\';',
          },
          label: 'Chercher par le nom, puis par le contenu',
        },
        {
          type: 'text',
          content:
            '`-name "*.php"` cherche les noms qui finissent par `.php` ; les guillemets empêchent le shell de remplacer l\'étoile avant `find`. `grep -r` fouille tout un dossier, `-i` ignore les majuscules : `user` trouve `USER` et `db_user`. Pour un mot de passe, le mot à chercher est `pass` : il couvre `password` et `passwd`. Sur un vrai serveur, ajoutez `2>/dev/null` pour cacher les dossiers qui vous sont interdits.',
          contentByEnv: {
            windows:
              '`-Recurse` descend dans les sous-dossiers, `-Force` montre aussi les fichiers cachés. `Select-String` ignore les majuscules par défaut : `user` trouve `USER` et `db_user`. Il donne le fichier, le numéro de ligne, puis la ligne. Pour un mot de passe, le mot à chercher est `pass` : il couvre `password` et `passwd`.',
          },
        },
        {
          type: 'warning',
          content:
            '**Pourquoi c\'est grave.** `/var/www/site` est le dossier que le serveur web publie. Une copie oubliée là est donc téléchargeable par n\'importe qui, depuis Internet : il suffit de deviner son nom. Et une configuration en `-rw-r--r--` est lisible par tous les comptes du serveur : un compte piraté suffit pour lire le mot de passe de la base de données.',
          contentByEnv: {
            windows:
              '**Pourquoi c\'est grave.** Le dossier `site` est celui que le serveur web publie. Une copie oubliée là est donc téléchargeable par n\'importe qui, depuis Internet : il suffit de deviner son nom. Et les mots de passe qu\'elle contient se lisent en clair.',
          },
        },
        {
          type: 'text',
          content:
            '**Côté défense.**\n• Une copie de sauvegarde n\'a rien à faire dans le dossier publié : supprimez-la, ou rangez-la ailleurs.\n• La configuration ne doit être lisible que par le serveur web : `chmod 640` la ferme aux autres comptes.\n• Le mot de passe a fuité : changez-le. Effacer le fichier ne suffit pas.\n• Dans un projet Git, `.env` va dans `.gitignore` dès le premier jour.',
          contentByEnv: {
            windows:
              '**Côté défense.**\n• Une copie de sauvegarde n\'a rien à faire dans le dossier publié : supprimez-la, ou rangez-la ailleurs.\n• Sur un vrai serveur Windows, `icacls` règle qui peut lire la configuration.\n• Le mot de passe a fuité : changez-le. Effacer le fichier ne suffit pas.\n• Dans un projet Git, `.env` va dans `.gitignore` dès le premier jour.',
          },
        },
        {
          type: 'code',
          content: '# Supprimer un fichier qui appartient au serveur web\nsudo rm /srv/exemple/ancien.sql\n\n# 640 : le propriétaire écrit, son groupe lit, les autres rien\nsudo chmod 640 /srv/exemple/reglages.php\n-rw-r----- 1 www-data www-data 74 Mar 30 10:00 /srv/exemple/reglages.php',
          contentByEnv: {
            macos: '# Supprimer un fichier qui appartient au serveur web\nsudo rm /srv/exemple/ancien.sql\n\n# 640 : le propriétaire écrit, son groupe lit, les autres rien\nsudo chmod 640 /srv/exemple/reglages.php',
            windows: '# Supprimer un fichier du site\nRemove-Item exemple\\ancien.sql\n\n# Lister un dossier, fichiers cachés compris\nGet-ChildItem -Force exemple',
          },
          label: 'Refermer, sur un autre site',
        },
      ],
      exercise: {
        instruction: 'Le site web du client, `/var/www`, est à auditer. Trouvez la copie de sauvegarde oubliée et les mots de passe en clair, puis refermez les deux portes.',
        instructionByEnv: { windows: 'Le site web du client, dans le dossier `site`, est à auditer. Trouvez la copie de sauvegarde oubliée, lisez le mot de passe qu\'elle contient, puis supprimez-la.' },
        hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
        steps: [
          {
            instruction: 'Trouvez dans `/var/www` la copie de sauvegarde : son nom finit par `.bak`.',
            instructionByEnv: { windows: 'Trouvez dans `site` la copie de sauvegarde : son nom finit par `.bak`, et le fichier est peut-être caché.' },
            hint: 'La recherche par le nom : l\'étoile remplace le début du nom.',
            // Observation step: any listing that shows the backup. Also done once the backup is gone.
            check: ({ env, lines, state }) => backupGone(state, env) || /\.env\.bak/.test(output(lines)),
            warn: ({ env, state }) => siteBroken(state, env),
          },
          {
            instruction: 'Fouillez tout `/var/www` à la recherche de mots de passe en clair. Deux fichiers parlent.',
            instructionByEnv: { windows: 'Affichez la ligne de cette copie qui contient un mot de passe.' },
            hint: 'La recherche par le contenu, dans tout le dossier et sans tenir compte des majuscules. La théorie donne le mot à chercher.',
            hintByEnv: { windows: 'La recherche par le contenu : le chemin du fichier, puis le mot à chercher, que donne la théorie.' },
            // Windows reads the backup only: once it is gone, config.php still holds the password elsewhere.
            check: ({ env, lines, state }) => {
              const shown = output(lines);
              if (backupGone(state, env)) return env === 'windows' || /Soleil2026/.test(shown);
              return /DB_PASS=Soleil2026/.test(shown) && (env === 'windows' || /\$db_pass = 'Soleil2026'/.test(shown));
            },
            warn: ({ env, lines, state, command }) =>
              siteBroken(state, env) ??
              (env === 'windows' && /Soleil2026/.test(output(lines)) ? 'C\'est bien un mot de passe, mais celui de la configuration du site. Cherchez dans la copie trouvée à l\'étape 1.' : undefined) ??
              (env !== 'windows' && /\bgrep\b/.test(command) && !/-\w*i/.test(command) ? 'Sans `-i`, `grep` respecte les majuscules et rate `DB_PASS` : ajoutez `-i`.' : undefined) ??
              (env !== 'windows' && /Soleil2026/.test(output(lines)) ? 'Vous tenez un fichier sur deux. Une seule commande peut fouiller tout `/var/www`, sans tenir compte des majuscules.' : undefined),
          },
          {
            instruction: 'Supprimez la copie : elle n\'a rien à faire dans le dossier publié. Attention, ce dossier appartient au serveur web, pas à vous.',
            instructionByEnv: { windows: 'Supprimez la copie : elle n\'a rien à faire dans le dossier publié.' },
            hint: 'La commande qui supprime, avec les droits d\'administrateur devant, et le chemin complet trouvé à l\'étape 1.',
            hintByEnv: { windows: 'L\'applet qui supprime, puis le chemin trouvé à l\'étape 1.' },
            check: ({ env, state }) => backupGone(state, env) && !siteBroken(state, env),
            warn: (ctx) => {
              const broken = siteBroken(ctx.state, ctx.env);
              if (broken) return broken;
              if (/\brm\b/.test(ctx.command) && refused(ctx)) return 'Refusé : le dossier appartient au serveur web. Relancez la commande avec `sudo` devant.';
              if (printedError(ctx.lines)) return `La suppression a échoué : vérifiez le chemin, \`${ctx.env === 'windows' ? 'site\\.env.bak' : '/var/www/site/.env.bak'}\`.`;
              if (!siteFile(ctx.state, ctx.env, '.env.bak') && !backupGone(ctx.state, ctx.env)) return 'La copie est toujours dans le dossier du site, sous un autre nom : n\'importe qui peut encore la télécharger. Supprimez-la.';
              return undefined;
            },
          },
          {
            instruction: '`config.php`, dans `/var/www/site`, est lisible par tous (`-rw-r--r--`). Fermez-le aux autres comptes, sans empêcher le serveur web de le lire.',
            instructionByEnv: { windows: 'Vérifiez ce qui reste dans `site`, fichiers cachés compris : la copie ne doit plus y être.' },
            hint: 'La commande des droits, avec les droits d\'administrateur. La théorie donne les trois chiffres : le groupe lit, les autres rien.',
            hintByEnv: { windows: 'La commande qui liste un dossier, avec l\'option qui montre les fichiers cachés.' },
            check: ({ env, lines, state }) => {
              if (!backupGone(state, env) || siteBroken(state, env)) return false;
              if (env === 'windows') return /config\.php/.test(output(lines)) && /index\.html/.test(output(lines));
              return configLocked(state, env);
            },
            warn: (ctx) => {
              const broken = siteBroken(ctx.state, ctx.env);
              if (broken) return broken;
              if (!backupGone(ctx.state, ctx.env)) return 'La copie `.env.bak` est revenue : supprimez-la de nouveau.';
              if (ctx.env === 'windows' || !/\bchmod\b/.test(ctx.command)) return undefined;
              if (refused(ctx)) return 'Refusé : le fichier appartient au serveur web. Relancez la commande avec `sudo` devant.';
              if (printedError(ctx.lines)) return 'La commande a échoué : vérifiez le mode (`640`) et le chemin `/var/www/site/config.php`.';
              const mode = siteFile(ctx.state, ctx.env, 'config.php')?.permissions ?? '';
              if (mode[1] !== 'r') return 'Le serveur web ne peut plus lire sa propre configuration : le site tomberait. Le mode `640` le laisse lire et ferme le fichier aux autres.';
              return 'Les autres comptes ont encore un droit sur le fichier : le dernier chiffre du mode doit être `0`.';
            },
          },
        ],
        setup: forgottenSecrets,
        successMessage: 'Bravo ! Vous avez trouvé le secret comme un attaquant, puis refermé la porte comme un administrateur. Dans votre rapport, ajoutez la mesure qui compte le plus : changer ce mot de passe, puisqu\'il a fuité.',
      },
    },
    encoderHacherChiffrer,
    elevationPrivileges,
    webLigneDeCommande,
    durcirUneMachine,
    rapportPentest,
    missionAtelierSoir,
  ],
};
