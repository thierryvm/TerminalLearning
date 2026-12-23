/**
 * Trial lesson (docs/strategy/2026-12-23-parcours-et-formations.md): one real
 * Python program, run by a real Python in the browser (src/lib/python/).
 * English in i18n/lessons/donnees-3.ts.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { CLIENTS, PIECES_PY, programs } from '../donneesSetup';
import { fileOf, holds, linesOf, onScreen, trouble } from './donneesChecks';

const TOTAL = 675;
const code = (ctx: ExerciseCheckContext): string => fileOf(ctx.state, 'total.py') ?? '';
const says = (ctx: ExerciseCheckContext, what: string): boolean => ctx.lines.some((l) => l.text.startsWith(what));
/** The total comes from the table: the program still reads the column, and nobody wrote 675 in it. */
const computes = (ctx: ExerciseCheckContext): boolean => /commandes\.csv/.test(code(ctx)) && /montant/.test(code(ctx)) && !/675/.test(code(ctx) + ctx.command);
/** The running total: `print` ended up inside the loop. */
const tooEarly = (ctx: ExerciseCheckContext): boolean => onScreen(ctx).some((l) => holds(l, 330) || holds(l, 630));
const ranRight = (ctx: ExerciseCheckContext): boolean => computes(ctx) && !tooEarly(ctx) && onScreen(ctx).some((l) => holds(l, TOTAL));
const saved = (ctx: ExerciseCheckContext): boolean => computes(ctx) && linesOf(ctx.state, 'total.txt').some((l) => holds(l, TOTAL));

function lost(ctx: ExerciseCheckContext): string | undefined {
  const table = trouble(ctx, 'commandes.csv', CLIENTS);
  if (table) return table;
  if (!code(ctx).trim()) return '`total.py` est vide ou a disparu. Cliquez sur « Réinitialiser » pour le retrouver.';
  if (/675/.test(code(ctx))) return 'Le total est écrit à la main dans le programme : demain, avec un client de plus, il serait faux. Laissez Python le calculer.';
  if (says(ctx, 'IndentationError') || says(ctx, 'TabError')) return 'Les espaces du début de ligne ont bougé : ils disent à Python ce qui est dans la boucle. Le message donne le numéro de la ligne.';
  if (says(ctx, 'SyntaxError')) return 'Python ne sait plus lire le programme : souvent une parenthèse ou un guillemet en moins. Le message donne le numéro de la ligne.';
  return undefined;
}

export const python: Lesson = {
  id: 'python',
  title: 'Python — Lancer et réparer un programme',
  description: 'Un vrai programme, dans un vrai Python : lire ses messages d\'erreur, le corriger, enregistrer son résultat',
  blocks: [
    {
      type: 'text',
      content:
        'Les outils du terminal suffisent souvent. Puis arrive un tableau où un client s\'appelle « Petit; Anne », avec le séparateur dans son nom : `awk` coupe au mauvais endroit. C\'est le moment de passer à un langage de programmation. **Python** est le plus utilisé pour les données.\n\nVous n\'allez pas apprendre Python en une leçon. Vous allez lancer un programme, comprendre ce qu\'il dit quand il s\'arrête, et le réparer. C\'est ce qu\'on fait le plus souvent au travail.',
      contentByEnv: {
        windows:
          '`Import-Csv` lit très bien un tableau. Mais pour nettoyer, croiser et dessiner des données, la plupart des équipes prennent un langage de programmation. **Python** est le plus utilisé.\n\nVous n\'allez pas apprendre Python en une leçon. Vous allez lancer un programme, comprendre ce qu\'il dit quand il s\'arrête, et le réparer. C\'est ce qu\'on fait le plus souvent au travail.',
      },
    },
    {
      type: 'info',
      content:
        '**Ici, c\'est le vrai Python**, pas une imitation. Il se charge dans votre navigateur au premier programme lancé : environ 6 Mo, une seule fois. Vos fichiers ne partent nulle part.\n\nSur votre machine, `python3 --version` dit s\'il est installé. Il l\'est presque toujours sous Linux. Sous macOS, le système propose de l\'installer.',
      contentByEnv: {
        windows:
          '**Ici, c\'est le vrai Python**, pas une imitation. Il se charge dans votre navigateur au premier programme lancé : environ 6 Mo, une seule fois. Vos fichiers ne partent nulle part.\n\nSur votre machine, `python --version` dit s\'il est installé. Windows ne le fournit pas : il se télécharge sur python.org ou s\'installe avec `winget`.',
      },
    },
    { type: 'code', content: PIECES_PY.join('\n'), label: 'Le fichier pieces.py' },
    {
      type: 'text',
      content:
        '**Lisez-le à voix haute.** « Prends l\'outil `csv`. La somme part de 0. Ouvre le fichier. Pour chaque ligne du tableau, affiche le produit et ajoute la quantité à la somme. À la fin, affiche la somme. »\n• `delimiter=";"` donne le séparateur.\n• `ligne["quantite"]` est la case de la colonne `quantite`. La première ligne du fichier donne les noms.\n• `int(…)` transforme un texte en nombre entier : dans un CSV, tout est du texte.',
    },
    {
      type: 'code',
      content: '$ cat stock.csv\nproduit;quantite\n"vis; acier";40\nclous;12\n$ python3 pieces.py\nvis; acier\nclous\nSomme : 52',
      contentByEnv: { windows: 'PS> Get-Content stock.csv\nproduit;quantite\n"vis; acier";40\nclous;12\nPS> python pieces.py\nvis; acier\nclous\nSomme : 52' },
      label: 'Lancer le programme',
    },
    {
      type: 'text',
      content:
        '**Quand un programme s\'arrête, lisez le message par la fin.** La dernière ligne dit ce qui ne va pas, celles du dessus disent où : le fichier, puis `line` et le numéro de la ligne.\n• `KeyError: \'prix\'` : aucune colonne ne s\'appelle `prix`. Le nom est mal écrit, ou les colonnes ont été mal coupées.\n• `TypeError: unsupported operand type(s) for +: \'int\' and \'str\'` : le programme ajoute un nombre (`int`) et un texte (`str`).\n• `FileNotFoundError` : le fichier à lire n\'est pas dans ce dossier.',
    },
    {
      type: 'warning',
      content:
        '**Les espaces du début de ligne comptent.** Une ligne décalée de quatre espaces est *dans* la boucle, une ligne collée à gauche est après. Ailleurs, c\'est de la présentation. En Python, c\'est le sens du programme.',
    },
    {
      type: 'info',
      content:
        '**Pour corriger un fichier**, ouvrez-le dans un éditeur : `nano pieces.py`. Les flèches déplacent le curseur. `Ctrl+O` puis `Entrée` enregistre, `Ctrl+X` ferme. Pour changer un seul mot, `sed -i.bak` fait aussi l\'affaire, avec une copie de l\'ancien fichier.',
      contentByEnv: {
        windows:
          '**Pour corriger un fichier**, ouvrez-le dans un éditeur : `edit pieces.py`. Les flèches déplacent le curseur. `Ctrl+S` enregistre, `Ctrl+Q` ferme. Pour changer un seul mot, `-replace` suivi de `Set-Content` fait aussi l\'affaire.',
      },
    },
    {
      type: 'tip',
      content:
        'Un programme Python est une commande comme une autre : `|` et `>` marchent avec lui. Pour aller plus loin, installez Python sur votre machine et ajoutez `pandas`, le module des analystes. Il n\'est pas disponible ici.',
    },
  ],
  exercise: {
    browserOnly: true,
    instruction: 'Un collègue vous laisse `total.py`, qui doit additionner les montants de `commandes.csv`. Il ne marche pas. Réparez-le, sans toucher au tableau.',
    hint: 'Ouvrez les deux fichiers côte à côte : le tableau d\'abord, le programme ensuite. Comparez avec `pieces.py`, qui marche.',
    steps: [
      {
        instruction: 'Lancez `total.py`, et lisez la dernière ligne de sa réponse.',
        hint: 'Le programme de la théorie se lance de la même façon, avec un autre nom de fichier.',
        check: (ctx) => /total\.py/.test(ctx.command) && (says(ctx, 'KeyError') || says(ctx, 'TypeError') || ranRight(ctx)) || saved(ctx),
        warn: lost,
      },
      {
        instruction: 'Python ne trouve pas la colonne `montant`, qui existe pourtant. Corrigez `total.py`, puis relancez-le : le message doit changer.',
        hint: 'Regardez ce qui sépare les colonnes dans `commandes.csv`, puis ce que le programme attend.',
        check: (ctx) => (says(ctx, 'TypeError') && computes(ctx)) || ranRight(ctx) || saved(ctx),
        warn: (ctx) => lost(ctx)
          ?? (says(ctx, 'KeyError') ? 'Toujours la même erreur : le programme coupe encore les colonnes au mauvais endroit.'
            : /delimiter\s*=\s*["'];["']/.test(code(ctx)) ? 'Le séparateur est juste maintenant. Relancez le programme.' : undefined),
      },
      {
        instruction: 'Nouvelle erreur, donc vous avancez. Réparez l\'addition : le programme doit afficher le total des quatre lignes du tableau.',
        hint: 'Dans un CSV, tout est du texte. `pieces.py` transforme sa quantité avant de l\'ajouter.',
        check: (ctx) => ranRight(ctx) || saved(ctx),
        warn: (ctx) => {
          if (lost(ctx)) return lost(ctx);
          if (says(ctx, 'TypeError')) return 'Python refuse encore d\'ajouter un texte à un nombre. C\'est la case du tableau qu\'il faut transformer, pas la somme.';
          if (says(ctx, 'KeyError')) return 'La colonne est de nouveau introuvable : vérifiez son nom et le séparateur.';
          if (onScreen(ctx).some((l) => /80250|25080/.test(l))) return 'Python a collé les textes au lieu de les additionner : transformez chaque montant en nombre.';
          if (tooEarly(ctx)) return 'Un total est affiché trop tôt, avant la dernière ligne du tableau : regardez les espaces devant `print`.';
          return /int\(|float\(/.test(code(ctx)) && !/total\.py/.test(ctx.command) ? 'Le montant devient un nombre. Relancez le programme pour voir.' : undefined;
        },
      },
      {
        instruction: 'Enregistrez ce que le programme affiche dans `total.txt`.',
        hint: 'Un programme Python est une commande comme une autre : sa sortie se redirige.',
        check: saved,
        warn: (ctx) => {
          if (lost(ctx)) return lost(ctx);
          if (fileOf(ctx.state, 'total.txt') === undefined) return undefined;
          return linesOf(ctx.state, 'total.txt').length ? '`total.txt` ne contient pas encore le total affiché par le programme.' : '`total.txt` est vide : le programme s\'est arrêté sur une erreur, et `>` ne garde que la sortie normale.';
        },
      },
    ],
    setup: programs,
    successMessage: 'Deux erreurs lues, deux erreurs réparées, et un total enregistré. Demain, le tableau aura quatre cents lignes : la même commande donnera le bon total.',
  },
};
