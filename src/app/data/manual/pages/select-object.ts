import { CMDLET_FACTS } from '../cmdletFacts';
import { PIPED } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Select-Object',
  title: ['Garde certaines lignes ou certaines colonnes.', 'Keeps some lines or some columns.'],
  brief: [
    'Deux usages. Choisir des lignes : `-First`, `-Last`, `-Skip`. Choisir des colonnes : leurs noms, séparés par une virgule. Pour garder les lignes qui remplissent une condition, c\'est `Where-Object`. Une colonne calculée s\'écrit `@{ Name = \'Ko\'; Expression = { $_.Length / 1KB } }`.',
    'Two uses. Choosing lines: `-First`, `-Last`, `-Skip`. Choosing columns: their names, separated by a comma. To keep the lines that meet a condition, use `Where-Object`. A calculated column is written `@{ Name = \'KB\'; Expression = { $_.Length / 1KB } }`.',
  ],
  examples: [
    ['Get-ChildItem | Select-Object Name, Length', 'Deux colonnes seulement : le nom et la taille.', 'Two columns only: the name and the size.'],
    ['Get-Content liste.txt | Select-Object -First 3', 'Les trois premières lignes.', 'The first three lines.'],
    ['Get-ChildItem | Select-Object -ExpandProperty Name', 'Les noms seuls, comme du texte, sans tableau.', 'The names alone, as text, without a table.'],
  ],
  facts: CMDLET_FACTS['Select-Object'],
  parameters: {
    Property: ['Les colonnes à garder, dans l\'ordre voulu. `*` : toutes.', 'The columns to keep, in the order you want. `*`: all of them.'],
    First: ['Garde ce nombre de lignes au début.', 'Keeps this number of lines from the start.'],
    Last: ['Garde ce nombre de lignes à la fin.', 'Keeps this number of lines from the end.'],
    Skip: ['Saute ce nombre de lignes avant de commencer ; avec `-Last`, à partir de la fin.', 'Skips this number of lines before starting; with `-Last`, from the end.'],
    SkipLast: ['Laisse de côté ce nombre de lignes à la fin.', 'Leaves out this number of lines at the end.'],
    Index: ['Garde les lignes à ces places. On compte à partir de 0.', 'Keeps the lines at these places. Counting starts at 0.'],
    SkipIndex: ['Garde tout, sauf les lignes à ces places.', 'Keeps everything, except the lines at these places.'],
    Unique: ['Enlève les doublons, où qu\'ils soient. Majuscules et minuscules sont distinguées.', 'Removes duplicates, wherever they are. Capitals and small letters are told apart.'],
    CaseInsensitive: ['Avec `-Unique` : majuscules et minuscules se valent.', 'With `-Unique`: capitals and small letters are the same.'],
    ExpandProperty: ['Donne la valeur de cette colonne, pas un tableau d\'une colonne.', 'Gives the value of this column, not a table of one column.'],
    ExcludeProperty: ['Enlève ces colonnes.', 'Removes these columns.'],
    Wait: ['Laisse la commande d\'avant aller jusqu\'au bout, même quand `-First` a déjà ses lignes.', 'Lets the command before run to its end, even when `-First` already has its lines.'],
    InputObject: PIPED,
  },
  see: ['Where-Object', 'Sort-Object', 'Get-Content'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/select-object',
  plays: 'Property First Last Skip SkipLast Index SkipIndex Unique CaseInsensitive ExpandProperty ExcludeProperty Wait',
} satisfies CmdletManual;
