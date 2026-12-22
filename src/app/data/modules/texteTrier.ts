/**
 * Lessons sort and uniq (module « Lecture de fichiers »). English in
 * i18n/lessons/lecture-texte.ts (same blocks, same order). Every output was
 * captured from GNU coreutils 9.4 and PowerShell 7.7.1 on 21 December 2026.
 */
import type { Lesson } from '../curriculum';
import { listsToCount, listsToSort, TEXT_FILES } from '../textSetup';
import { countedRows, fileLost, screenLines, showsAnyOrder, showsLines, SORTED_AS_TEXT, sortedAsText } from './textChecks';

const ONCE = ['Arlon', 'Bruges', 'Mons', 'Namur'];
const RANKED = ['4 Mons', '3 Namur', '2 Arlon', '1 Bruges'];
const same = (a: string[], b: string[]): boolean => a.join('\n') === b.join('\n');

export const trier: Lesson = {
  id: 'sort',
  title: 'sort — Trier des lignes',
  description: 'Remettez une liste dans l\'ordre alphabétique ou numérique',
  blocks: [
    {
      type: 'text',
      content:
        '`sort` lit un fichier et affiche ses lignes dans l\'ordre alphabétique. Le fichier, lui, ne change pas : seul l\'affichage est trié.',
      contentByEnv: {
        windows:
          '`Sort-Object` range dans l\'ordre alphabétique les lignes qu\'il reçoit. On lit donc d\'abord le fichier avec `Get-Content`, puis on lui passe le texte avec `|`, le « pipe ». Le fichier, lui, ne change pas : seul l\'affichage est trié.',
      },
    },
    {
      type: 'code',
      content: '$ sort documents/prenoms.txt\nAdam\nAdam\nLina\nNora\nVictor\n$ sort -r documents/prenoms.txt\nVictor\nNora\nLina\nAdam\nAdam',
      contentByEnv: {
        windows: 'PS> Get-Content documents/prenoms.txt | Sort-Object\nAdam\nAdam\nLina\nNora\nVictor\nPS> Get-Content documents/prenoms.txt | Sort-Object -Descending\nVictor\nNora\nLina\nAdam\nAdam',
      },
      label: 'De A à Z, puis à l\'envers (-r, reverse)',
      labelByEnv: { windows: 'De A à Z, puis à l\'envers (-Descending)' },
    },
    {
      type: 'code',
      content: '$ sort -u documents/prenoms.txt\nAdam\nLina\nNora\nVictor',
      contentByEnv: { windows: 'PS> Get-Content documents/prenoms.txt | Sort-Object -Unique\nAdam\nLina\nNora\nVictor' },
      label: 'Chaque ligne une seule fois (-u, unique)',
      labelByEnv: { windows: 'Chaque ligne une seule fois (-Unique)' },
    },
    {
      type: 'code',
      content: '$ sort documents/scores.txt\n120\n300\n45\n9\n$ sort -n documents/scores.txt\n9\n45\n120\n300\n$ sort -rn documents/scores.txt\n300\n120\n45\n9',
      contentByEnv: {
        windows: 'PS> Get-Content documents/scores.txt | Sort-Object\n120\n300\n45\n9\nPS> Get-Content documents/scores.txt | Sort-Object { [int]$_ }\n9\n45\n120\n300',
      },
      label: 'Le piège des nombres, et sa solution (-n, numeric)',
      labelByEnv: { windows: 'Le piège des nombres, et sa solution ([int])' },
    },
    {
      type: 'warning',
      content:
        'Sans `-n`, `sort` compare les caractères un à un : `120` passe avant `9` parce que `1` vient avant `9`. Dès que vos lignes sont des nombres, ajoutez `-n`. Les options se combinent : `-rn` trie les nombres du plus grand au plus petit.',
      contentByEnv: {
        windows:
          'Pour PowerShell, une ligne de fichier est du texte : `120` passe avant `9` parce que `1` vient avant `9`. Le bloc `{ [int]$_ }` dit « prends chaque ligne (`$_`) comme un nombre entier (`[int]`) ». Il se combine avec les autres options, comme `-Descending` pour partir du plus grand.',
      },
    },
  ],
  exercise: {
    instruction: 'Deux listes à remettre en ordre : `documents/courses.txt`, puis `documents/depenses.txt`.',
    hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre fichier : à vous de l\'adapter.',
    setup: listsToSort,
    steps: [
      {
        instruction: 'La liste de courses `documents/courses.txt` contient des doublons. Affichez-la dans l\'ordre alphabétique, chaque article une seule fois.',
        hint: 'Une option d\'une lettre enlève les doublons pendant le tri (unique, en anglais).',
        hintByEnv: { windows: 'Lisez le fichier, passez-le au tri, et ajoutez l\'option qui enlève les doublons.' },
        check: showsLines('beurre', 'farine', 'lait', 'pain'),
        warn: (ctx) => fileLost(ctx, 'courses.txt'),
      },
      {
        instruction: 'Quelle est la plus grosse dépense de `documents/depenses.txt` ? Affichez tous les montants, du plus grand au plus petit.',
        hint: 'Deux options à combiner : une pour comparer des nombres, une pour inverser l\'ordre.',
        hintByEnv: { windows: 'Le bloc entre accolades compare des nombres, une option met le plus grand en premier.' },
        check: showsLines('230', '120', '60', '45', '15', '8'),
        warn: (ctx) => fileLost(ctx, 'depenses.txt') ?? (sortedAsText(ctx, TEXT_FILES['depenses.txt']) ? SORTED_AS_TEXT : undefined),
      },
    ],
    successMessage: 'La plus grosse dépense est de 230. Trier des nombres comme des nombres : c\'est l\'oubli le plus courant, et vous l\'avez évité.',
  },
};

export const compter: Lesson = {
  id: 'uniq',
  title: 'uniq — Compter les répétitions',
  description: 'Trouvez ce qui revient le plus souvent dans une liste',
  blocks: [
    {
      type: 'text',
      content:
        '`uniq` fusionne les lignes identiques, mais seulement si elles se suivent. On trie donc d\'abord, puis on envoie le résultat à `uniq` avec `|`, le « pipe » : ce que la commande de gauche affiche devient ce que la commande de droite lit.',
      contentByEnv: {
        windows:
          '`Get-Unique` fusionne les lignes identiques, mais seulement si elles se suivent : on trie donc d\'abord. Et pour compter les répétitions, `Group-Object` rassemble les lignes identiques, sans tri préalable. Les équivalents sous Linux et macOS s\'appellent `uniq` et `uniq -c`.',
      },
    },
    {
      type: 'code',
      content: '$ uniq documents/votes.txt\npizza\nsoupe\npizza\nsalade\nsoupe\npizza\n$ sort documents/votes.txt | uniq\npizza\nsalade\nsoupe',
      contentByEnv: {
        windows: 'PS> Get-Content documents/votes.txt | Get-Unique\npizza\nsoupe\npizza\nsalade\nsoupe\npizza\nPS> Get-Content documents/votes.txt | Sort-Object | Get-Unique\npizza\nsalade\nsoupe',
      },
      label: 'Sans tri, rien ne change. Avec tri, chaque plat apparaît une fois',
    },
    {
      type: 'code',
      content: '$ sort documents/votes.txt | uniq -c\n      3 pizza\n      1 salade\n      2 soupe',
      contentByEnv: {
        windows: 'PS> Get-Content documents/votes.txt | Group-Object -NoElement\n\nCount Name\n----- ----\n    3 pizza\n    1 salade\n    2 soupe',
      },
      label: 'Compter chaque plat (-c, count)',
      labelByEnv: { windows: 'Compter chaque plat (-NoElement : sans répéter le détail)' },
    },
    {
      type: 'code',
      content: '$ sort documents/votes.txt | uniq -c | sort -rn\n      3 pizza\n      2 soupe\n      1 salade',
      contentByEnv: {
        windows: 'PS> Get-Content documents/votes.txt | Group-Object -NoElement | Sort-Object Count -Descending\n\nCount Name\n----- ----\n    3 pizza\n    2 soupe\n    1 salade',
      },
      label: 'Le classement : le plus fréquent en premier',
    },
    {
      type: 'tip',
      content:
        'Retenez la chaîne trier, compter, classer : elle répond à « qu\'est-ce qui revient le plus ? ». Les pages les plus visitées d\'un site, les erreurs les plus fréquentes d\'un journal, les adresses qui insistent sur un serveur : c\'est toujours la même.',
      contentByEnv: {
        windows:
          'Retenez la chaîne regrouper, puis classer : elle répond à « qu\'est-ce qui revient le plus ? ». Les pages les plus visitées d\'un site, les erreurs les plus fréquentes d\'un journal, les adresses qui insistent sur un serveur : c\'est toujours la même.',
      },
    },
  ],
  exercise: {
    instruction: '`documents/visites.txt` note la ville de chaque visiteur, une par ligne. D\'où viennent-ils, et d\'où viennent-ils le plus ?',
    hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la chaîne avec un autre fichier.',
    setup: listsToCount,
    steps: [
      {
        instruction: 'Affichez la liste des villes, chacune une seule fois.',
        hint: 'Les lignes identiques doivent d\'abord se suivre. Quelle commande les rapproche ?',
        check: (ctx) => showsAnyOrder(...ONCE)(ctx),
        warn: (ctx) => fileLost(ctx, 'visites.txt') ?? (same(screenLines(ctx), [...TEXT_FILES['visites.txt']]) ? UNSORTED : countedRows(ctx).length ? COUNTS_TOO : undefined),
      },
      {
        instruction: 'Affichez maintenant le classement : combien de visites par ville, la plus fréquente en premier.',
        hint: 'Trois commandes à la chaîne : rapprocher, compter, puis trier les nombres à l\'envers.',
        hintByEnv: { windows: 'Une commande regroupe et compte. Une autre trie ensuite sur la colonne `Count`, à l\'envers.' },
        check: (ctx) => same(countedRows(ctx), RANKED),
        warn: (ctx) => fileLost(ctx, 'visites.txt') ?? (same(countedRows(ctx).sort(), [...RANKED].sort()) ? NOT_RANKED : countedRows(ctx).length > RANKED.length ? UNSORTED : undefined),
      },
    ],
    successMessage: 'Mons arrive en tête avec 4 visites. Avec cette même chaîne, on trouve en dix secondes la page la plus lue d\'un site ou l\'erreur la plus fréquente d\'un serveur.',
  },
};

const UNSORTED = 'Les villes se répètent encore : les lignes identiques ne sont fusionnées que si elles se suivent. Il manque une étape avant.';
const COUNTS_TOO = 'Vous avez déjà les comptes. Pour cette étape, affichez les villes seules, chacune une fois.';
const NOT_RANKED = 'Les comptes sont bons. Il reste à les classer, du plus grand au plus petit.';
