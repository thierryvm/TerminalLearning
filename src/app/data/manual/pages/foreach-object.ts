import { CMDLET_FACTS } from '../cmdletFacts';
import { CONFIRM, PIPED, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'ForEach-Object',
  title: ['Fait la même chose pour chaque élément reçu.', 'Does the same thing for each item received.'],
  brief: [
    'Le bloc `{ }` est joué une fois par élément, et `$_` y est l\'élément en cours. Avec un simple nom de colonne à la place du bloc, il donne cette valeur pour chacun. Raccourci : `%`.',
    'The `{ }` block runs once per item, and `$_` is the current item in it. With just the name of a column instead of the block, it gives that value for each one. Shortcut: `%`.',
  ],
  examples: [
    ['Get-Content prenoms.txt | ForEach-Object { "Bonjour $_" }', 'Un mot devant chaque ligne.', 'A word before each line.'],
    ['Get-ChildItem | ForEach-Object Name', 'Le nom de chaque élément.', 'The name of each item.'],
    ['Get-Content recette.txt | ForEach-Object -Begin { $n = 0 } -Process { $n += 1; "$n. $_" }', 'Numérote les lignes : `-Begin` prépare le compteur, `-Process` sert pour chaque ligne.', 'Numbers the lines: `-Begin` prepares the counter, `-Process` is for each line.'],
  ],
  facts: CMDLET_FACTS['ForEach-Object'],
  parameters: {
    Process: ['Ce qu\'il faut faire pour chaque élément.', 'What to do for each item.'],
    Begin: ['Ce qu\'il faut faire une fois, avant le premier élément.', 'What to do once, before the first item.'],
    End: ['Ce qu\'il faut faire une fois, après le dernier élément.', 'What to do once, after the last item.'],
    RemainingScripts: ['Les blocs écrits à la suite, sans nom de paramètre. Se remplit tout seul.', 'The blocks written one after the other, without a parameter name. Fills in by itself.'],
    MemberName: ['La colonne à lire, ou l\'action à lancer, comme `ToUpper`.', 'The column to read, or the action to start, such as `ToUpper`.'],
    ArgumentList: ['Ce que l\'on donne à l\'action de `-MemberName`.', 'What is given to the action of `-MemberName`.'],
    Parallel: ['Traite plusieurs éléments en même temps, chacun dans son coin. Depuis PowerShell 7.', 'Handles several items at the same time, each on its own. Since PowerShell 7.'],
    ThrottleLimit: ['Avec `-Parallel` : combien à la fois ; 5 par défaut.', 'With `-Parallel`: how many at once; 5 by default.'],
    TimeoutSeconds: ['Avec `-Parallel` : arrête tout après ce nombre de secondes.', 'With `-Parallel`: stops everything after this number of seconds.'],
    AsJob: ['Avec `-Parallel` : travaille en arrière-plan.', 'With `-Parallel`: works in the background.'],
    UseNewRunspace: ['Avec `-Parallel` : repart d\'un espace neuf pour chaque élément.', 'With `-Parallel`: starts from a new space for each item.'],
    InputObject: PIPED,
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
  },
  see: ['Where-Object', 'Select-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.core/foreach-object',
  plays: 'Process Begin End MemberName ArgumentList',
} satisfies CmdletManual;
