import { CMDLET_FACTS } from '../cmdletFacts';
import { PIPED } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Sort-Object',
  title: ['Trie ce qui arrive par le pipe.', 'Sorts what comes through the pipe.'],
  brief: [
    'Sans rien d\'autre, les lignes sont mises dans l\'ordre alphabétique. Pour des fichiers ou un tableau, donnez la colonne sur laquelle trier. Des chiffres lus dans un fichier sont du texte, et `10` passe alors avant `9` : `{ [int]$_ }` les trie comme des nombres. Majuscules et minuscules se valent.',
    'On its own, it puts the lines in alphabetical order. For files or a table, give the column to sort by. Digits read from a file are text, so `10` comes before `9`: `{ [int]$_ }` sorts them as numbers. Capitals and small letters are the same.',
  ],
  examples: [
    ['Get-Content prenoms.txt | Sort-Object', 'Les lignes du fichier, de A à Z.', 'The lines of the file, from A to Z.'],
    ['Get-ChildItem | Sort-Object Length -Descending', 'Les fichiers, du plus gros au plus petit.', 'The files, from the biggest to the smallest.'],
    ['Get-ChildItem | Sort-Object Extension, Name', 'Par extension, puis par nom pour une même extension.', 'By extension, then by name for the same extension.'],
  ],
  facts: CMDLET_FACTS['Sort-Object'],
  parameters: {
    Property: ['La colonne sur laquelle trier, ou un bloc `{ }` qui la calcule. Plusieurs, séparées par une virgule : la suivante départage les ex aequo.', 'The column to sort by, or a `{ }` block that works it out. Several, separated by a comma: the next one settles ties.'],
    Descending: ['Du plus grand au plus petit, de Z à A.', 'From the biggest to the smallest, from Z to A.'],
    Unique: ['Ne garde qu\'un exemplaire de chaque valeur.', 'Keeps one of each value.'],
    Top: ['Ne garde que ce nombre de lignes au début du tri.', 'Only keeps this number of lines from the start of the sort.'],
    Bottom: ['Ne garde que ce nombre de lignes à la fin du tri.', 'Only keeps this number of lines from the end of the sort.'],
    Stable: ['Laisse les ex aequo dans l\'ordre où ils sont arrivés.', 'Leaves ties in the order they came in.'],
    CaseSensitive: ['Distingue majuscules et minuscules.', 'Tells capitals and small letters apart.'],
    Culture: ['Suit l\'ordre alphabétique de cette langue, comme `fr-BE`.', 'Follows the alphabetical order of this language, such as `fr-BE`.'],
    InputObject: PIPED,
  },
  see: ['Group-Object', 'Select-Object', 'Get-Unique'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/sort-object',
  plays: 'Property Descending Unique Top Bottom Stable CaseSensitive Culture',
} satisfies CmdletManual;
