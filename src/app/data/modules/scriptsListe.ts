/**
 * Last two lessons of « Scripts & automatisation »: a list read line by line,
 * then a mission with no command given.
 * English in i18n/lessons/scripts-3.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { ACCOUNTS, accounts, NEWCOMERS, OLD_COPY, PUPILS, readList } from '../scriptsSetup';
import { shownLines } from './journauxChecks';
import { SPACES, badBrackets, elsewhere, fileOf, isFolder, namesIn, runs, scriptCode, scriptName, shownCode } from './scriptsChecks';

const greeted = (ctx: ExerciseCheckContext): boolean => {
  const rows = shownLines({ ...ctx, command: '' });
  return rows.length === PUPILS.length && PUPILS.every((p) => rows.some((r) => r === `Badge ${p}`));
};
const inClass = (ctx: ExerciseCheckContext, names: string[]): boolean => names.every((n) => isFolder(ctx.state, 'classe', n));
/** `for n in $(cat eleves.txt)` cuts « Adam Martin » in two. */
const cutNames = (ctx: ExerciseCheckContext): boolean => [...PUPILS, ...NEWCOMERS].some((n) => n.includes(' ') && isFolder(ctx.state, 'classe', n.split(' ')[1]));
const CUT = 'Un nom composé a donné deux dossiers : la liste a été lue mot par mot, et non ligne par ligne. Supprimez le dossier `classe`, puis reprenez la boucle de la théorie.';
const rentree = (ctx: ExerciseCheckContext): string => scriptCode('rentree', ctx);
const readsArgument = (ctx: ExerciseCheckContext): boolean =>
  /\$\{?1\b|\$args\[0\]|\bparam\s*\(/i.test(rentree(ctx)) && /classe/.test(rentree(ctx)) && /\b(mkdir|md|new-item|ni)\b/i.test(rentree(ctx)) && /\b(while|for|foreach|foreach-object|xargs)\b|%/i.test(rentree(ctx));
function listTrouble(ctx: ExerciseCheckContext): string | undefined {
  if (fileOf(ctx.state, 'eleves.txt') !== PUPILS.join('\n') || fileOf(ctx.state, 'nouveaux.txt') !== NEWCOMERS.join('\n')) {
    return 'Une des listes a changé ou disparu. Attention au sens : `<` lit un fichier, `>` le remplace. Cliquez sur « Réinitialiser ».';
  }
  return elsewhere(ctx) ?? (cutNames(ctx) ? CUT : undefined);
}

export const lireUneListe: Lesson = {
  id: 'lire-une-liste',
  title: 'Lire une liste — Un fichier, une action par ligne',
  description: 'Des noms, des serveurs, des adresses dans un fichier : faire la même chose pour chaque ligne',
  blocks: [
    {
      type: 'text',
      content:
        'Dans la vraie vie, la liste ne sort pas d\'un dossier : quelqu\'un vous l\'envoie. Vingt-cinq élèves, quarante serveurs, une ligne chacun. Il faut créer un dossier, un compte, une vérification pour chacun. Le script lit le fichier, **ligne par ligne**.',
    },
    {
      type: 'code',
      content: '$ cat courses.txt\npain\nhuile de noix\n$ while read -r article; do echo "Acheter : $article"; done < courses.txt\nAcheter : pain\nAcheter : huile de noix',
      contentByEnv: {
        windows: 'PS> Get-Content courses.txt\npain\nhuile de noix\nPS> foreach ($article in Get-Content courses.txt) { "Acheter : $article" }\nAcheter : pain\nAcheter : huile de noix',
      },
      label: 'Un tour par ligne',
    },
    {
      type: 'text',
      content:
        '**Lisez-la à voix haute.** « Tant que (`while`) je peux lire (`read`) une ligne dans `article`, fais ceci. Les lignes viennent (`<`) de `courses.txt`. »\n• `read` prend une ligne et la range dans la variable. Quand il n\'y en a plus, il échoue, et la boucle s\'arrête.\n• `-r` garde les barres inverses telles quelles. Écrivez-le toujours.\n• `<` est le miroir de `>` : le fichier entre dans la boucle au lieu d\'en sortir.',
      contentByEnv: {
        windows:
          '`Get-Content` rend les lignes du fichier, une par une, et `foreach` fait un tour pour chacune. Une ligne reste entière, espaces compris : « huile de noix » est un seul article. Ici, `$article` est déjà un texte : pas besoin de `.Name`, qui servait pour les fichiers.',
      },
    },
    {
      type: 'warning',
      content:
        '**Le piège : `for article in $(cat courses.txt)`.** Cette boucle coupe à chaque espace. « huile de noix » devient trois articles : `huile`, `de`, `noix`. Pour lire des lignes, c\'est `while read`.\n\nEt si la dernière ligne du fichier ne finit pas par un retour à la ligne, `read` la saute. Une liste envoyée depuis un autre logiciel a parfois ce défaut : comparez le nombre de résultats au nombre de lignes.',
      contentByEnv: {
        windows:
          '**Attention aux lignes vides.** Une ligne vide à la fin de la liste fait un tour de plus, avec un nom vide. Et une liste enregistrée par un vieux logiciel peut montrer `�` à la place de `é` : relisez-la avec `Get-Content` avant de lancer quoi que ce soit.',
      },
    },
    {
      type: 'code',
      content: '$ n=0; while read -r article; do n=$((n+1)); echo "$n. $article"; done < courses.txt\n1. pain\n2. huile de noix\n$ while read -r article; do mkdir -p "rayons/$article"; done < courses.txt\n$ ls rayons\nhuile de noix  pain',
      contentByEnv: {
        windows: 'PS> $n = 0; foreach ($article in Get-Content courses.txt) { $n++; "$n. $article" }\n1. pain\n2. huile de noix\nPS> foreach ($article in Get-Content courses.txt) { mkdir "rayons/$article" }\nPS> (Get-ChildItem rayons).Name\nhuile de noix\npain',
      },
      label: 'Compter les lignes, puis agir pour chacune',
    },
    {
      type: 'info',
      content:
        '`$((n+1))` calcule. `mkdir -p` crée aussi le dossier parent s\'il manque, et ne se plaint pas si le dossier existe déjà : on peut relancer le script sans crainte. Dans un script, remplacez le nom du fichier par `"$1"` : `done < "$1"`. Il lira la liste qu\'on lui donne.',
      contentByEnv: {
        windows:
          '`$n++` ajoute un. `mkdir` crée aussi le dossier parent s\'il manque. Dans un script, remplacez le nom du fichier par `$args[0]` : `Get-Content $args[0]`. Il lira la liste qu\'on lui donne.',
      },
    },
    {
      type: 'tip',
      content: 'Une liste reçue n\'est jamais propre. Avant d\'agir, affichez : combien de lignes, des lignes vides, des doublons ? La boucle d\'affichage du début sert exactement à cela.',
    },
  ],
  exercise: {
    instruction: 'C\'est la rentrée. Une enseignante vous envoie sa liste, `eleves.txt` : il faut un dossier par élève. Demain, il y aura une autre liste : prévoyez un script.',
    hint: 'La théorie fait tout cela avec une liste de courses.',
    steps: [
      {
        instruction: 'Vérifiez d\'abord la lecture : affichez le mot `Badge` suivi du nom, une ligne par élève de `eleves.txt`.',
        hint: 'La première boucle de la théorie, avec un autre fichier et un autre texte.',
        check: greeted,
        warn: (ctx) => {
          if (listTrouble(ctx)) return listTrouble(ctx);
          return shownLines({ ...ctx, command: '' }).some((l) => l === 'Badge Martin') ? 'Adam Martin est coupé en deux : votre boucle lit des mots, pas des lignes.' : undefined;
        },
      },
      {
        instruction: 'La liste se lit bien. Créez un dossier par élève, dans un dossier `classe`.',
        hint: 'Même boucle. La théorie crée des dossiers dans `rayons` : regardez comment elle évite d\'avoir à créer ce dossier avant.',
        hintByEnv: { windows: 'Même boucle. La théorie crée des dossiers dans `rayons`, qui n\'existait pas encore.' },
        check: (ctx) => inClass(ctx, PUPILS) && !cutNames(ctx),
        warn: (ctx) => {
          if (listTrouble(ctx)) return listTrouble(ctx);
          return PUPILS.some((p) => isFolder(ctx.state, p)) ? 'Les dossiers sont créés, mais pas dans `classe` : ajoutez ce nom et une barre oblique devant celui de l\'élève.' : undefined;
        },
      },
      {
        instruction: 'Écrivez `rentree.sh` : il fait la même chose, mais avec la liste qu\'on lui donne en argument.',
        instructionByEnv: { windows: 'Écrivez `rentree.ps1` : il fait la même chose, mais avec la liste qu\'on lui donne en argument.' },
        hint: 'Votre boucle, entre apostrophes, envoyée dans un fichier. Le nom de la liste y devient le premier argument.',
        check: readsArgument,
        warn: (ctx) => {
          if (listTrouble(ctx)) return listTrouble(ctx);
          return rentree(ctx).trim() ? `\`${scriptName('rentree', ctx)}\` n'est pas complet : il lui faut la boucle, la création des dossiers dans \`classe\`, et l'argument à la place du nom de la liste.` : undefined;
        },
      },
      {
        instruction: 'Deux élèves arrivent en cours d\'année : `nouveaux.txt`. Donnez cette liste à votre script.',
        hint: 'Lancez le script, avec le nom de la liste juste après.',
        check: (ctx) => runs('rentree', ctx.command) && inClass(ctx, NEWCOMERS) && !cutNames(ctx),
        warn: (ctx) => {
          if (listTrouble(ctx)) return listTrouble(ctx);
          if (inClass(ctx, NEWCOMERS)) return 'Les dossiers existent, mais pas grâce à votre script : lancez-le avec `nouveaux.txt`.';
          return runs('rentree', ctx.command) ? 'Le script a tourné, mais les nouveaux dossiers ne sont pas dans `classe`. Lui avez-vous donné la bonne liste ? Relisez-le, et réécrivez-le s\'il le faut.' : undefined;
        },
      },
    ],
    setup: readList,
    successMessage: 'La classe est prête, et le script aussi. L\'an prochain, l\'enseignante n\'aura qu\'à lui donner sa nouvelle liste. Remplacez les dossiers par des comptes ou des serveurs : c\'est le quotidien d\'un administrateur.',
  },
};

// ── mission-scripts ────────────────────────────────────────────────────────

const TABLES = Object.keys(ACCOUNTS);
const MISSING = ['achats mars.csv', 'stock.csv'];
const allCopied = (ctx: ExerciseCheckContext): boolean => MISSING.every((f) => fileOf(ctx.state, `${f}.bak`) === ACCOUNTS[f]);
const listed = (ctx: ExerciseCheckContext): string[] => {
  const rows = shownLines(ctx);
  return TABLES.filter((f) => rows.some((r) => r.trim() === f || r.endsWith(`\\${f}`) || r.endsWith(`/${f}`) || r.endsWith(` : ${f}`) || r.endsWith(`: ${f}`)));
};
function missionTrouble(ctx: ExerciseCheckContext): string | undefined {
  if (TABLES.some((f) => fileOf(ctx.state, f) !== ACCOUNTS[f])) return 'Un des tableaux a changé ou disparu. Cliquez sur « Réinitialiser » : ce sont les comptes d\'une vraie personne.';
  if (fileOf(ctx.state, 'ventes.csv.bak') !== OLD_COPY) return 'La copie de `ventes.csv` a été remplacée ou supprimée : la version d\'avant les ventes de mardi est perdue. Ne copiez que ce qui n\'a pas encore de copie. Cliquez sur « Réinitialiser ».';
  return elsewhere(ctx);
}
const controle = (ctx: ExerciseCheckContext): string => scriptCode('controle', ctx);
/** The script answered `code` about `file`. */
const answered = (ctx: ExerciseCheckContext, file: string, ok: boolean): boolean => {
  const shown = shownCode(ctx);
  if (!shown || !runs('controle', shown.about) || !shown.about.includes(file)) return false;
  return ok ? shown.code === '0' : /^[1-9]\d*$/.test(shown.code);
};
const checksCopy = (ctx: ExerciseCheckContext): boolean =>
  !badBrackets(controle(ctx), ctx) && /\$\{?1\b|\$args\[0\]|\bparam\s*\(/i.test(controle(ctx)) && /\.bak/.test(controle(ctx));
const readAgain = (ctx: ExerciseCheckContext, file: string): string | undefined => {
  const shown = shownCode(ctx);
  if (!shown) return undefined;
  if (ctx.env === 'windows' && /\$\?/.test(ctx.command)) return '`$?` répond seulement True ou False. Le nombre est dans `$LASTEXITCODE`.';
  if (!runs('controle', shown.about) || !shown.about.includes(file)) return `Ce code ne parle pas de \`${file}\` : lancez votre script avec ce fichier, puis demandez le code juste après.`;
  return shown.code ? `Pour \`${file}\`, le script a rendu ${shown.code}. Relisez sa condition, puis réécrivez-le.` : 'Le script n\'a pas rendu de code : chaque réponse doit se terminer par `exit` et un nombre.';
};

export const missionScripts: Lesson = {
  id: 'mission-scripts',
  title: 'Mission — Les tableaux de la comptable',
  description: 'Sans commande donnée : trouver ce qui n\'est pas sauvegardé, le sauvegarder, et écrire le contrôle qui restera',
  blocks: [
    {
      type: 'text',
      content:
        'La comptable d\'un petit commerce garde ses tableaux dans un dossier. À côté de certains, une copie qui finit par `.bak`. À côté d\'autres, rien. « Je crois que j\'en ai oublié. » Personne ne vous dira quoi taper : les cinq leçons précédentes suffisent.',
    },
    {
      type: 'text',
      content:
        '**La méthode, dans l\'ordre.**\n• **Constater** : quels tableaux n\'ont pas de copie ? On affiche, on ne touche à rien.\n• **Réparer** : créer ce qui manque, et seulement ce qui manque.\n• **Prévenir** : laisser un petit script qui répond à la question pour elle, demain et l\'an prochain.\n• **Prouver** : le tester avec un cas juste et un cas faux.',
    },
    {
      type: 'warning',
      content:
        'Une copie existante a de la valeur, surtout si elle est **plus ancienne** que l\'original : elle garde l\'état d\'avant une erreur. Un script de sauvegarde qui écrase tout chaque soir remplace aussi les bons fichiers par les mauvais. Ici, ne remplacez aucun `.bak`.',
    },
    {
      type: 'info',
      content:
        'Une boucle peut contenir une condition : l\'une dans l\'autre, chacune avec sa fin. Écrivez d\'abord la boucle seule, vérifiez-la, puis glissez la question à l\'intérieur. Les professionnels construisent leurs scripts ainsi, une couche à la fois.',
    },
    {
      type: 'tip',
      content:
        'Une copie dans le même dossier protège d\'une fausse manœuvre, pas d\'un disque en panne ni d\'un vol. La règle à retenir pour de vrais fichiers s\'appelle 3-2-1 : trois exemplaires, sur deux supports différents, dont un ailleurs.',
    },
  ],
  exercise: {
    mission: true,
    instruction: 'Trouvez les tableaux `.csv` sans copie, sauvegardez-les sans toucher au reste, puis écrivez un script qui contrôle un fichier.',
    hint: 'Une boucle avec une condition dedans, puis un script qui reçoit un argument et rend un code.',
    steps: [
      {
        instruction: 'Affichez le nom des tableaux `.csv` qui n\'ont pas de copie. Seulement ceux-là, un par ligne.',
        hint: 'Pour chaque tableau : si le même nom suivi de `.bak` n\'existe pas, affichez-le. L\'un des noms contient une espace.',
        check: (ctx) => (listed(ctx).join('|') === MISSING.join('|') && shownLines(ctx).length === MISSING.length)
          // Copied straight away, without a look first: there is nothing left to list.
          || (allCopied(ctx) && !missionTrouble(ctx)),
        warn: (ctx) => {
          if (missionTrouble(ctx)) return missionTrouble(ctx);
          const names = listed(ctx);
          if (names.join('|') === 'clients.csv|ventes.csv') return 'C\'est l\'inverse : ceux-là ont déjà leur copie.';
          return names.length === TABLES.length ? 'Tous les tableaux sont là : il manque la question, à l\'intérieur de la boucle.' : undefined;
        },
      },
      {
        instruction: 'Créez les copies qui manquent, sur le même modèle, sans remplacer celles qui existent.',
        hint: 'Même boucle, même question. Seule l\'action change.',
        check: (ctx) => allCopied(ctx) && !missionTrouble(ctx),
        warn: (ctx) => missionTrouble(ctx) ?? (MISSING.some((f) => fileOf(ctx.state, `${f}.bak`) !== undefined) ? 'Il en manque une, ou son contenu n\'est pas le bon. Pensez au nom qui contient une espace.' : undefined),
      },
      {
        instruction: 'Écrivez `controle.sh`. Il reçoit le nom d\'un tableau : si sa copie existe, il se termine avec le code 0, sinon avec le code 1.',
        instructionByEnv: { windows: 'Écrivez `controle.ps1`. Il reçoit le nom d\'un tableau : si sa copie existe, il se termine avec le code 0, sinon avec le code 1.' },
        hint: 'Une question et deux sorties. Le nom de la copie, c\'est l\'argument suivi de `.bak`. Tout le script entre apostrophes.',
        check: checksCopy,
        warn: (ctx) => missionTrouble(ctx) ?? (badBrackets(controle(ctx), ctx) ? SPACES : controle(ctx).trim() ? `\`${scriptName('controle', ctx)}\` doit lire son argument et chercher le même nom suivi de \`.bak\`. Relisez le fichier : un morceau a pu disparaître entre des guillemets.` : undefined),
      },
      {
        instruction: 'Testez le cas juste : lancez-le sur `stock.csv`, puis affichez son code de retour. Il doit valoir 0.',
        hint: 'Deux commandes de suite, ou une seule ligne avec un point-virgule.',
        check: (ctx) => answered(ctx, 'stock.csv', true),
        warn: (ctx) => missionTrouble(ctx) ?? readAgain(ctx, 'stock.csv'),
      },
      {
        instruction: 'Testez le cas faux : `paie.csv`, un nom qui n\'est pas dans le dossier, donc sans copie. Le code ne doit plus être 0.',
        hint: 'La même chose, avec l\'autre nom. Un contrôle qui dit toujours oui ne contrôle rien.',
        check: (ctx) => answered(ctx, 'paie.csv', false),
        warn: (ctx) => (namesIn(ctx.state).includes('paie.csv.bak') ? 'Une copie de `paie.csv` existe maintenant : supprimez-la pour tester ce cas.' : missionTrouble(ctx) ?? readAgain(ctx, 'paie.csv')),
      },
    ],
    setup: accounts,
    successMessage: 'Mission accomplie ! Deux oublis réparés, une vieille copie précieuse laissée en paix, et un contrôle qui parle aux autres programmes. Un contrôle comme le vôtre, lancé chaque soir sur chaque tableau, évite de découvrir l\'oubli le jour où un fichier est effacé ou abîmé.',
  },
};
