import { CMDLET_FACTS } from '../cmdletFacts';
import { PIPED } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Measure-Object',
  title: ['Compte, additionne et mesure.', 'Counts, adds up and measures.'],
  brief: [
    'Seul, il compte les éléments reçus : `Count`. Avec `-Sum`, `-Average`, `-Maximum` ou `-Minimum` et le nom d\'une colonne, il calcule. Avec `-Line`, `-Word` ou `-Character`, il mesure un texte. Pour ne garder que le résultat, mettez la commande entre parenthèses, puis un point et le nom : `(...).Count`.',
    'On its own, it counts the items received: `Count`. With `-Sum`, `-Average`, `-Maximum` or `-Minimum` and the name of a column, it calculates. With `-Line`, `-Word` or `-Character`, it measures a text. To keep the result alone, put the command in brackets, then a dot and the name: `(...).Count`.',
  ],
  examples: [
    ['Get-ChildItem *.txt | Measure-Object', 'Combien de fichiers .txt dans le dossier.', 'How many .txt files in the folder.'],
    ['Get-ChildItem *.jpg | Measure-Object Length -Sum -Maximum', 'Le poids total des photos, et celui de la plus grosse.', 'The total size of the photos, and that of the biggest one.'],
    ['Get-Content lettre.txt | Measure-Object -Line -Word -Character', 'Le nombre de lignes, de mots et de caractères.', 'The number of lines, words and characters.'],
  ],
  facts: CMDLET_FACTS['Measure-Object'],
  parameters: {
    Property: ['La colonne à mesurer, comme `Length`.', 'The column to measure, such as `Length`.'],
    Sum: ['La somme.', 'The sum.'],
    Average: ['La moyenne.', 'The average.'],
    Maximum: ['La plus grande valeur ; pour du texte, la dernière dans l\'ordre alphabétique.', 'The biggest value; for text, the last one in alphabetical order.'],
    Minimum: ['La plus petite valeur ; pour du texte, la première dans l\'ordre alphabétique.', 'The smallest value; for text, the first one in alphabetical order.'],
    StandardDeviation: ['L\'écart type : à quel point les valeurs s\'éloignent de la moyenne.', 'The standard deviation: how far the values are from the average.'],
    AllStats: ['Tous ces calculs à la fois.', 'All these calculations at once.'],
    Line: ['Compte les lignes. Les lignes vides ne comptent pas.', 'Counts the lines. Empty lines do not count.'],
    Word: ['Compte les mots.', 'Counts the words.'],
    Character: ['Compte les caractères.', 'Counts the characters.'],
    IgnoreWhiteSpace: ['Avec `-Character` : sans compter les espaces.', 'With `-Character`: without counting spaces.'],
    InputObject: PIPED,
  },
  see: ['Group-Object', 'Select-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/measure-object',
  plays: 'Property Sum Average Maximum Minimum StandardDeviation AllStats Line Word Character IgnoreWhiteSpace',
} satisfies CmdletManual;
