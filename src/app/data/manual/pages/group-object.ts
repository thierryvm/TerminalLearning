import { CMDLET_FACTS } from '../cmdletFacts';
import { PIPED } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Group-Object',
  title: ['Range ensemble ce qui se ressemble, et compte.', 'Puts together what is alike, and counts.'],
  brief: [
    'Chaque ligne du résultat est un groupe : combien il y en a (`Count`), ce qu\'ils ont en commun (`Name`) et lesquels (`Group`). Sans colonne, ce sont les lignes identiques qui vont ensemble. Pas besoin de trier avant.',
    'Each line of the result is a group: how many there are (`Count`), what they share (`Name`) and which ones (`Group`). Without a column, identical lines go together. No need to sort first.',
  ],
  examples: [
    ['Get-ChildItem | Group-Object Extension', 'Combien de fichiers de chaque sorte.', 'How many files of each kind.'],
    ['Get-Content couleurs.txt | Group-Object', 'Combien de fois chaque ligne revient.', 'How many times each line comes back.'],
    ['Get-Content mots.txt | Group-Object Length -NoElement', 'Les mots rangés par nombre de lettres, sans la liste des mots.', 'The words by number of letters, without the list of words.'],
  ],
  facts: CMDLET_FACTS['Group-Object'],
  parameters: {
    Property: ['Ce que les éléments d\'un groupe ont en commun : une colonne, ou un bloc `{ }`.', 'What the items of a group share: a column, or a `{ }` block.'],
    NoElement: ['N\'affiche pas la colonne `Group` : seulement le nombre et le nom.', 'Leaves out the `Group` column: only the number and the name.'],
    AsHashTable: ['Donne une table où chaque nom mène à son groupe.', 'Gives a table where each name leads to its group.'],
    AsString: ['Avec `-AsHashTable` : les noms de la table sont du texte.', 'With `-AsHashTable`: the names of the table are text.'],
    CaseSensitive: ['Distingue majuscules et minuscules.', 'Tells capitals and small letters apart.'],
    Culture: ['Compare selon les règles de cette langue.', 'Compares by the rules of this language.'],
    InputObject: PIPED,
  },
  see: ['Sort-Object', 'Measure-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/group-object',
  plays: 'Property NoElement CaseSensitive',
} satisfies CmdletManual;
