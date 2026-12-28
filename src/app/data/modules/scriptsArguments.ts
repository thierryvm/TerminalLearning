/**
 * Lessons arguments and renommer of « Scripts & automatisation »: a script that
 * receives a file and answers with an exit code, then a whole folder renamed.
 * English in i18n/lessons/scripts-2.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { printed } from '../exerciseSteps';
import { CONTRACT, photo, PHOTOS, receive, rename } from '../scriptsSetup';
import { shownLines } from './journauxChecks';
import { SPACES, badBrackets, elsewhere, fileOf, namesIn, runs, scriptCode, scriptName, shownCode } from './scriptsChecks';

const archiver = (ctx: ExerciseCheckContext): string => scriptCode('archiver', ctx);
/** The first argument, whatever the shell calls it: `$1`, `$args[0]`, or the name `param` gives it. */
const ARGUMENT = /\$\{?1\b|\$args\[0\]|\bparam\s*\(/i;
/** It asks whether the file is there, not whether the name is empty. */
const LOOKS = /(?:^|\s)-[efrs]\s|\btest-path\b|\bls\b/i;
/** The guard: it looks at the argument, speaks, and leaves with a code that is not zero. */
const guarded = (ctx: ExerciseCheckContext): boolean =>
  ARGUMENT.test(archiver(ctx)) && !badBrackets(archiver(ctx), ctx) && LOOKS.test(archiver(ctx)) && /\bSTOP\b/i.test(archiver(ctx)) && /\bexit\s+[1-9]/i.test(archiver(ctx)) && /\bif\b|\|\||&&/.test(archiver(ctx));
const copyLine = (ctx: ExerciseCheckContext): string | undefined => archiver(ctx).split('\n').find((l) => /(^|[;{]|then|else|&&|\|\|)\s*(cp|copy-item|cpi|copy)\b.*archives/i.test(l));
/** The copy uses what the script received, not a name written once and for all. */
const copiesArgument = (ctx: ExerciseCheckContext): boolean => {
  const line = copyLine(ctx) ?? '';
  // `fichier="$1"` or `$f = $args[0]`, then the copy of `$fichier`.
  const named = /(?:^|[\n;])\s*\$?(\w+)\s*=\s*["']?\$(?:\{?1\b|args\[0\])/i.exec(archiver(ctx))?.[1];
  if (named && new RegExp(`\\$\\{?${named}\\b`, 'i').test(line)) return true;
  return /\$(?:\{?1\b|[@*])|\$args\b/i.test(line) || (/\bparam\s*\(/i.test(archiver(ctx)) && /\$\w/.test(line));
};
const archived = (state: TerminalState): boolean => fileOf(state, 'archives', 'contrat.txt') === CONTRACT;

function trouble(ctx: ExerciseCheckContext): string | undefined {
  if (fileOf(ctx.state, 'contrat.txt') === undefined) return 'Le fichier `contrat.txt` n\'est plus dans `atelier` : il fallait le copier, pas le déplacer. Cliquez sur « Réinitialiser ».';
  if (!namesIn(ctx.state).includes('archives')) return 'Le dossier `archives` a disparu : créez-le de nouveau.';
  return elsewhere(ctx);
}
const incomplete = (ctx: ExerciseCheckContext): string | undefined => {
  const name = scriptName('archiver', ctx);
  if (!archiver(ctx).trim()) return undefined;
  if (!ARGUMENT.test(archiver(ctx))) {
    return ctx.env === 'windows'
      ? `\`${name}\` ne lit pas son argument. S\'il en manque un morceau, c\'est que des guillemets l\'ont remplacé trop tôt : entourez tout le texte d\'apostrophes.`
      : `\`${name}\` ne contient pas \`$1\`. Entre guillemets, le shell le remplace avant d\'écrire le fichier : entourez toute la ligne d\'apostrophes.`;
  }
  if (badBrackets(archiver(ctx), ctx)) return SPACES;
  if (!/\bexit\s+[1-9]/i.test(archiver(ctx))) return 'Il manque la fin : après son message, le script doit s\'arrêter avec un code différent de zéro.';
  return guarded(ctx) ? undefined : 'La ligne de garde doit regarder si le fichier existe, afficher `STOP`, puis s\'arrêter avec le code 1.';
};

export const argumentsEtCodes: Lesson = {
  id: 'arguments',
  title: 'Arguments et code de retour — Un script qui sert partout',
  description: 'Donner un nom de fichier à son script, refuser les erreurs, et dire si tout s\'est bien passé',
  blocks: [
    {
      type: 'text',
      content:
        'Un script qui ne connaît qu\'un seul fichier ne sert qu\'une fois. Les vraies commandes reçoivent ce qu\'on écrit après leur nom : dans `cat notes.txt`, `notes.txt` est un **argument**. Vos scripts savent faire pareil.',
      contentByEnv: {
        windows:
          'Un script qui ne connaît qu\'un seul fichier ne sert qu\'une fois. Les vraies commandes reçoivent ce qu\'on écrit après leur nom : dans `Get-Content notes.txt`, `notes.txt` est un **argument**. Vos scripts savent faire pareil.',
      },
    },
    {
      type: 'code',
      content: '$ echo \'if [ -z "$1" ]; then echo "Il manque un nom"; exit 1; fi\' > salut.sh\n$ echo \'echo "Bonjour $1"\' >> salut.sh\n$ bash salut.sh Lina\nBonjour Lina\n$ bash salut.sh\nIl manque un nom',
      contentByEnv: {
        windows: 'PS> Set-Content salut.ps1 \'if (-not $args[0]) { "Il manque un nom"; exit 1 }\'\nPS> Add-Content salut.ps1 \'"Bonjour $($args[0])"\'\nPS> .\\salut.ps1 Lina\nBonjour Lina\nPS> .\\salut.ps1\nIl manque un nom',
      },
      label: 'Une ligne de garde, puis le travail',
    },
    {
      type: 'text',
      content:
        '• `$1` est le premier argument, `$2` le deuxième. `$#` dit combien il y en a, `"$@"` les donne tous.\n• `[ -z "$1" ]` demande : est-ce vide ? C\'est la **garde** : elle arrête tout avant le moindre dégât.\n• `exit 1` termine le script sur-le-champ. Les lignes suivantes ne sont pas lues.\n• `>` crée le fichier avec la première ligne, `>>` ajoute les suivantes.',
      contentByEnv: {
        windows:
          '• `$args[0]` est le premier argument, `$args[1]` le deuxième : on compte à partir de zéro. `$args.Count` dit combien il y en a.\n• `-not $args[0]` demande : est-ce vide ? C\'est la **garde** : elle arrête tout avant le moindre dégât.\n• `exit 1` termine le script sur-le-champ. Les lignes suivantes ne sont pas lues.\n• `Set-Content` crée le fichier avec la première ligne, `Add-Content` ajoute les suivantes.',
      },
    },
    {
      type: 'warning',
      content:
        '**Des apostrophes, pas des guillemets, autour de la ligne.** Entre guillemets, le shell remplace `$1` tout de suite, par rien, et votre script est écrit avec un trou. Entre apostrophes, `$1` arrive intact dans le fichier. Un doute ? Relisez-le avec `cat`.',
      contentByEnv: {
        windows:
          '**Des apostrophes, pas des guillemets, autour de la ligne.** Entre guillemets, PowerShell remplace `$args` tout de suite, et votre script est écrit avec un trou. Entre apostrophes, il arrive intact dans le fichier. Un doute ? Relisez-le avec `Get-Content`.',
      },
    },
    {
      type: 'code',
      content: '$ bash salut.sh\nIl manque un nom\n$ echo $?\n1\n$ bash salut.sh Lina && echo "OK"\nBonjour Lina\nOK',
      contentByEnv: {
        windows: 'PS> .\\salut.ps1\nIl manque un nom\nPS> $LASTEXITCODE\n1',
      },
      label: 'Le code de retour',
    },
    {
      type: 'text',
      content:
        'Chaque commande rend un **code de retour**, un nombre que personne ne voit. **Zéro veut dire que tout va bien**, tout le reste signale un problème. Un script choisit le sien avec `exit` suivi du nombre : `exit 0` si tout va bien, `exit 1` sinon. `$?` donne celui de la **dernière** commande : lisez-le tout de suite, car la commande suivante le remplace.\n\nLes autres programmes s\'en servent. `&&` ne continue que si le code est zéro, `||` seulement s\'il ne l\'est pas. Une tâche planifiée ou une chaîne de tests sur GitHub ne lit pas vos messages : elle lit ce nombre.',
      contentByEnv: {
        windows:
          'Chaque script peut rendre un **code de retour**, un nombre que personne ne voit. **Zéro veut dire que tout va bien**, tout le reste signale un problème. `$LASTEXITCODE` garde le dernier code rendu par `exit`. Un script sans `exit` n\'y touche pas : l\'ancien nombre reste. Terminez donc un script important par `exit 0`.\n\nLes autres programmes s\'en servent. Une tâche planifiée ou une chaîne de tests sur GitHub ne lit pas vos messages : elle lit ce nombre.',
      },
    },
    {
      type: 'info',
      content:
        '**Quand le script grandit : la fonction.** On donne un nom à un groupe de commandes, puis on l\'appelle comme une commande. Ses arguments sont aussi `$1`, `$2` : `saluer() { echo "Bonjour $1"; }`, puis `saluer Lina`.',
      contentByEnv: {
        windows:
          '**Donner un vrai nom aux arguments.** `param($Prenom)`, en première ligne du script, remplace `$args[0]` par `$Prenom`. On peut alors écrire `.\\salut.ps1 -Prenom Lina`, comme pour une vraie commande. Une fonction fait de même : `function Saluer($Prenom) { "Bonjour $Prenom" }`, puis `Saluer Lina`.',
      },
    },
    {
      type: 'tip',
      content: 'Écrivez la garde en premier, avant le travail. Vous pensez aux erreurs tant que vous avez la tête froide, et votre script n\'existe jamais, même une minute, sans protection.',
    },
  ],
  exercise: {
    instruction: 'Le secrétariat range chaque contrat signé dans `archives`. Écrivez un script qui copie le fichier qu\'on lui donne, et qui refuse un fichier introuvable.',
    hint: 'Deux lignes dans le script : la garde, puis la copie. La théorie construit `salut` de la même façon.',
    steps: [
      {
        instruction: 'Commencez `archiver.sh` par sa garde : si le fichier reçu en argument n\'existe pas, le script affiche `STOP` et s\'arrête avec le code 1.',
        instructionByEnv: { windows: 'Commencez `archiver.ps1` par sa garde : si le fichier reçu en argument n\'existe pas, le script affiche `STOP` et s\'arrête avec le code 1.' },
        hint: 'La garde de la théorie demande « est-ce vide ? ». La vôtre demande « ce fichier est-il absent ? », comme dans la leçon sur les conditions.',
        check: guarded,
        warn: (ctx) => trouble(ctx) ?? incomplete(ctx),
      },
      {
        instruction: 'Ajoutez la deuxième ligne, sans effacer la première : elle copie le fichier reçu dans le dossier `archives`.',
        hint: 'Même méthode, mais la ligne s\'ajoute au fichier au lieu de le remplacer. Pensez aux guillemets autour de l\'argument.',
        hintByEnv: { windows: 'Même méthode, avec le verbe Add : la ligne s\'ajoute au fichier au lieu de le remplacer.' },
        check: (ctx) => guarded(ctx) && copiesArgument(ctx),
        warn: (ctx) => {
          if (trouble(ctx)) return trouble(ctx);
          if (copyLine(ctx) && !guarded(ctx)) return 'La garde a disparu : la première ligne a été remplacée. Réécrivez-la, puis ajoutez la copie à la suite.';
          return incomplete(ctx) ?? (copyLine(ctx) ? 'La copie est là, mais elle ne se sert pas de l\'argument reçu : il est peut-être devenu vide. Réécrivez les deux lignes entre apostrophes.' : undefined);
        },
      },
      {
        instruction: 'Premier essai, le cas normal : archivez `contrat.txt` avec votre script.',
        hint: 'Lancez le script, et écrivez le nom du fichier juste après.',
        check: (ctx) => runs('archiver', ctx.command) && archived(ctx.state) && fileOf(ctx.state, 'contrat.txt') !== undefined,
        warn: (ctx) => {
          if (trouble(ctx)) return trouble(ctx);
          if (archived(ctx.state)) return 'Le contrat est archivé, mais pas par votre script : lancez-le, avec le nom du fichier.';
          if (runs('archiver', ctx.command) && shownLines(ctx).some((l) => /\bSTOP\b/i.test(l))) {
            return /contrat\.txt/.test(ctx.command) ? 'Le script refuse un fichier qui existe : sa condition est à l\'envers. Réécrivez la garde, puis la copie.' : 'Donnez un nom de fichier au script : `contrat.txt`, juste après son nom.';
          }
          return incomplete(ctx);
        },
      },
      {
        instruction: 'Deuxième essai, l\'erreur : demandez-lui d\'archiver `fantome.txt`, qui n\'existe pas. Il doit refuser.',
        hint: 'Même commande, avec l\'autre nom.',
        check: (ctx) => runs('archiver', ctx.command) && /fantome/.test(ctx.command) && shownLines(ctx).some((l) => /\bSTOP\b/i.test(l)) && !namesIn(ctx.state, 'archives').includes('fantome.txt'),
        warn: (ctx) => {
          if (fileOf(ctx.state, 'fantome.txt') !== undefined) return 'Le fichier `fantome.txt` existe maintenant : supprimez-le pour tester le refus.';
          return trouble(ctx) ?? (runs('archiver', ctx.command) && /fantome/.test(ctx.command) ? 'Le script n\'a pas refusé : relisez sa garde, puis réécrivez-le.' : undefined);
        },
      },
      {
        instruction: 'Ce refus, un autre programme doit pouvoir le voir. Affichez le code de retour que le script vient de rendre : il doit valoir 1.',
        hint: 'Une variable spéciale garde ce nombre. Si vous avez tapé autre chose entre-temps, relancez d\'abord le script avec `fantome.txt`.',
        check: (ctx) => {
          const shown = shownCode(ctx);
          return Boolean(shown && /^[1-9]\d*$/.test(shown.code) && (ctx.env === 'windows' || runs('archiver', shown.about)));
        },
        warn: (ctx) => {
          if (ctx.env === 'windows' && /\$\?/.test(ctx.command)) return '`$?` répond seulement oui ou non (True, False). Le nombre est dans l\'autre variable, celle de la théorie.';
          return shownCode(ctx) ? 'Ce n\'est pas le code du refus. Il appartient à la toute dernière commande : relancez le script avec `fantome.txt`, puis demandez le code juste après.' : undefined;
        },
      },
    ],
    setup: receive,
    successMessage: 'Voilà un script de professionnel : il sert pour n\'importe quel fichier, il refuse les erreurs, et il le dit avec un nombre que les autres programmes comprennent.',
  },
};

// ── renommer ───────────────────────────────────────────────────────────────

const PREFIX = 'mariage-';
/** The photo still holds its own number under the name `name(n)`. */
const all = (state: TerminalState, name: (n: string) => string): boolean => PHOTOS.every((n) => fileOf(state, name(n)) === photo(n));
const prefixed = (state: TerminalState): boolean => ['jpeg', 'jpg'].some((ext) => all(state, (n) => `${PREFIX}IMG_${n}.${ext}`));
const photosHeld = (state: TerminalState): number => {
  const texts = namesIn(state).map((n) => fileOf(state, n));
  return PHOTOS.filter((n) => texts.includes(photo(n))).length;
};
function photoTrouble(ctx: ExerciseCheckContext): string | undefined {
  if (photosHeld(ctx.state) < PHOTOS.length) return 'Des photos ont disparu : plusieurs ont reçu le même nom, et chacune a écrasé la précédente. C\'est pour cela qu\'on essaie à blanc. Cliquez sur « Réinitialiser ».';
  if (namesIn(ctx.state).some((n) => /(mariage-){2}/.test(n))) return 'Le préfixe est là deux fois : la boucle a tourné deux fois sur les mêmes photos. Cliquez sur « Réinitialiser ».';
  return elsewhere(ctx);
}
/** Each old name and its new one are on screen, and nothing moved. */
const rehearsed = (ctx: ExerciseCheckContext): boolean => {
  const rows = printed(ctx.lines).split('\n');
  return PHOTOS.every((n) => rows.some((r) => new RegExp(`(?<!${PREFIX})IMG_${n}\\.jpeg`).test(r) && r.includes(`${PREFIX}IMG_${n}.jpeg`)))
    && all(ctx.state, (n) => `IMG_${n}.jpeg`);
};

export const renommer: Lesson = {
  id: 'renommer',
  title: 'Renommer en série — Deux cents photos avant midi',
  description: 'Ajouter un préfixe, changer une extension : tout un dossier renommé en une ligne, sans en perdre un',
  blocks: [
    {
      type: 'text',
      content:
        'Un appareil photo donne des noms comme `IMG_0412`. Un client veut des noms qui se comprennent. À la main, deux cents photos prennent une matinée, avec des fautes de frappe en prime. C\'est le travail rêvé pour une boucle : renommer, c\'est `mv` avec un nouveau nom calculé.',
      contentByEnv: {
        windows:
          'Un appareil photo donne des noms comme `IMG_0412`. Un client veut des noms qui se comprennent. À la main, deux cents photos prennent une matinée, avec des fautes de frappe en prime. PowerShell a une commande pour cela, `Rename-Item`, qui calcule le nouveau nom de chaque fichier.',
      },
    },
    {
      type: 'code',
      content: '$ for f in *.txt; do echo mv "$f" "2026-$f"; done\nmv note-1.txt 2026-note-1.txt\nmv note-2.txt 2026-note-2.txt',
      contentByEnv: {
        windows: 'PS> Get-ChildItem *.txt | Rename-Item -NewName { "2026-$($_.Name)" } -WhatIf\nWhat if: Performing the operation "Rename File" on target "Item: C:\\Users\\user\\atelier\\note-1.txt Destination: C:\\Users\\user\\atelier\\2026-note-1.txt".\nWhat if: Performing the operation "Rename File" on target "Item: C:\\Users\\user\\atelier\\note-2.txt Destination: C:\\Users\\user\\atelier\\2026-note-2.txt".',
      },
      label: 'L\'essai à blanc : rien n\'est renommé',
    },
    {
      type: 'text',
      content:
        '**L\'essai à blanc.** `echo` devant `mv` affiche la commande au lieu de la lancer. Lisez chaque ligne : l\'ancien nom à gauche, le nouveau à droite. Tout est juste ? Rappelez la ligne avec la flèche du haut, et retirez `echo`.\n\n**Le préfixe** se colle devant la variable : `"2026-$f"`.',
      contentByEnv: {
        windows:
          '**L\'essai à blanc.** Avec `-WhatIf` (« et si ? »), PowerShell raconte ce qu\'il ferait, et ne fait rien. Lisez chaque ligne : l\'ancien nom après `Item`, le nouveau après `Destination`. Tout est juste ? Rappelez la ligne avec la flèche du haut, et retirez `-WhatIf`.\n\n**Le nouveau nom se calcule entre accolades.** `$_` est le fichier du moment, `$_.Name` son nom. Le préfixe se colle devant : `"2026-$($_.Name)"`.',
      },
    },
    {
      type: 'code',
      content: '$ f=note-1.txt\n$ echo "${f%.txt}"\nnote-1\n$ for f in *.txt; do mv "$f" "${f%.txt}.md"; done\n$ ls *.md\nnote-1.md  note-2.md',
      contentByEnv: {
        windows: 'PS> "note-1.txt" -replace \'\\.txt$\', \'.md\'\nnote-1.md\nPS> Get-ChildItem *.txt | Rename-Item -NewName { $_.Name -replace \'\\.txt$\', \'.md\' }\nPS> (Get-ChildItem *.md).Name\nnote-1.md\nnote-2.md',
      },
      label: 'Changer l\'extension',
    },
    {
      type: 'text',
      content:
        '`${f%.txt}` relit la variable **sans** sa fin `.txt`. Il reste à coller la nouvelle : `"${f%.txt}.md"`. Le `%` coupe à la fin du nom. Son jumeau, `#`, coupe au début : `${f#2026-}` retire le préfixe.',
      contentByEnv: {
        windows:
          '`-replace` prend deux textes : ce qu\'on cherche, puis ce qu\'on met à la place. Le premier est un motif. `\\.` veut dire « un vrai point », et `$` « à la fin du nom ». Sans eux, `mon.txt.zip` serait abîmé au milieu.',
      },
    },
    {
      type: 'warning',
      content:
        '**Deux fichiers pour un seul nom : le second écrase le premier, sans un mot.** C\'est ainsi qu\'on perd des photos. Avec `mv -n`, la commande refuse d\'écraser : le fichier garde son ancien nom. Prenez cette habitude pour tout renommage en série.',
      contentByEnv: {
        windows:
          '**Deux fichiers pour un seul nom ?** `Rename-Item` refuse d\'écraser : il affiche une erreur, et le fichier garde son ancien nom. Lisez toujours les erreurs rouges : elles disent quels fichiers n\'ont pas été renommés.',
      },
    },
    {
      type: 'tip',
      content: 'Un numéro sur deux chiffres (`01`, `02`… `10`) garde les fichiers dans le bon ordre. Avec `1`, `2`, `10`, beaucoup de programmes classent le 10 avant le 2.',
    },
  ],
  exercise: {
    instruction: 'Quatre photos d\'un mariage attendent d\'être livrées. Le site de la cliente veut `mariage-` au début de chaque nom, et `.jpg` à la fin.',
    hint: 'Trois temps : essayer à blanc, ajouter le préfixe, changer l\'extension.',
    steps: [
      {
        instruction: 'Essayez à blanc : affichez l\'ancien et le nouveau nom de chaque photo `.jpeg`, avec `mariage-` devant. Rien ne doit être renommé.',
        hint: 'C\'est le premier exemple de la théorie. Seuls changent la liste des fichiers et le préfixe.',
        check: (ctx) => rehearsed(ctx) || prefixed(ctx.state),
        warn: (ctx) => {
          if (photoTrouble(ctx)) return photoTrouble(ctx);
          if (/\.txt/.test(printed(ctx.lines))) return 'Seules les photos sont à renommer : ne prenez que les fichiers en `.jpeg`.';
          return printed(ctx.lines).includes(`${PREFIX}IMG_`) ? 'On voit les nouveaux noms, mais pas les anciens : montrez les deux sur chaque ligne.' : undefined;
        },
      },
      {
        instruction: 'Tout est juste : ajoutez pour de bon `mariage-` devant le nom des quatre photos.',
        hint: 'Rappelez la ligne avec la flèche du haut, et retirez ce qui en faisait un essai.',
        check: (ctx) => prefixed(ctx.state),
        warn: (ctx) => photoTrouble(ctx) ?? (rehearsed(ctx) ? 'C\'est encore l\'essai à blanc : rien n\'a été renommé.' : undefined),
      },
      {
        instruction: 'Dernière demande : les quatre photos doivent finir par `.jpg`, et non plus par `.jpeg`.',
        hint: 'Retirez la fin du nom, puis collez la nouvelle. La théorie le fait de `.txt` vers `.md`.',
        hintByEnv: { windows: 'Remplacez la fin du nom par la nouvelle. La théorie le fait de `.txt` vers `.md`.' },
        check: ({ state }) => all(state, (n) => `${PREFIX}IMG_${n}.jpg`),
        warn: (ctx) => {
          if (photoTrouble(ctx)) return photoTrouble(ctx);
          if (namesIn(ctx.state).some((n) => /\.jpeg\.jpg$/.test(n))) return 'Les noms finissent par `.jpeg.jpg` : la nouvelle fin a été collée sans retirer l\'ancienne. Cliquez sur « Réinitialiser », ou retirez `.jpeg.jpg` de la même façon.';
          return all(ctx.state, (n) => `IMG_${n}.jpg`) ? 'L\'extension est bonne, mais le préfixe `mariage-` a disparu : remettez-le.' : undefined;
        },
      },
    ],
    setup: rename,
    successMessage: 'Livrées, à l\'heure, et sans en perdre une. Pour deux cents photos, ce seraient les mêmes trois lignes. Vous venez de gagner une matinée.',
  },
};
