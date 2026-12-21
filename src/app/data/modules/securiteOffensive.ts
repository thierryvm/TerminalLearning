/**
 * Module « Sécurité offensive » (level 5): attack to defend better, always on
 * simulated machines and with a written authorisation. Every exercise finds a
 * weakness, then fixes it. Text in French here, English in
 * i18n/lessons/securite-offensive.ts (same blocks, same order).
 */
import type { EnvId, ExerciseCheckContext, Module } from '../curriculum';
import type { FSNode, OutputLine, TerminalState } from '../commands/types';
import { nodeAt } from '../commands/gitTree';
import { homeFileContent, printed, printedError, systemFile } from '../exerciseSteps';
import { forgottenSecrets, reconTarget, SITE_DIR } from '../lessonSetup';

// ── methode-pentest: the test journal ──────────────────────────────────────

/** The scope line: `Scope:` as testers write it, or its French name. */
const PERIMETER = /\bscope\b|p[ée]rim[eè]tre/i;
const journal = (state: TerminalState): string | undefined => homeFileContent(state, 'test.log');
const journalLines = (state: TerminalState): string[] => (journal(state) ?? '').split('\n').map((l) => l.trim());
/** The journal opens with the scope of the test. */
const journalScoped = (state: TerminalState): boolean => journalLines(state).some((l) => PERIMETER.test(l));
/** `whoami` was added: a line is the account (`user`, or `poste\user` in a real PowerShell). */
const journalSigned = (state: TerminalState): boolean =>
  journalLines(state).some((l) => l === state.user || l.endsWith(`\\${state.user}`));
/** `date` (or `Get-Date`) was added: a line holds a time. */
const journalDated = (state: TerminalState): boolean => journalLines(state).some((l) => /\b\d{1,2}:\d{2}:\d{2}\b/.test(l));
const JOURNAL_LOST =
  'Le journal a perdu sa ligne `Scope:`. `>` remplace tout le fichier, `>>` ajoute à la fin. Réécrivez le périmètre avec `>`, puis ajoutez le reste avec `>>`.';
/** What blocks the journal whatever comes next: it is gone, or `>` wiped its first line. */
const journalBroken = (state: TerminalState): string | undefined => {
  if (journal(state) === undefined) return 'Le fichier `test.log` n\'existe plus dans votre dossier personnel. Recommencez par la ligne `Scope:`.';
  return journalScoped(state) ? undefined : JOURNAL_LOST;
};

// ── chasse-aux-secrets: the client's web site ──────────────────────────────

const SITE_OWNER: Record<EnvId, string> = { linux: 'www-data', macos: '_www', windows: 'user' };
const siteFile = (state: TerminalState, env: EnvId, name: string): FSNode | undefined => systemFile(state, ...SITE_DIR[env], name);
const SITE_PATH: Record<EnvId, string> = { linux: '/var/www/site', macos: '/var/www/site', windows: 'site' };
/** The forgotten backup is gone from the site. */
const backupGone = (state: TerminalState, env: EnvId): boolean => siteFile(state, env, '.env.bak') === undefined;
/** Linux/macOS: config.php is still the web server's, it can still read it, and no other account can. */
const configLocked = (state: TerminalState, env: EnvId): boolean => {
  const node = siteFile(state, env, 'config.php');
  return node !== undefined && node.owner === SITE_OWNER[env] && node.permissions[1] === 'r' && node.permissions[7] !== 'r';
};
/** What stops the hunt whatever comes next: the site or its configuration is gone, or the configuration changed hands. */
function siteBroken(state: TerminalState, env: EnvId): string | undefined {
  if (nodeAt(state.root, SITE_DIR[env])?.type !== 'directory' || !siteFile(state, env, 'config.php')) {
    return `Le site n'est plus complet : \`${SITE_PATH[env]}\` ou son \`config.php\` a disparu, et le site en a besoin pour fonctionner. Cliquez sur « Réinitialiser » pour retrouver le site de départ.`;
  }
  const owner = siteFile(state, env, 'config.php')?.owner;
  if (env !== 'windows' && owner !== SITE_OWNER[env]) {
    return `\`config.php\` appartient maintenant à \`${owner}\` : le serveur web ne peut plus le lire. Rendez-le-lui avec \`sudo chown ${SITE_OWNER[env]} /var/www/site/config.php\`.`;
  }
  return undefined;
}

/** What the command printed as its output: error and info lines left out (a failed `cat x` repeats its argument). */
const output = (lines: OutputLine[]): string => lines.filter((l) => l.type === 'output').map((l) => l.text).join('\n');

/** The command was refused for lack of rights: the advice is `sudo`. */
const refused = ({ lines }: ExerciseCheckContext): boolean => /Permission denied|Operation not permitted/i.test(printed(lines));

export const securiteOffensive: Module = {
  id: 'securite-offensive',
  title: 'Sécurité offensive',
  description: 'Attaquer pour mieux défendre : la méthode, la reconnaissance et la chasse aux secrets, sur des machines fictives',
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
          content: '$ echo "Scope: boulangerie.example" > test.log\n$ whoami >> test.log\n$ cat test.log\nScope: boulangerie.example\nuser',
          contentByEnv: {
            windows: 'PS> echo "Scope: boulangerie.example" > test.log\nPS> Get-Content test.log\nScope: boulangerie.example',
          },
          label: 'Ouvrir le journal du test',
        },
        {
          type: 'tip',
          content: 'Ajoutez l\'heure avec `date >> test.log`. Attention : `>` à la place de `>>` efface tout ce que le journal contenait.',
          contentByEnv: {
            windows: 'Ajoutez l\'heure avec `Get-Date >> test.log`, et le compte utilisé avec `whoami >> test.log`. Attention : `>` à la place de `>>` efface tout ce que le journal contenait.',
          },
        },
        {
          type: 'info',
          content:
            'Dans ce module, toutes les machines sont fictives : elles vivent dans le simulateur, et rien ne sort de votre navigateur. Pour vous entraîner sur de vraies machines, utilisez les plateformes faites pour ça, comme OverTheWire, Root-Me ou TryHackMe : elles vous donnent l\'autorisation et le périmètre.',
        },
      ],
      exercise: {
        instruction: 'Ouvrez le journal de votre premier test : écrivez le périmètre dans `test.log`, ajoutez qui vous êtes, puis l\'heure, et relisez le tout.',
        instructionByEnv: {
          windows: 'Ouvrez le journal de votre premier test : écrivez le périmètre dans `test.log`, ajoutez qui vous êtes, puis l\'heure avec `Get-Date`, et relisez le tout.',
        },
        hint: 'Tapez "echo "Scope: boulangerie.example" > test.log", puis "whoami >> test.log", puis "date >> test.log", puis "cat test.log"',
        hintByEnv: {
          windows: 'Tapez "echo "Scope: boulangerie.example" > test.log", puis "whoami >> test.log", puis "Get-Date >> test.log", puis "Get-Content test.log"',
        },
        steps: [
          {
            instruction: 'Écrivez le périmètre du test dans un nouveau fichier : `echo "Scope: boulangerie.example" > test.log`.',
            hint: 'Tapez : echo "Scope: boulangerie.example" > test.log',
            check: (ctx) => journalScoped(ctx.state),
            warn: ({ command, state }) => {
              if (journal(state) !== undefined) return 'Le journal existe, mais sans la ligne `Scope:` : écrivez-la avec `echo "Scope: boulangerie.example" > test.log`.';
              if (/test\.log/.test(command)) return 'Le journal doit être dans votre dossier personnel : revenez-y avec `cd ~`, puis recommencez.';
              if (/^(echo|write-output)\b/i.test(command.trim()) && !/>/.test(command)) return 'Le texte s\'est affiché, mais il n\'est écrit nulle part : ajoutez `> test.log` à la fin.';
              return undefined;
            },
          },
          {
            instruction: 'Ajoutez le compte avec lequel vous travaillez : `whoami >> test.log`. Les deux chevrons ajoutent à la fin, sans rien effacer.',
            hint: 'Tapez : whoami >> test.log',
            check: (ctx) => journalScoped(ctx.state) && journalSigned(ctx.state),
            warn: ({ state }) => journalBroken(state),
          },
          {
            instruction: 'Ajoutez l\'heure : `date >> test.log`.',
            instructionByEnv: { windows: 'Ajoutez l\'heure : `Get-Date >> test.log`.' },
            hint: 'Tapez : date >> test.log',
            hintByEnv: { windows: 'Tapez : Get-Date >> test.log' },
            check: (ctx) => journalScoped(ctx.state) && journalSigned(ctx.state) && journalDated(ctx.state),
            warn: ({ state }) => journalBroken(state) ?? (journalSigned(state) ? undefined : 'La ligne de `whoami` a disparu du journal : ajoutez-la de nouveau avec `whoami >> test.log`.'),
          },
          {
            instruction: 'Relisez le journal avec `cat test.log` : trois lignes, le périmètre, le compte et l\'heure.',
            instructionByEnv: { windows: 'Relisez le journal avec `Get-Content test.log` : trois lignes, le périmètre, le compte et l\'heure.' },
            hint: 'Tapez : cat test.log',
            hintByEnv: { windows: 'Tapez : Get-Content test.log' },
            // Observation step: any command that prints the journal back (cat, Get-Content, head…), not an echo of the text.
            check: (ctx) =>
              journalScoped(ctx.state) && journalSigned(ctx.state) && journalDated(ctx.state) && !/^(echo|write-output)\b/i.test(ctx.command.trim()) && PERIMETER.test(output(ctx.lines)),
            warn: ({ state }) => journalBroken(state) ?? (journalSigned(state) ? undefined : 'La ligne de `whoami` a disparu du journal : ajoutez-la de nouveau avec `whoami >> test.log`.'),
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
          content: '$ id\nuid=1000(user) gid=1000(user) groups=1000(user),27(sudo)\n$ cat /etc/os-release\nPRETTY_NAME="Ubuntu 24.04.5 LTS"\nNAME="Ubuntu"',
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
              '`whoami` donne le compte, sous la forme `MACHINE\\nom` (le simulateur n\'affiche que le nom). Sur un vrai Windows, `whoami /groups` liste ses groupes : le groupe `Administrateurs` veut dire que ce compte peut tout faire sur la machine. Le dossier `C:\\Users` montre les comptes qui se sont déjà connectés.',
          },
        },
        {
          type: 'code',
          content: '$ grep bash /etc/passwd\nroot:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:user:/home/user:/bin/bash\nalice:x:1001:1001:Alice:/home/alice:/bin/bash\ndeploy:x:1002:1002::/home/deploy:/bin/bash',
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
            '`/etc/passwd` liste tous les comptes, et tout le monde peut le lire : c\'est normal. Chaque ligne donne le nom, l\'uid, le dossier personnel et le shell. Les comptes avec `/bin/bash` peuvent ouvrir une session ; les autres (`nologin`) servent aux programmes. Ici, `deploy`, le compte qui installe le site, a un shell alors que c\'est un compte de service : une porte d\'entrée de trop. Les mots de passe, eux, sont dans `/etc/shadow`, qu\'un simple compte ne peut pas lire.',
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
            '**Côté défense.** Donnez le groupe `sudo` à ceux qui en ont besoin, pas à tous. Retirez le shell des comptes de service (`sudo usermod -s /usr/sbin/nologin deploy`). Gardez le système à jour : la version que vous venez de lire, un attaquant la lit aussi.',
          contentByEnv: {
            macos:
              '**Côté défense.** Ne travaillez pas au quotidien avec un compte `admin` : créez un compte standard et gardez l\'admin pour les installations. Gardez macOS à jour : la version que vous venez de lire, un attaquant la lit aussi.',
            windows:
              '**Côté défense.** Ne travaillez pas au quotidien avec un compte administrateur : créez un compte standard et gardez l\'admin pour les installations. Gardez Windows à jour : la version de la machine, un attaquant la lit aussi.',
          },
        },
      ],
      exercise: {
        instruction: 'Faites la reconnaissance du serveur à auditer : votre identité et vos groupes avec `id`, la version du système avec `cat /etc/os-release`, puis les comptes qui peuvent ouvrir une session avec `grep bash /etc/passwd`.',
        instructionByEnv: {
          macos: 'Faites la reconnaissance de la machine à auditer : votre identité et vos groupes avec `id`, le système avec `uname -a`, puis les programmes qui tournent avec `ps aux`.',
          windows: 'Faites la reconnaissance du poste à auditer : votre compte avec `whoami`, les comptes du poste avec `Get-ChildItem C:\\Users`, puis les programmes qui tournent avec `Get-Process`.',
        },
        hint: 'Tapez "id", puis "cat /etc/os-release", puis "grep bash /etc/passwd"',
        hintByEnv: {
          macos: 'Tapez "id", puis "uname -a", puis "ps aux"',
          windows: 'Tapez "whoami", puis "Get-ChildItem C:\\Users", puis "Get-Process"',
        },
        steps: [
          {
            instruction: 'Qui êtes-vous ? Tapez `id` et repérez le groupe `27(sudo)` : ce compte peut devenir administrateur.',
            instructionByEnv: {
              macos: 'Qui êtes-vous ? Tapez `id` et repérez le groupe `80(admin)` : ce compte peut devenir administrateur.',
              windows: 'Qui êtes-vous ? Tapez `whoami`.',
            },
            hint: 'Tapez : id',
            hintByEnv: { windows: 'Tapez : whoami' },
            // Observation steps: what was printed counts, whatever the command (id, id -Gn…).
            check: ({ env, lines, state }) => {
              const shown = output(lines);
              if (env === 'linux') return /\b27\(sudo\)|^user( \S+)* sudo\b/m.test(shown);
              if (env === 'macos') return /\b80\(admin\)/.test(shown);
              return !printedError(lines) && shown.split('\n').some((l) => l.trim() === state.user || l.trim().endsWith(`\\${state.user}`));
            },
            warn: ({ command, env }) =>
              env === 'windows' && /^id\b/.test(command.trim()) ? 'Sous Windows, `id` n\'existe pas : tapez `whoami`.' : undefined,
          },
          {
            instruction: 'Quel système ? Lisez `/etc/os-release` avec `cat /etc/os-release`.',
            instructionByEnv: {
              macos: 'Quel système ? Tapez `uname -a` : le noyau d\'un Mac s\'appelle Darwin.',
              windows: 'Quels comptes ont déjà utilisé ce poste ? Listez `C:\\Users` avec `Get-ChildItem C:\\Users`.',
            },
            hint: 'Tapez : cat /etc/os-release',
            hintByEnv: { macos: 'Tapez : uname -a', windows: 'Tapez : Get-ChildItem C:\\Users' },
            check: ({ env, lines }) => {
              const shown = output(lines);
              if (env === 'linux') return /Ubuntu 24\.04/.test(shown);
              if (env === 'macos') return /Darwin/.test(shown);
              return /Directory: C:\\Users\s*$/m.test(shown);
            },
          },
          {
            instruction: 'Quels comptes peuvent ouvrir une session ? Tapez `grep bash /etc/passwd`. Un de ces comptes ne devrait pas en avoir le droit : lequel ?',
            instructionByEnv: {
              macos: 'Quels programmes tournent, et pour qui ? Tapez `ps aux`.',
              windows: 'Quels programmes tournent ? Tapez `Get-Process`.',
            },
            hint: 'Tapez : grep bash /etc/passwd',
            hintByEnv: { macos: 'Tapez : ps aux', windows: 'Tapez : Get-Process' },
            check: ({ env, lines }) => {
              const shown = output(lines);
              if (env === 'linux') return /^deploy:x:1002:/m.test(shown);
              if (env === 'macos') return /\bPID\b/.test(shown) && /COMMAND/.test(shown);
              return /ProcessName/.test(shown);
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
          content: '$ find /var/www -name "*.bak"\n/var/www/site/.env.bak\n$ grep -ri pass /var/www\n/var/www/site/.env.bak:DB_PASS=Soleil2026\n/var/www/site/config.php:$db_pass = \'Soleil2026\';',
          contentByEnv: {
            windows: 'PS> Get-ChildItem -Recurse -Force -Filter *.bak site\nPS> Select-String -Path site\\.env.bak -Pattern pass\nsite\\.env.bak:2:DB_PASS=Soleil2026',
          },
          label: 'Chercher par le nom, puis par le contenu',
        },
        {
          type: 'text',
          content:
            '`-name "*.bak"` cherche les noms qui finissent par `.bak` ; les guillemets empêchent le shell de remplacer l\'étoile avant `find`. `grep -r` fouille tout un dossier, `-i` ignore les majuscules : `pass` trouve `DB_PASS`, `db_pass` et `Password`. Sur un vrai serveur, ajoutez `2>/dev/null` pour cacher les dossiers qui vous sont interdits.',
          contentByEnv: {
            windows:
              '`-Recurse` descend dans les sous-dossiers, `-Force` montre aussi les fichiers cachés. `Select-String` ignore les majuscules par défaut : `pass` trouve `DB_PASS`, `db_pass` et `Password`. Il donne le fichier, le numéro de ligne, puis la ligne.',
          },
        },
        {
          type: 'warning',
          content:
            '**Pourquoi c\'est grave.** `/var/www/site` est le dossier que le serveur web publie. Le fichier `.env.bak` y est donc téléchargeable par n\'importe qui, depuis Internet, à l\'adresse du site suivie de `/.env.bak`. Et `config.php` est lisible par tous les comptes du serveur (`-rw-r--r--`) : un compte piraté suffit pour lire le mot de passe de la base de données.',
          contentByEnv: {
            windows:
              '**Pourquoi c\'est grave.** Le dossier `site` est celui que le serveur web publie. Le fichier `.env.bak` y est donc téléchargeable par n\'importe qui, depuis Internet, à l\'adresse du site suivie de `/.env.bak`. Et le mot de passe de la base de données s\'y lit en clair.',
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
          content: '$ sudo rm /var/www/site/.env.bak\n$ sudo chmod 640 /var/www/site/config.php\n$ ls -l /var/www/site/config.php\n-rw-r----- 1 www-data www-data 74 Mar 30 10:00 /var/www/site/config.php',
          contentByEnv: {
            macos: '$ sudo rm /var/www/site/.env.bak\n$ sudo chmod 640 /var/www/site/config.php',
            windows: 'PS> Remove-Item site\\.env.bak',
          },
          label: 'Refermer',
        },
      ],
      exercise: {
        instruction: 'Le site web du client est à auditer. Trouvez la copie de sauvegarde oubliée, trouvez les mots de passe en clair, supprimez la copie, puis fermez `config.php` aux autres comptes.',
        instructionByEnv: {
          windows: 'Le site web du client est à auditer. Trouvez la copie de sauvegarde oubliée, lisez le mot de passe qu\'elle contient, supprimez-la, puis vérifiez ce qui reste dans le site.',
        },
        hint: 'Tapez "find /var/www -name "*.bak"", puis "grep -ri pass /var/www", puis "sudo rm /var/www/site/.env.bak", puis "sudo chmod 640 /var/www/site/config.php"',
        hintByEnv: {
          windows: 'Tapez "Get-ChildItem -Recurse -Force -Filter *.bak site", puis "Select-String -Path site\\.env.bak -Pattern pass", puis "Remove-Item site\\.env.bak", puis "Get-ChildItem -Force site"',
        },
        steps: [
          {
            instruction: 'Cherchez les copies de sauvegarde dans le site : `find /var/www -name "*.bak"`.',
            instructionByEnv: { windows: 'Cherchez les copies de sauvegarde dans le site : `Get-ChildItem -Recurse -Force -Filter *.bak site`.' },
            hint: 'Tapez : find /var/www -name "*.bak"',
            hintByEnv: { windows: 'Tapez : Get-ChildItem -Recurse -Force -Filter *.bak site' },
            // Observation step: any listing that shows the backup. Also done once the backup is gone.
            check: ({ env, lines, state }) => backupGone(state, env) || /\.env\.bak/.test(output(lines)),
            warn: ({ env, state }) => siteBroken(state, env),
          },
          {
            instruction: 'Cherchez les mots de passe en clair : `grep -ri pass /var/www`. Deux fichiers parlent.',
            instructionByEnv: { windows: 'Lisez ce que la copie contient : `Select-String -Path site\\.env.bak -Pattern pass`.' },
            hint: 'Tapez : grep -ri pass /var/www',
            hintByEnv: { windows: 'Tapez : Select-String -Path site\\.env.bak -Pattern pass' },
            // Windows reads the backup only: once it is gone, config.php still holds the password elsewhere.
            check: ({ env, lines, state }) => /Soleil2026/.test(output(lines)) || (env === 'windows' && backupGone(state, env)),
            warn: ({ env, state, command }) =>
              siteBroken(state, env) ??
              (env !== 'windows' && /\bgrep\b/.test(command) && !/-\w*i/.test(command) ? 'Sans `-i`, `grep` respecte les majuscules et rate `DB_PASS` : ajoutez `-i`.' : undefined),
          },
          {
            instruction: 'Supprimez la copie, qui n\'a rien à faire dans le dossier publié : `sudo rm /var/www/site/.env.bak`. Le dossier appartient au serveur web, d\'où `sudo`.',
            instructionByEnv: { windows: 'Supprimez la copie, qui n\'a rien à faire dans le dossier publié : `Remove-Item site\\.env.bak`.' },
            hint: 'Tapez : sudo rm /var/www/site/.env.bak',
            hintByEnv: { windows: 'Tapez : Remove-Item site\\.env.bak' },
            check: ({ env, state }) => backupGone(state, env) && !siteBroken(state, env),
            warn: (ctx) => {
              const broken = siteBroken(ctx.state, ctx.env);
              if (broken) return broken;
              if (/\brm\b/.test(ctx.command) && refused(ctx)) return 'Refusé : le dossier appartient au serveur web. Relancez la commande avec `sudo` devant.';
              if (printedError(ctx.lines)) return `La suppression a échoué : vérifiez le chemin, \`${ctx.env === 'windows' ? 'site\\.env.bak' : '/var/www/site/.env.bak'}\`.`;
              return undefined;
            },
          },
          {
            instruction: '`config.php` est lisible par tous (`-rw-r--r--`). Fermez-le aux autres comptes : `sudo chmod 640 /var/www/site/config.php`.',
            instructionByEnv: { windows: 'Vérifiez ce qui reste dans le site avec `Get-ChildItem -Force site` : la copie ne doit plus y être.' },
            hint: 'Tapez : sudo chmod 640 /var/www/site/config.php',
            hintByEnv: { windows: 'Tapez : Get-ChildItem -Force site' },
            check: ({ env, lines, state }) => {
              if (!backupGone(state, env) || siteBroken(state, env)) return false;
              if (env === 'windows') return /config\.php/.test(output(lines)) && !printedError(lines);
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
              return 'Les autres comptes peuvent encore lire le fichier : le mode `640` ne laisse lire que le serveur web et son groupe.';
            },
          },
        ],
        setup: forgottenSecrets,
        successMessage: 'Bravo ! Vous avez trouvé le secret comme un attaquant, puis refermé la porte comme un administrateur. Dans votre rapport, ajoutez la mesure qui compte le plus : changer ce mot de passe, puisqu\'il a fuité.',
      },
    },
  ],
};
