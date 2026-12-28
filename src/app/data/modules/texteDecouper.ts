/**
 * Lessons cut and diff (module « Lecture de fichiers »). English in
 * i18n/lessons/lecture-texte.ts (same blocks, same order). Every output was
 * captured from GNU coreutils 9.4, diffutils 3.10 and PowerShell 7.7.1.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { filesToCompare, tablesToCut, TEXT_FILES, type TextFile } from '../textSetup';
import { fileLost, screenLines, showsLines } from './textChecks';

/** Column `n` (from 0) of stock.csv, title included. */
const stock = (n: number): string[] => TEXT_FILES['stock.csv'].map((l) => l.split(';')[n]);

const SEPARATOR_UNQUOTED = 'Pour le shell, un `;` sans apostrophes termine la commande. Mettez le séparateur entre apostrophes.';
const WRONG_SEPARATOR = 'Les lignes sortent entières : le séparateur demandé n\'est pas dans ce fichier. Regardez ce qui sépare les colonnes de `stock.csv`.';
const SEVERAL_COLUMNS = 'Le séparateur est bon, mais il reste plusieurs colonnes. Cette étape n\'en demande qu\'une.';
const TITLE_LEFT = 'C\'est la bonne colonne. Il reste la ligne de titre, `quantite`, à laisser de côté.';

function cutWarning(ctx: ExerciseCheckContext): string | undefined {
  const lost = fileLost(ctx, 'stock.csv');
  if (lost) return lost;
  if (/\bcut\b.*(?:-d|--delimiter=)\s*;|split\(\s*;/i.test(ctx.command)) return SEPARATOR_UNQUOTED;
  if (!/\bcut\b|split/i.test(ctx.command)) return undefined;
  const whole: readonly string[] = TEXT_FILES['stock.csv'];
  if (screenLines(ctx).some((l) => whole.includes(l))) return WRONG_SEPARATOR;
  return screenLines(ctx).some((l) => l.includes(';')) ? SEVERAL_COLUMNS : undefined;
}

export const decouper: Lesson = {
  id: 'cut',
  title: 'cut — Garder une colonne',
  description: 'Extrayez la colonne utile d\'un tableau CSV',
  blocks: [
    {
      type: 'text',
      content:
        'Un fichier CSV est un tableau en texte : une ligne par fiche, et un séparateur entre les colonnes, souvent une virgule. `cut` ne garde que les colonnes voulues. Il lui faut deux informations : le séparateur (`-d`, delimiter) et le numéro de la colonne (`-f`, field). La première colonne porte le numéro 1 : `-f3` garde donc la troisième.',
      contentByEnv: {
        windows:
          'Un fichier CSV est un tableau en texte : une ligne par fiche, et un séparateur entre les colonnes, souvent une virgule. `ForEach-Object` répète un petit traitement pour chaque ligne reçue, et `$_` désigne la ligne en cours. `.Split(\',\')` la coupe à chaque virgule, puis `[0]` garde le premier morceau. Attention : ici, on compte à partir de 0. Sous Linux et macOS, l\'outil s\'appelle `cut`.',
      },
    },
    {
      type: 'code',
      content: '$ cat Documents/contacts.csv\nnom,ville,email\nNora,Namur,nora@example.org\nAdam,Mons,adam@example.org\nLina,Bruges,lina@example.org\n$ cut -d\',\' -f1 Documents/contacts.csv\nnom\nNora\nAdam\nLina',
      contentByEnv: {
        windows: 'PS> Get-Content Documents/contacts.csv\nnom,ville,email\nNora,Namur,nora@example.org\nAdam,Mons,adam@example.org\nLina,Bruges,lina@example.org\nPS> Get-Content Documents/contacts.csv | ForEach-Object { $_.Split(\',\')[0] }\nnom\nNora\nAdam\nLina',
      },
      label: 'La première colonne : les noms',
    },
    {
      type: 'code',
      content: '$ cut -d\',\' -f1,3 Documents/contacts.csv\nnom,email\nNora,nora@example.org\nAdam,adam@example.org\nLina,lina@example.org',
      contentByEnv: {
        windows: 'PS> Get-Content Documents/contacts.csv | ForEach-Object { $_.Split(\',\')[-1] }\nemail\nnora@example.org\nadam@example.org\nlina@example.org',
      },
      label: 'Deux colonnes à la fois',
      labelByEnv: { windows: 'La dernière colonne : [-1] compte depuis la fin' },
    },
    {
      type: 'code',
      content: '$ tail -n +2 Documents/contacts.csv | cut -d\',\' -f2\nNamur\nMons\nBruges',
      contentByEnv: {
        windows: 'PS> Get-Content Documents/contacts.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(\',\')[1] }\nNamur\nMons\nBruges',
      },
      label: 'Sans la ligne de titre : tail -n +2 commence à la ligne 2',
      labelByEnv: { windows: 'Sans la ligne de titre : -Skip 1 saute la première ligne' },
    },
    {
      type: 'warning',
      content:
        'En français, les tableurs exportent souvent avec des points-virgules. Le séparateur s\'écrit alors `-d\';\'`, avec les apostrophes : sans elles, le shell croit que la commande s\'arrête au `;`. Regardez toujours les premières lignes du fichier avant de couper.',
      contentByEnv: {
        windows:
          'En français, les tableurs exportent souvent avec des points-virgules : le séparateur à donner à `.Split()` change alors. Regardez toujours les premières lignes du fichier avant de couper.',
      },
    },
    {
      type: 'info',
      content:
        '`cut` coupe à chaque séparateur, même à l\'intérieur de guillemets. Un tableau dont une case contient elle-même une virgule, comme `"Dupont, Nora"`, demande un vrai lecteur de CSV : un tableur ou un petit programme Python.',
      contentByEnv: {
        windows:
          '`.Split()` coupe à chaque séparateur, même à l\'intérieur de guillemets. Pour un tableau dont une case contient elle-même une virgule, comme `"Dupont, Nora"`, PowerShell a un vrai lecteur de CSV : `Import-Csv`. Vous l\'apprendrez dans le module Données & calculs.',
      },
    },
  ],
  exercise: {
    instruction: 'Le magasin vous envoie `Documents/stock.csv`. Sortez-en la liste des articles, puis les quantités.',
    hint: 'Regardez d\'abord le fichier : quel signe sépare les colonnes, et dans quel ordre sont-elles ?',
    setup: tablesToCut,
    steps: [
      {
        instruction: 'Affichez seulement la colonne des articles. La ligne de titre peut rester.',
        hint: 'Même commande que pour les noms des contacts, mais le séparateur n\'est pas le même.',
        check: (ctx) => showsLines(...stock(0))(ctx) || showsLines(...stock(0).slice(1))(ctx),
        warn: cutWarning,
      },
      {
        instruction: 'Affichez maintenant les quantités seules, sans la ligne de titre.',
        hint: 'Commencez par laisser la première ligne de côté, puis coupez ce qui reste.',
        check: showsLines(...stock(2).slice(1)),
        warn: (ctx) => cutWarning(ctx) ?? (showsLines(...stock(2))(ctx) ? TITLE_LEFT : undefined),
      },
    ],
    successMessage: 'Vous savez sortir une colonne d\'un tableau sans ouvrir de tableur. Sur un fichier de 200 000 lignes, la commande est exactement la même.',
  },
};

const COMPARES = /(?:^|[;&|(])\s*(?:diff|compare|compare-object)\b/i;
const named = (command: string, ...files: TextFile[]): boolean => files.every((f) => command.toLowerCase().includes(f));
const NAMES_COMPARED = 'PowerShell a comparé les deux noms, pas les contenus. Chaque fichier doit d\'abord être lu, entre parenthèses.';
const OTHER_FILE = 'Vérifiez les fichiers comparés : cette étape porte sur `config-avant.txt` et `config-copie.txt`.';
const namesCompared = (ctx: ExerciseCheckContext): string | undefined =>
  ctx.env === 'windows' && COMPARES.test(ctx.command) && screenLines(ctx).some((l) => /\.txt\s+(?:=>|<=)$/.test(l)) ? NAMES_COMPARED : undefined;

/** `diff new old`, or `Compare-Object` the other way round: the old value shows as the new one. */
const backwards = (text: string): boolean => /^> port=8080$|^port=8080\s+=>$/m.test(text);

export const comparer: Lesson = {
  id: 'diff',
  title: 'diff — Comparer deux fichiers',
  description: 'Trouvez la ligne qui a changé entre deux versions',
  blocks: [
    {
      type: 'text',
      content:
        '« Hier ça marchait, aujourd\'hui non » : qu\'est-ce qui a changé ? `diff` compare deux fichiers ligne par ligne et n\'affiche que les différences. L\'ordre compte : d\'abord l\'ancien fichier, puis le nouveau.',
      contentByEnv: {
        windows:
          '« Hier ça marchait, aujourd\'hui non » : qu\'est-ce qui a changé ? `Compare-Object` compare deux listes de lignes et n\'affiche que les différences. L\'ordre compte : d\'abord l\'ancien fichier, puis le nouveau. Sous Linux et macOS, l\'outil s\'appelle `diff`.',
      },
    },
    {
      type: 'code',
      content: '$ diff Documents/lundi.txt Documents/mardi.txt\n2d1\n< Lina\n3a3\n> Victor',
      contentByEnv: {
        windows: 'PS> Compare-Object (Get-Content Documents/lundi.txt) (Get-Content Documents/mardi.txt)\n\nInputObject SideIndicator\n----------- -------------\nVictor      =>\nLina        <=',
      },
      label: 'Qui est parti, qui est arrivé ?',
    },
    {
      type: 'info',
      content:
        'La flèche dit d\'où vient la ligne : `<` pour le premier fichier (Lina n\'est plus là mardi), `>` pour le second (Victor est nouveau). Les codes donnent l\'endroit et le type de changement : `d` pour une ligne supprimée (delete), `a` pour une ligne ajoutée (add), `c` pour une ligne modifiée (change). Les numéros disent les lignes : avant la lettre, dans le premier fichier ; après, dans le second. Avec `c`, une ligne `---` sépare l\'ancienne version de la nouvelle.',
      contentByEnv: {
        windows:
          'La flèche montre le côté où se trouve la ligne : `<=` pour le premier fichier (Lina n\'est plus là mardi), `=>` pour le second (Victor est nouveau). Une ligne modifiée apparaît donc deux fois : l\'ancienne version avec `<=`, la nouvelle avec `=>`.',
      },
    },
    {
      type: 'warning',
      content:
        'Si `diff` n\'affiche rien, ce n\'est pas une panne : les deux fichiers sont identiques. Dans le terminal, le silence est souvent une bonne nouvelle.',
      contentByEnv: {
        windows:
          'Deux pièges. Si rien ne s\'affiche, ce n\'est pas une panne : les contenus sont identiques. Et sans `Get-Content` entre parenthèses, `Compare-Object` compare les deux noms de fichiers, pas ce qu\'ils contiennent.',
      },
    },
    {
      type: 'tip',
      content:
        'Avant de toucher à un fichier de réglages, faites-en une copie. En cas de souci, une comparaison montre exactement ce que vous avez changé. Git repose sur la même idée : `git diff` affiche ce qui a bougé depuis le dernier enregistrement.',
    },
  ],
  exercise: {
    instruction: 'Le site ne répond plus depuis ce matin, et quelqu\'un a touché aux réglages. Menez l\'enquête dans `Documents`.',
    hint: 'Comparez toujours l\'ancien fichier avec le nouveau, dans cet ordre.',
    setup: filesToCompare,
    steps: [
      {
        instruction: 'Quel réglage a changé entre `config-avant.txt` et `config-apres.txt` ? Affichez seulement la différence.',
        hint: 'Une commande, puis l\'ancien fichier, puis le nouveau.',
        hintByEnv: { windows: 'Chaque fichier se lit entre parenthèses : l\'ancien d\'abord, le nouveau ensuite.' },
        check: (ctx) => {
          const text = screenLines(ctx).join('\n');
          return /\b(?:diff|compare|compare-object|grep|select-string|sls)\b/i.test(ctx.command) && text.includes('port=8080') && text.includes('port=8008') && !text.includes('langue=') && !backwards(text);
        },
        warn: (ctx) => fileLost(ctx, 'config-avant.txt', 'config-apres.txt') ?? namesCompared(ctx)
          ?? (backwards(screenLines(ctx).join('\n')) ? 'La comparaison est à l\'envers : l\'ancien fichier d\'abord, le nouveau ensuite.' : undefined),
      },
      {
        instruction: 'Un collègue garde une copie de secours, `config-copie.txt`. Est-elle vraiment identique à `config-avant.txt` ? Vérifiez avant de la remettre en place.',
        hint: 'Même commande, autres fichiers. Que doit afficher le terminal si rien n\'a changé ?',
        check: (ctx) => COMPARES.test(ctx.command) && named(ctx.command, 'config-avant.txt', 'config-copie.txt')
          // A note (« not simulated ») is no proof that the files match.
          && ctx.lines.every((l) => l.type === 'output') && screenLines(ctx).every((l) => /are identical$/.test(l)) && fileLost(ctx, 'config-avant.txt', 'config-copie.txt') === undefined,
        warn: (ctx) => fileLost(ctx, 'config-avant.txt', 'config-copie.txt') ?? namesCompared(ctx)
          ?? (COMPARES.test(ctx.command) && !named(ctx.command, 'config-copie.txt') ? OTHER_FILE : undefined),
      },
    ],
    successMessage: 'Enquête bouclée : le port est passé de 8080 à 8008, et la copie est bonne puisque rien ne s\'affiche. Une faute de frappe, trouvée en une commande.',
  },
};
