import { CMDLET_FACTS } from '../cmdletFacts';
import { BYTES, CONFIRM, CREDENTIAL, ENCODING, EXCLUDE, FILTER, INCLUDE, LITERAL, STREAM, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Add-Content',
  title: ['Ajoute du texte à la fin d\'un fichier.', 'Adds text at the end of a file.'],
  brief: [
    'Le contenu du fichier reste, la suite s\'écrit en dessous. Si le fichier n\'existe pas, il est créé. Pour tout remplacer, c\'est `Set-Content`. L\'écriture `>>` fait presque la même chose.',
    'The content of the file stays, the rest is written below it. If the file does not exist, it is created. To replace everything, use `Set-Content`. Writing `>>` does almost the same.',
  ],
  examples: [
    ['Add-Content journal.txt \'Fin de la journée\'', 'Une ligne de plus dans le fichier.', 'One more line in the file.'],
    ['Add-Content courses.txt \'pain\', \'lait\'', 'Deux lignes, séparées par une virgule dans la commande.', 'Two lines, separated by a comma in the command.'],
    ['Get-Content janvier.txt | Add-Content annee.txt', 'Ajoute le contenu d\'un fichier à la fin d\'un autre.', 'Adds the content of a file at the end of another.'],
  ],
  facts: CMDLET_FACTS['Add-Content'],
  parameters: {
    Path: ['Le fichier où ajouter. Avec un joker, tous ceux qui correspondent.', 'The file to add to. With a wildcard, all those that match.'],
    LiteralPath: LITERAL,
    Value: ['Le texte à ajouter, une ligne par valeur.', 'The text to add, one line per value.'],
    PassThru: ['Affiche aussi le texte ajouté.', 'Also shows the text added.'],
    Filter: FILTER,
    Include: INCLUDE,
    Exclude: EXCLUDE,
    Force: ['Écrit même dans un fichier en lecture seule.', 'Writes even into a read-only file.'],
    Credential: CREDENTIAL,
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
    NoNewline: ['Met les valeurs bout à bout, sans fin de ligne. Dans ce terminal, un ajout fait plus tard commence quand même une nouvelle ligne.', 'Puts the values end to end, without line ends. In this terminal, text added later still starts a new line.'],
    Encoding: ENCODING,
    AsByteStream: BYTES,
    Stream: STREAM,
  },
  see: ['Set-Content', 'Get-Content', 'Tee-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/add-content',
  plays: 'Path LiteralPath Value PassThru Force NoNewline WhatIf',
} satisfies CmdletManual;
