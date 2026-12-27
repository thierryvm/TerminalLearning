import { CMDLET_FACTS } from '../cmdletFacts';
import { PIPED } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Get-Unique',
  title: ['Enlève les lignes répétées qui se suivent.', 'Removes repeated lines that follow each other.'],
  brief: [
    'Seules deux lignes identiques côte à côte sont réduites à une : triez d\'abord avec `Sort-Object`. Majuscules et minuscules sont distinguées. Deux autres chemins : `Sort-Object -Unique` trie et enlève les doublons, `Select-Object -Unique` les enlève sans trier.',
    'Only two identical lines side by side are reduced to one: sort first with `Sort-Object`. Capitals and small letters are told apart. Two other ways: `Sort-Object -Unique` sorts and removes duplicates, `Select-Object -Unique` removes them without sorting.',
  ],
  examples: [
    ['Get-Content mots.txt | Sort-Object | Get-Unique', 'Chaque mot une seule fois.', 'Each word only once.'],
    ['Get-Content mots.txt | Sort-Object | Get-Unique -CaseInsensitive', 'Pareil, et Pomme vaut pomme.', 'The same, and Pomme equals pomme.'],
    ['(Get-Content mots.txt | Sort-Object | Get-Unique).Count', 'Combien de mots différents.', 'How many different words.'],
  ],
  facts: CMDLET_FACTS['Get-Unique'],
  parameters: {
    AsString: ['Compare tout comme du texte.', 'Compares everything as text.'],
    OnType: ['Garde un seul élément de chaque sorte (texte, nombre, fichier).', 'Keeps only one item of each type (text, number, file).'],
    CaseInsensitive: ['Majuscules et minuscules se valent.', 'Capitals and small letters are the same.'],
    InputObject: PIPED,
  },
  see: ['Sort-Object', 'Select-Object', 'Group-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/get-unique',
  plays: 'AsString OnType CaseInsensitive',
} satisfies CmdletManual;
