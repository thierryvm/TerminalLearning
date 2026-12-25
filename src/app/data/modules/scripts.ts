/**
 * Module « Scripts & automatisation », first two lessons: `if`, then the loops.
 * The other four are in scriptsArguments.ts and scriptsListe.ts.
 * English in i18n/lessons/scripts.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson, Module } from '../curriculum';
import { CONF_FILES, decide, repeat } from '../scriptsSetup';
import { shownLines } from './journauxChecks';
import { argumentsEtCodes, renommer } from './scriptsArguments';
import { SPACES, badBrackets, elsewhere, fileOf, isFolder, runs, scriptCode, scriptName } from './scriptsChecks';
import { lireUneListe, missionScripts } from './scriptsListe';

const BACKUP = 'sauvegarde.zip';
const verifier = (ctx: ExerciseCheckContext): string => scriptCode('verifier', ctx);
const FOLDER_TEST = /(?:\[|\btest)\s+-d\s/;
/** The script tests the file, and holds both answers. */
const decides = (ctx: ExerciseCheckContext): boolean =>
  verifier(ctx).includes(BACKUP) && !badBrackets(verifier(ctx), ctx) && !FOLDER_TEST.test(verifier(ctx)) && /\bif\b|&&/.test(verifier(ctx)) && /\bOK\b/.test(verifier(ctx)) && /\bABSENT\b/.test(verifier(ctx));
const printed = (ctx: ExerciseCheckContext): string => ctx.lines.map((l) => l.text.trim()).filter(Boolean).join('|');
/** The question asked straight at the prompt, before any script: one answer shows, and nothing goes to a file. */
const askedAtPrompt = (ctx: ExerciseCheckContext): boolean =>
  ctx.command.includes(BACKUP) && /\[|\btest\b|Test-Path/i.test(ctx.command) && !/>|Set-Content|Out-File/i.test(ctx.command)
  && /\bOK\b/.test(ctx.command) && /\bABSENT\b/.test(ctx.command) && printed(ctx) === (fileOf(ctx.state, BACKUP) === undefined ? 'ABSENT' : 'OK');
const answers = (ctx: ExerciseCheckContext, word: string): boolean => runs('verifier', ctx.command) && shownLines(ctx).join('|') === word;
const noScript = (ctx: ExerciseCheckContext): string | undefined => {
  if (elsewhere(ctx)) return elsewhere(ctx);
  if (decides(ctx)) return undefined;
  if (badBrackets(verifier(ctx), ctx)) return SPACES;
  if (FOLDER_TEST.test(verifier(ctx))) return '`-d` cherche un dossier. Pour un fichier, la théorie donne une autre lettre.';
  return verifier(ctx).trim() ? `\`${scriptName('verifier', ctx)}\` ne contient pas encore toute la décision : le nom du fichier à chercher, puis les deux réponses, \`OK\` et \`ABSENT\`.` : undefined;
};

const conditions: Lesson = {
  id: 'conditions',
  title: 'if — Laisser le script décider',
  description: 'Un fichier existe ou non, un texte est présent ou non : le script regarde, puis choisit quoi faire',
  blocks: [
    {
      type: 'text',
      content:
        'Jusqu\'ici, vos scripts lancent leurs lignes de haut en bas, sans réfléchir. Un script utile **regarde avant d\'agir** : si la sauvegarde existe, continuer ; sinon, prévenir. Ce choix s\'écrit avec `if`, qui veut dire « si ».',
    },
    {
      type: 'code',
      content: '$ if [ -f journal.txt ]; then echo "Trouvé"; else echo "Rien ici"; fi\nTrouvé\n$ if [ -f agenda.txt ]; then echo "Trouvé"; else echo "Rien ici"; fi\nRien ici',
      contentByEnv: {
        windows: 'PS> if (Test-Path journal.txt) { "Trouvé" } else { "Rien ici" }\nTrouvé\nPS> if (Test-Path agenda.txt) { "Trouvé" } else { "Rien ici" }\nRien ici',
      },
      label: 'La même question, deux réponses',
    },
    {
      type: 'text',
      content:
        '**Lisez-le à voix haute.** « Si (`if`) le fichier existe, alors (`then`) affiche Trouvé, sinon (`else`) affiche Rien ici, fin (`fi`). » `fi`, c\'est `if` à l\'envers. La partie `else` est facultative.\n\n**La question se pose entre crochets.**\n• `[ -f nom ]` : ce fichier existe-t-il ?\n• `[ -d nom ]` : ce dossier existe-t-il ?\n• `[ ! -f nom ]` : ce fichier est-il absent ? Le `!` inverse la réponse.\n• `[ "$a" = "oui" ]` : ces deux textes sont-ils identiques ?\n• `[ "$n" -gt 10 ]` : ce nombre est-il plus grand que 10 ? `-lt` : plus petit. `-eq` : égal.',
      contentByEnv: {
        windows:
          '**Lisez-le à voix haute.** « Si (`if`) ce chemin existe, affiche Trouvé, sinon (`else`) affiche Rien ici. » La question va entre parenthèses, chaque réponse entre accolades. La partie `else` est facultative.\n\n**La question peut être :**\n• `(Test-Path nom)` : ce fichier ou ce dossier existe-t-il ?\n• `(-not (Test-Path nom))` : est-il absent ? `-not` inverse la réponse.\n• `($a -eq "oui")` : ces deux textes sont-ils identiques ?\n• `($n -gt 10)` : ce nombre est-il plus grand que 10 ? `-lt` : plus petit.',
      },
    },
    {
      type: 'warning',
      content:
        '**Les espaces comptent.** `[` est une vraie commande : il lui faut une espace après, et une autre avant le `]`. Sans elles, le shell se plaint de `[-f` ou de `]`, sans jamais parler d\'espace. C\'est l\'erreur la plus fréquente de tous les débutants.',
      contentByEnv: {
        windows:
          '**Pas de `=` dans une question.** En PowerShell, `=` range une valeur dans une variable. Pour comparer, on écrit `-eq`. `if ($a = "oui")` ne pose pas de question : il change `$a`, puis répond toujours oui.',
      },
    },
    {
      type: 'code',
      content: '$ if grep -q "erreur" journal.txt; then echo "À lire ce matin"; fi\nÀ lire ce matin',
      contentByEnv: { windows: 'PS> if (Select-String "erreur" journal.txt) { "À lire ce matin" }\nÀ lire ce matin' },
      label: 'Une commande peut être la question',
    },
    {
      type: 'info',
      content:
        'Les crochets ne sont pas obligatoires : `if` accepte n\'importe quelle commande, et regarde si elle a **réussi**. `grep -q` cherche sans rien afficher : trouvé, c\'est oui ; pas trouvé, c\'est non.',
      contentByEnv: {
        windows: 'N\'importe quelle commande peut servir de question. Si elle rend une ligne ou un objet, c\'est oui ; rien, `False` ou `0`, c\'est non. Ici, `Select-String` a trouvé une ligne.',
      },
    },
    {
      type: 'code',
      content: '$ echo \'if [ -d photos ]; then echo "Dossier prêt"; else echo "Dossier à créer"; fi\' > dossier.sh\n$ bash dossier.sh\nDossier à créer\n$ mkdir photos\n$ bash dossier.sh\nDossier prêt',
      contentByEnv: {
        windows: 'PS> Set-Content dossier.ps1 \'if (Test-Path photos) { "Dossier prêt" } else { "Dossier à créer" }\'\nPS> .\\dossier.ps1\nDossier à créer\nPS> New-Item -ItemType Directory photos\nPS> .\\dossier.ps1\nDossier prêt',
      },
      label: 'Dans un script, testé dans les deux cas',
    },
    {
      type: 'info',
      content:
        'Tout le script est entre apostrophes : elles gardent le texte tel quel, guillemets compris, et `>` l\'écrit dans le fichier. `bash dossier.sh` le lance sans avoir besoin du droit d\'exécution. Dans un éditeur de texte, on écrirait `then`, `else` et `fi` chacun sur sa ligne : le résultat est le même.',
      contentByEnv: {
        windows:
          'Tout le script est entre apostrophes : elles gardent le texte tel quel, guillemets compris. Dans un éditeur de texte, on mettrait chaque accolade sur sa ligne : le résultat est le même. Sur ce terminal, vos scripts sont déjà autorisés. Sur un PC neuf, faites-le une fois, comme dans la leçon sur les scripts.',
      },
    },
    {
      type: 'tip',
      content: 'Un `if` a deux chemins, donc deux essais. Un script testé dans le seul cas où tout va bien n\'est pas testé : provoquez aussi l\'autre cas, exprès.',
    },
  ],
  exercise: {
    instruction: 'Chaque matin, quelqu\'un ouvre un dossier pour voir si la sauvegarde est là. Écrivez le script qui le fait à sa place, puis testez-le dans les deux cas.',
    hint: 'La théorie écrit et teste un script presque pareil, pour un dossier. Le vôtre cherche un fichier.',
    steps: [
      {
        instruction: 'Posez d\'abord la question au terminal, sans fichier : il affiche `OK` si `sauvegarde.zip` existe, `ABSENT` sinon.',
        hint: 'La question entre crochets, celle qui cherche un fichier, puis les deux réponses. Tout tient sur une ligne.',
        hintByEnv: { windows: 'La question entre parenthèses, puis chaque réponse entre accolades. Tout tient sur une ligne.' },
        check: (ctx) => askedAtPrompt(ctx) || decides(ctx),
        warn: (ctx) => {
          // Already writing the script: its advice is the one that helps.
          if (elsewhere(ctx) || verifier(ctx).trim()) return noScript(ctx);
          if (!ctx.command.includes(BACKUP)) return undefined;
          if (badBrackets(ctx.command, ctx)) return SPACES;
          if (/^(OK|ABSENT)$/.test(printed(ctx))) return 'Les deux réponses sont inversées : `OK` quand le fichier existe, `ABSENT` quand il n\'existe pas.';
          return FOLDER_TEST.test(ctx.command) ? '`-d` cherche un dossier. Pour un fichier, la théorie donne une autre lettre.' : undefined;
        },
      },
      {
        instruction: 'Écrivez le script `verifier.sh`. Si le fichier `sauvegarde.zip` existe, il affiche `OK`. Sinon, il affiche `ABSENT`.',
        instructionByEnv: { windows: 'Écrivez le script `verifier.ps1`. Si le fichier `sauvegarde.zip` existe, il affiche `OK`. Sinon, il affiche `ABSENT`.' },
        hint: 'La ligne que vous venez d\'essayer, ou presque : mettez-la entre apostrophes, et envoyez-la dans le fichier.',
        check: decides,
        warn: noScript,
      },
      {
        instruction: 'Lancez votre script. La sauvegarde n\'est pas là : il doit répondre `ABSENT`.',
        hint: 'Le programme qui lit les scripts, puis le nom du vôtre.',
        hintByEnv: { windows: 'Le point, la barre inverse, puis le nom du script.' },
        check: (ctx) => answers(ctx, 'ABSENT'),
        warn: (ctx) => {
          if (answers(ctx, 'OK')) {
            return fileOf(ctx.state, BACKUP) === undefined
              ? 'Il répond `OK` alors que le fichier n\'existe pas : les deux réponses sont inversées. Réécrivez le script.'
              : 'Le fichier `sauvegarde.zip` existe déjà : supprimez-le, puis relancez le script pour voir l\'autre réponse.';
          }
          return noScript(ctx) ?? (runs('verifier', ctx.command) ? 'Le script ne répond pas un seul mot, `OK` ou `ABSENT`. Relisez-le, puis réécrivez-le.' : undefined);
        },
      },
      {
        instruction: 'Passez à l\'autre cas : créez un fichier vide nommé `sauvegarde.zip`.',
        hint: 'La commande qui crée un fichier vide, vue dans le module Fichiers.',
        check: ({ state }) => fileOf(state, BACKUP) !== undefined,
        warn: elsewhere,
      },
      {
        instruction: 'Relancez le script : sa réponse doit changer toute seule.',
        hint: 'La flèche du haut rappelle vos commandes précédentes.',
        check: (ctx) => answers(ctx, 'OK'),
        warn: (ctx) => {
          if (fileOf(ctx.state, BACKUP) === undefined) return elsewhere(ctx) ?? 'Le fichier `sauvegarde.zip` n\'est plus là : créez-le de nouveau.';
          return answers(ctx, 'ABSENT') ? 'Il répond encore `ABSENT` : le nom du fichier est-il écrit exactement pareil dans le script ? Réécrivez-le.' : noScript(ctx);
        },
      },
    ],
    setup: decide,
    successMessage: 'Bravo ! Vous n\'avez rien changé au script, et sa réponse a changé : il regarde vraiment. Lancé chaque matin par une tâche planifiée, il fait le contrôle à votre place.',
  },
};

// ── boucles ────────────────────────────────────────────────────────────────

const CONFS = Object.keys(CONF_FILES);
const originals = (ctx: ExerciseCheckContext): string | undefined =>
  CONFS.some((f) => fileOf(ctx.state, f) !== CONF_FILES[f]) ? 'Un des fichiers de réglages a changé ou disparu. Cliquez sur « Réinitialiser » pour les retrouver.' : elsewhere(ctx);
const copied = ({ state }: ExerciseCheckContext): string[] => CONFS.filter((f) => fileOf(state, `${f}.bak`) === CONF_FILES[f]);
const WEEKS = ['semaine-1', 'semaine-2', 'semaine-3', 'semaine-4'];

const boucles: Lesson = {
  id: 'boucles',
  title: 'Les boucles — Une commande, cent fichiers',
  description: 'Répéter la même action sur chaque fichier d\'un dossier, sans la retaper',
  blocks: [
    {
      type: 'text',
      content:
        'Copier un fichier, c\'est une commande. En copier deux cents, chacun sous un nouveau nom, c\'est une matinée perdue, ou une **boucle**. Vous écrivez l\'action une fois, l\'ordinateur la répète pour chaque élément d\'une liste.',
    },
    {
      type: 'code',
      content: '$ for f in *.txt; do echo "Note : $f"; done\nNote : lundi.txt\nNote : mardi.txt',
      contentByEnv: { windows: 'PS> foreach ($f in Get-ChildItem *.txt) { "Note : $($f.Name)" }\nNote : lundi.txt\nNote : mardi.txt' },
      label: 'Un tour par fichier',
    },
    {
      type: 'text',
      content:
        '**Lisez-la à voix haute.** « Pour (`for`) chaque `f` dans (`in`) la liste des `.txt`, fais (`do`) ceci, terminé (`done`). »\n• `*.txt` devient la liste des fichiers qui finissent par `.txt`.\n• `f` est une variable, au nom de votre choix. À chaque tour, elle contient le fichier suivant.\n• `$f` la relit. `"$f.old"` colle un morceau à la fin du nom : `lundi.txt` devient `lundi.txt.old`.',
      contentByEnv: {
        windows:
          '**Lisez-la à voix haute.** « Pour chaque (`foreach`) `$f` dans (`in`) la liste des `.txt`, fais ce qui est entre accolades. »\n• `Get-ChildItem *.txt` donne la liste des fichiers qui finissent par `.txt`.\n• `$f` est une variable, au nom de votre choix. À chaque tour, elle contient le fichier suivant.\n• `$f.Name` est son nom. À l\'intérieur d\'un texte, on l\'entoure : `"$($f.Name).old"` donne `lundi.txt.old`.',
      },
    },
    {
      type: 'warning',
      content:
        '**Toujours des guillemets autour de `"$f"`.** Un fichier nommé `mon texte.txt` contient une espace. Sans guillemets, bash y voit deux fichiers, `mon` et `texte.txt`, et l\'action échoue ou touche le mauvais. Avec les guillemets, le nom reste entier.',
      contentByEnv: {
        macos:
          '**Toujours des guillemets autour de `"$f"`.** Un fichier nommé `mon texte.txt` contient une espace. Le shell de votre Mac, zsh, garde le nom entier même sans guillemets. Mais bash, qui lance la plupart des scripts, y voit deux fichiers, `mon` et `texte.txt`. Avec les guillemets, votre boucle marche partout.',
        windows:
          '**Dans un texte, `$f.Name` ne suffit pas.** PowerShell remplacerait `$f`, puis écrirait `.Name` tel quel. Le `$( )` lui dit de calculer tout ce qui est dedans d\'abord : `"$($f.Name).old"`.',
      },
    },
    {
      type: 'code',
      content: '$ for i in 1 2 3; do echo "Table $i"; done\nTable 1\nTable 2\nTable 3\n$ for i in {1..3}; do mkdir "lot-$i"; done\n$ ls -d lot-*\nlot-1  lot-2  lot-3',
      contentByEnv: {
        windows: 'PS> foreach ($i in 1..3) { "Table $i" }\nTable 1\nTable 2\nTable 3\nPS> foreach ($i in 1..3) { mkdir "lot-$i" }\nPS> (Get-ChildItem lot-*).Name\nlot-1\nlot-2\nlot-3',
      },
      label: 'Compter, au lieu de lister',
    },
    {
      type: 'info',
      content:
        '`{1..3}` s\'écrit sans espace et donne `1 2 3`. La liste peut aussi être faite à la main : `for ville in Liège Namur Mons`. Une autre boucle, `while`, répète tant qu\'une condition est vraie : vous la verrez avec les listes. Une boucle qui ne s\'arrête pas se coupe avec Ctrl + C.',
      contentByEnv: {
        windows:
          '`1..3` donne `1`, `2`, `3`. La liste peut aussi être faite à la main : `foreach ($ville in "Liège", "Namur", "Mons")`. Vous connaissez déjà une cousine, `ForEach-Object`, qui répète aussi, mais au bout d\'un `|`. Une boucle qui ne s\'arrête pas se coupe avec Ctrl + C.',
      },
    },
    {
      type: 'tip',
      content:
        '**Le réflexe des professionnels : afficher d\'abord, agir ensuite.** Écrivez la boucle avec `echo`, lisez la liste, puis remplacez `echo` par la vraie commande. Une erreur affichée ne coûte rien. Deux cents fichiers abîmés, si.',
      contentByEnv: {
        windows:
          '**Le réflexe des professionnels : afficher d\'abord, agir ensuite.** Écrivez la boucle avec un simple texte entre guillemets, lisez la liste, puis remplacez-le par la vraie commande. Une erreur affichée ne coûte rien. Deux cents fichiers abîmés, si.',
      },
    },
  ],
  exercise: {
    instruction: 'Avant de toucher aux réglages d\'un site, on en garde une copie. Ce dossier contient trois fichiers `.conf` : copiez-les tous, en une seule ligne.',
    hint: 'Une boucle à chaque étape. D\'abord elle affiche, ensuite elle agit.',
    steps: [
      {
        instruction: 'Affichez d\'abord ce que vous allez copier : une ligne par fichier `.conf`, avec le mot `Backup` (« sauvegarde ») suivi de son nom.',
        hint: 'Reprenez la première boucle de la théorie. Changez la liste de fichiers, et le texte affiché.',
        check: (ctx) => {
          const rows = shownLines({ ...ctx, command: '' }).filter((r) => /^backup\b/i.test(r)).map((r) => r.replace(/^\w+\s*(?:(?:de|of)\s)?[\s:>-]*/i, ''));
          return rows.length === CONFS.length && CONFS.every((f) => rows.includes(f));
        },
        warn: (ctx) => {
          if (originals(ctx)) return originals(ctx);
          const rows = shownLines({ ...ctx, command: '' });
          if (rows.some((r) => /\*\.conf/.test(r))) return 'L\'étoile est restée telle quelle : elle ne doit pas être entre guillemets.';
          if (ctx.env === 'windows' && rows.some((r) => /^backup\b.*:\\/i.test(r))) return 'Le chemin entier s\'affiche. Dans un texte, le nom seul demande une écriture spéciale : `$($f.Name)`.';
          if (!rows.some((r) => /backup/i.test(r)) && CONFS.every((f) => rows.some((r) => r.includes(f)))) return 'La liste est juste. Il manque le mot `Backup` au début de chaque ligne.';
          if (rows.some((r) => /lundi\.txt/.test(r))) return 'La liste contient d\'autres fichiers : ne gardez que ceux qui finissent par `.conf`.';
          return rows.some((r) => /^backup\s*:?\s*f?$/i.test(r)) ? 'Le nom du fichier n\'apparaît pas : relisez la variable avec un `$` devant.' : undefined;
        },
      },
      {
        instruction: 'La liste est bonne : agissez. Faites une copie de chaque fichier `.conf`, avec le même nom suivi de `.bak`. Par exemple, `site.conf` donne `site.conf.bak`.',
        hint: 'Même boucle. À la place de l\'affichage, la commande qui copie : le fichier, puis son nouveau nom.',
        check: (ctx) => copied(ctx).length === CONFS.length && !originals(ctx),
        warn: (ctx) => {
          if (originals(ctx)) return originals(ctx);
          const done = copied(ctx).length;
          if (done > 0 && !copied(ctx).includes('site test.conf')) return 'Il manque `site test.conf.bak`. Ce nom contient une espace : protégez la variable avec des guillemets, aux deux endroits.';
          return done > 0 ? 'Il manque encore des copies : laissez la boucle parcourir tous les `.conf`.' : undefined;
        },
      },
      {
        instruction: 'Une dernière, avec des nombres : créez les quatre dossiers `semaine-1` à `semaine-4`.',
        hint: 'La théorie crée trois dossiers en comptant. Changez le nom et le dernier nombre.',
        check: ({ state }) => WEEKS.every((w) => isFolder(state, w)),
        warn: (ctx) => elsewhere(ctx) ?? (WEEKS.some((w) => isFolder(ctx.state, w)) ? 'Il manque des dossiers : le compte doit aller de 1 à 4. Ceux qui existent déjà ne gênent pas.' : undefined),
      },
    ],
    setup: repeat,
    successMessage: 'Trois copies, puis quatre dossiers, en deux lignes. Avec trois cents fichiers, vous auriez tapé exactement la même chose.',
  },
};

export const scripts: Module = {
  id: 'scripts',
  title: 'Scripts & automatisation',
  description: 'Conditions, boucles, arguments, renommage en série : faites travailler l\'ordinateur à votre place',
  iconName: 'Repeat',
  color: '#facc15',
  level: 3,
  prerequisites: ['variables'],
  unlocks: [],
  lessons: [conditions, boucles, argumentsEtCodes, renommer, lireUneListe, missionScripts],
};
