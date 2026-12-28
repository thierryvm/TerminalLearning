/**
 * Lessons force-brute and journal-web of « Journaux et détection »: count and
 * rank the lines of a log file, then follow one address through the web site.
 * English in i18n/lessons/journaux-2.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { homeFileContent } from '../exerciseSteps';
import { ACCESS_LOG, INTRUDER, SSH_LOG, sshNight, webNight } from '../journauxSetup';
import { shownFrom, shownLines, showsExactly } from './journauxChecks';

const FAILURES = SSH_LOG.split('\n').filter((l) => l.includes('Failed password')).length;
const lost = (ctx: ExerciseCheckContext, name: string, log: string): string | undefined =>
  homeFileContent(ctx.state, 'journaux', name) === log ? undefined : `Le fichier \`journaux/${name}\` a changé ou disparu. Cliquez sur « Réinitialiser » : dans une vraie enquête, on travaille toujours sur une copie.`;

/** The lines that hold an address, first to last: a ranking when each starts with its number. */
const ranking = (ctx: ExerciseCheckContext): string[] => shownLines(ctx).filter((l) => /(?<!\d)\d{1,3}(?:\.\d{1,3}){3}/.test(l));
/** The ranking opens with `address`, counted `count` times, and shows at least `size` addresses. */
const ranks = (ctx: ExerciseCheckContext, address: string, count: number, size: number): boolean => {
  const rows = ranking(ctx);
  return rows.length === size && new RegExp(`^\\s*${count}\\s`).test(rows[0]) && rows[0].includes(address);
};
const notSorted = (ctx: ExerciseCheckContext, address: string, count: number): boolean =>
  ranking(ctx).some((l) => new RegExp(`^\\s*${count}\\s`).test(l) && l.includes(address));
/** Well ranked, but `head -n 1` or `-First 3` left addresses out. */
const cut = (ctx: ExerciseCheckContext, address: string, count: number, size: number): boolean => {
  const { length } = ranking(ctx);
  return length > 0 && length < size && ranks(ctx, address, count, length);
};
/** A count in front of something that is no address: the pattern also took times or ports. */
const mixed = (ctx: ExerciseCheckContext): boolean => shownLines(ctx).some((l) => /^\s*\d+\s+\d+$/.test(l));
const CUT = 'Le classement est bon, mais il manque des adresses : affichez-les toutes.';

export const forceBrute: Lesson = {
  id: 'force-brute',
  title: 'La force brute — Compter pour comprendre',
  description: 'Des centaines d\'essais de mots de passe : combien, depuis où, et surtout, l\'un d\'eux a-t-il réussi ?',
  blocks: [
    {
      type: 'text',
      content:
        'Une attaque par **force brute** essaie des mots de passe, l\'un après l\'autre, jusqu\'au bon. Un programme s\'en charge, jour et nuit. Tout serveur ouvert sur Internet en reçoit : ce n\'est pas une raison de paniquer. La vraie question n\'est pas « est-ce qu\'on m\'attaque ? », mais « **est-ce que quelqu\'un est entré ?** ».',
    },
    {
      type: 'code',
      content: '$ grep "Accepted" journaux/ssh.log | grep "192.168.1.20"\nDec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\n$ grep -c "Accepted" journaux/ssh.log\n2',
      contentByEnv: {
        windows: 'PS> Select-String "Accepted" journaux/ssh.log | Select-String "192.168.1.20"\njournaux\\ssh.log:24:Dec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\nPS> (Select-String "Accepted" journaux/ssh.log).Count\n2',
      },
      label: 'Filtrer deux fois, puis compter',
    },
    {
      type: 'text',
      content:
        'SSH écrit `Accepted` quand la connexion réussit, et `Failed password` quand elle échoue. `invalid user` signale un compte qui n\'existe pas : l\'attaquant devine aussi les noms.\n\n**Classer, en quatre temps.** C\'est la chaîne la plus utile de tout ce module.\n• `grep -oE` ne garde que le morceau qui correspond, au lieu de la ligne entière. Entre crochets, on écrit les caractères permis, et `+` veut dire « un ou plusieurs ». `port [0-9]+` garde le mot « port », puis des chiffres. Une adresse mélange des chiffres et des points : `[0-9.]`. Dans une ligne de SSH, le mot écrit juste avant l\'adresse est `from`.\n• `sort` met les lignes identiques côte à côte.\n• `uniq -c` réunit les lignes identiques et les compte.\n• `sort -rn` classe par nombre, du plus grand au plus petit.',
      contentByEnv: {
        windows:
          'SSH écrit `Accepted` quand la connexion réussit, et `Failed password` quand elle échoue. `invalid user` signale un compte qui n\'existe pas : l\'attaquant devine aussi les noms.\n\n**Classer, en trois temps.** C\'est la chaîne la plus utile de tout ce module.\n• `ForEach-Object { ($_ -split \' \')[-2] }` coupe chaque ligne aux espaces et ne garde qu\'un mot. `[0]` est le premier mot, `[-1]` le dernier, `[-2]` l\'avant-dernier. Sur une ligne d\'échec, comptez depuis la fin pour trouver la place de l\'adresse. Si vous voyez des numéros de port, ce n\'est pas la bonne place.\n• `Group-Object` réunit les valeurs identiques et les compte.\n• `Sort-Object Count -Descending` classe par nombre, du plus grand au plus petit.',
      },
    },
    {
      type: 'code',
      content: '$ grep "Accepted" journaux/ssh.log | grep -oE "for [a-z]+" | sort | uniq -c | sort -rn\n      1 for user\n      1 for deploy',
      contentByEnv: {
        windows: 'PS> Select-String "Accepted" journaux/ssh.log | ForEach-Object { ($_ -split \' \')[5] } | Group-Object | Sort-Object Count -Descending\n\nCount Name                      Group\n----- ----                      -----\n    2 Accepted                  {Accepted, Accepted}',
      },
      label: 'Le même classement, sur un autre morceau de la ligne',
    },
    {
      type: 'info',
      content:
        '**Lire le résultat.** Un seul échec suivi d\'une réussite, depuis l\'adresse habituelle : quelqu\'un a mal tapé son mot de passe. Des dizaines d\'échecs en deux minutes, sur plusieurs comptes : un programme. Quelques essais par heure, pendant des semaines : un attaquant patient, qui veut rester sous le seuil d\'alerte.',
    },
    {
      type: 'warning',
      content:
        '**Ce qui arrête vraiment la force brute.**\n• Des clés SSH, et plus aucun mot de passe : il n\'y a plus rien à deviner.\n• La double authentification.\n• Un blocage automatique des adresses qui insistent, par exemple avec `fail2ban`.\n\nChanger le port de SSH réduit le bruit dans le journal. Cela n\'arrête personne de décidé.',
    },
    {
      type: 'tip',
      content:
        'Les professionnels donnent un nom commun à chaque technique d\'attaque, dans un catalogue public et gratuit : MITRE ATT&CK. La force brute y porte le numéro `T1110`. L\'écrire dans votre rapport évite toute confusion entre deux équipes.',
    },
    {
      type: 'tip',
      content:
        '**Au-dessus d\'un seuil.** Pour ne garder que ce qui revient au moins dix fois, filtrez le compte après `uniq -c` : `awk \'$1 >= 10 { print $2 }\'`. La première colonne est le compte, la deuxième la valeur comptée. Dans un script, les apostrophes de `awk` gênent celles qui entourent la ligne : écrivez alors le fichier avec `nano`.',
      contentByEnv: {
        windows:
          '**Au-dessus d\'un seuil.** Classez avec `Sort-Object Count -Descending` : ce qui dépasse le seuil est en haut. La colonne `Count` donne le compte, `Name` la valeur comptée.',
      },
    },
  ],
  exercise: {
    instruction: 'Le compte `deploy` est tombé pendant la nuit. Comment ? Fouillez `journaux/ssh.log` : combien d\'essais ratés, depuis où, et lequel a réussi.',
    hint: 'Filtrez d\'abord, comptez ensuite. Chaque morceau de la chaîne est expliqué dans la théorie.',
    steps: [
      {
        instruction: 'Combien de mots de passe ont été refusés pendant la nuit ? Affichez ce nombre.',
        hint: 'Repérez les deux mots que SSH écrit pour un refus, puis comptez au lieu d\'afficher.',
        // The number opens the line (`uniq -c`, `wc`) or closes it (`grep -c`, Measure-Object).
        check: (ctx) => shownLines(ctx).length <= 9 && shownLines(ctx).some((l) => new RegExp(`^\\s*${FAILURES}(?:\\s|$)|[\\s:]${FAILURES}$`).test(l)) && shownFrom(SSH_LOG, ctx).length === 0,
        warn: (ctx) =>
          lost(ctx, 'ssh.log', SSH_LOG) ??
          (shownFrom(SSH_LOG, ctx).length >= FAILURES ? 'Les lignes sont là, mais vous n\'allez pas les compter à la main : demandez le nombre à la commande.' : undefined),
      },
      {
        instruction: 'Vingt-deux échecs. Viennent-ils tous du même endroit ? Classez les adresses par nombre d\'échecs, la plus insistante en premier.',
        hint: 'Quatre temps : gardez les échecs, extrayez l\'adresse, regroupez en comptant, classez par nombre.',
        hintByEnv: { windows: 'Gardez les échecs, prenez le quatrième mot en partant de la fin, regroupez, puis classez par nombre.' },
        check: (ctx) => ranks(ctx, INTRUDER, 14, 4) && !mixed(ctx),
        warn: (ctx) => {
          if (lost(ctx, 'ssh.log', SSH_LOG)) return lost(ctx, 'ssh.log', SSH_LOG);
          if (notSorted(ctx, INTRUDER, 15)) return 'Vous comptez aussi la connexion réussie. Gardez d\'abord les échecs seulement.';
          if (cut(ctx, INTRUDER, 14, 4)) return CUT;
          if (mixed(ctx)) return 'Votre classement mélange des adresses avec des heures et des numéros : votre motif doit exiger les points d\'une adresse.';
          if (notSorted(ctx, INTRUDER, 14)) return 'Les comptes sont justes. Il manque le classement : le plus grand nombre doit être en haut.';
          return ranking(ctx).length > 4 && /uniq/.test(ctx.command) ? '`uniq` ne réunit que des lignes voisines : triez avant de compter, et ne gardez que l\'adresse.' : undefined;
        },
      },
      {
        instruction: 'L\'adresse `203.0.113.66` est loin devant. La question qui compte : a-t-elle fini par entrer ? Affichez la seule ligne qui le prouve.',
        hint: 'SSH écrit un mot précis quand il accepte une connexion. Filtrez avec ce mot, puis avec l\'adresse.',
        check: (ctx) => showsExactly(SSH_LOG, (l) => l.includes('Accepted') && l.includes(INTRUDER), ctx),
        warn: (ctx) =>
          lost(ctx, 'ssh.log', SSH_LOG) ??
          (shownFrom(SSH_LOG, ctx).length > 1 ? 'La preuve est peut-être dans ces lignes, mais elle doit être seule : combinez deux filtres.' : undefined),
      },
    ],
    setup: sshNight,
    successMessage: 'Bravo ! Quatorze échecs, puis une réussite à 02:31:08 : le mot de passe de `deploy` était devinable. Votre rapport tient en une ligne, et la réparation aussi : des clés, plus de mots de passe.',
  },
};

const DUMP = '/backup/site.sql';

export const journalWeb: Lesson = {
  id: 'journal-web',
  title: 'Le journal d\'un site — Suivre un visiteur',
  description: 'Chaque page demandée laisse une ligne : retrouvez ce que l\'attaquant a cherché, et ce qu\'il a vraiment emporté',
  blocks: [
    {
      type: 'text',
      content:
        'Un site web note chaque demande dans son **journal d\'accès**. nginx et Apache, les deux serveurs les plus courants, écrivent presque la même ligne : l\'adresse du visiteur, la date, la page demandée, le code de réponse, la taille envoyée, et le programme utilisé.',
    },
    {
      type: 'code',
      content: '$ tail -n 1 journaux/access.log\n192.0.2.15 - - [14/Dec/2026:07:52:30 +0100] "GET /horaires.html HTTP/1.1" 200 890 "-" "Mozilla/5.0"',
      contentByEnv: {
        windows: 'PS> Get-Content journaux/access.log -Tail 1\n192.0.2.15 - - [14/Dec/2026:07:52:30 +0100] "GET /horaires.html HTTP/1.1" 200 890 "-" "Mozilla/5.0"',
      },
      label: 'Une visite, une ligne',
    },
    {
      type: 'text',
      content:
        '**Le code de réponse raconte l\'histoire.**\n• **200** : la page a été envoyée. C\'est là que se trouvent les dégâts.\n• **403** : l\'accès est refusé.\n• **404** : la page n\'existe pas.\n\nUne longue série de 404 en quelques secondes est la signature d\'un **scanner** : un programme essaie des adresses connues, comme `/.env`, `/.git/HEAD` ou `/wp-login.php`. Personne ne tape cela à la main.\n\nLe code se trouve juste après un guillemet et une espace. Pour ne pas le confondre avec une taille ou une heure, cherchez-le avec son guillemet, entre apostrophes : `\'" 404 \'`.',
    },
    {
      type: 'code',
      content: '$ grep \'" 403 \' journaux/access.log\n203.0.113.66 - - [14/Dec/2026:02:12:58 +0100] "GET /admin/ HTTP/1.1" 403 162 "-" "curl/8.5.0"\n$ cut -d \' \' -f 9 journaux/access.log | sort | uniq -c | sort -rn\n      8 200\n      4 404\n      1 403',
      contentByEnv: {
        windows: 'PS> Select-String \'" 403 \' journaux/access.log\njournaux\\access.log:9:203.0.113.66 - - [14/Dec/2026:02:12:58 +0100] "GET /admin/ HTTP/1.1" 403 162 "-" "curl/8.5.0"\nPS> Get-Content journaux/access.log | ForEach-Object { ($_ -split \' \')[8] } | Group-Object | Sort-Object Count -Descending\n\nCount Name                      Group\n----- ----                      -----\n    8 200                       {200, 200, 200, 200…}\n    4 404                       {404, 404, 404, 404}\n    1 403                       {403}',
      },
      label: 'Les refus, puis le classement des codes',
    },
    {
      type: 'info',
      content:
        '`cut -d \' \' -f 9` coupe la ligne à chaque espace et garde le neuvième morceau : ici, le code. Le premier morceau (`-f 1`) est l\'adresse du visiteur. La suite de la chaîne est la même que pour SSH : trier, compter, classer.',
      contentByEnv: {
        windows:
          '`($_ -split \' \')[8]` coupe la ligne à chaque espace et garde le neuvième mot, car on compte à partir de zéro : ici, le code. Le premier mot, `[0]`, est l\'adresse du visiteur. La suite de la chaîne est la même que pour SSH : regrouper, puis classer.',
      },
    },
    {
      type: 'warning',
      content:
        'Le programme annoncé en fin de ligne (`curl/8.5.0`, `Mozilla/5.0`) est écrit par le visiteur : il peut mentir. Un scanner se fait souvent passer pour un navigateur. Fiez-vous au comportement : le rythme, les adresses demandées, les codes.',
    },
    {
      type: 'tip',
      content:
        'Quand un fichier a fuité, cherchez **qui d\'autre** l\'a pris, et depuis quand. En Europe, une fuite de données personnelles qui présente un risque pour les personnes se signale à l\'autorité de protection des données dans les 72 heures après l\'avoir découverte : l\'APD en Belgique, la CNIL en France. Le journal d\'accès donne la réponse à leur première question : combien de fois ?',
    },
  ],
  exercise: {
    instruction: 'L\'attaquant est passé par le site avant d\'essayer les mots de passe. Reconstituez sa visite dans `journaux/access.log`.',
    hint: 'Classez, filtrez, puis élargissez. La théorie montre chaque geste sur un autre exemple.',
    steps: [
      {
        instruction: 'Quelle adresse a demandé le plus de pages ? Classez les visiteurs, le plus actif en premier.',
        hint: 'L\'adresse est le premier morceau de chaque ligne. Extrayez-la, puis reprenez la chaîne du classement.',
        check: (ctx) => ranks(ctx, INTRUDER, 7, 4),
        warn: (ctx) => {
          if (lost(ctx, 'access.log', ACCESS_LOG)) return lost(ctx, 'access.log', ACCESS_LOG);
          if (cut(ctx, INTRUDER, 7, 4)) return CUT;
          return notSorted(ctx, INTRUDER, 7) ? 'Les comptes sont justes. Il manque le classement : le plus grand nombre doit être en haut.' : undefined;
        },
      },
      {
        instruction: 'Encore `203.0.113.66`. Beaucoup de ses essais ont échoué. N\'affichez que ce que le site lui a vraiment **envoyé**.',
        hint: 'Deux filtres : son adresse, et le code qui veut dire « la voici ».',
        check: (ctx) => showsExactly(ACCESS_LOG, (l) => l.startsWith(INTRUDER) && l.includes('" 200 '), ctx),
        warn: (ctx) => {
          if (lost(ctx, 'access.log', ACCESS_LOG)) return lost(ctx, 'access.log', ACCESS_LOG);
          const shown = shownFrom(ACCESS_LOG, ctx);
          if (shown.some((l) => l.includes('" 404 '))) return 'Il reste des pages introuvables (404) : ajoutez un filtre sur le code de réponse.';
          return shown.length > 2 && shown.some((l) => !l.startsWith(INTRUDER)) ? 'Vous voyez aussi d\'autres visiteurs : ajoutez un filtre sur l\'adresse.' : undefined;
        },
      },
      {
        instruction: '`robots.txt` lui a montré le chemin, et il est reparti avec `/backup/site.sql` : la base de données. Est-il le seul ? Affichez toutes les demandes de ce fichier, quel que soit le visiteur.',
        hint: 'Un seul filtre suffit : le nom du fichier.',
        check: (ctx) => showsExactly(ACCESS_LOG, (l) => l.includes(DUMP), ctx),
        warn: (ctx) => lost(ctx, 'access.log', ACCESS_LOG) ?? (shownFrom(ACCESS_LOG, ctx).length === 1 ? 'Vous regardez encore une seule adresse. Enlevez ce filtre : la question porte sur tout le monde.' : undefined),
      },
    ],
    setup: webNight,
    successMessage: 'Bravo ! Le fichier était déjà parti la veille, vers une autre adresse. Sans cette dernière question, le client aurait cru à une seule fuite. Voilà pourquoi une enquête s\'élargit toujours avant de se conclure.',
  },
};
