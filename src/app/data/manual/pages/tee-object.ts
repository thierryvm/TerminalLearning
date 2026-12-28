import { CMDLET_FACTS } from '../cmdletFacts';
import { ENCODING, LITERAL, PIPED } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Tee-Object',
  title: ['Écrit dans un fichier, et laisse passer.', 'Writes into a file, and lets it through.'],
  brief: [
    'Comme un T de plomberie : ce qui arrive par le pipe part dans le fichier et continue aussi vers l\'écran ou la commande suivante. Le fichier est remplacé, sauf avec `-Append`.',
    'Like a T in plumbing: what comes through the pipe goes into the file and also goes on to the screen or the next command. The file is replaced, except with `-Append`.',
  ],
  examples: [
    ['Get-Process | Tee-Object programmes.txt', 'Montre les programmes en cours, et garde la liste.', 'Shows the running programs, and keeps the list.'],
    ['Get-Date | Tee-Object suivi.txt -Append', 'Ajoute la date à la fin du fichier, et la montre.', 'Adds the date at the end of the file, and shows it.'],
    ['Get-Content notes.txt | Tee-Object -Variable lignes | Measure-Object', 'Compte les lignes, et les garde dans `$lignes`.', 'Counts the lines, and keeps them in `$lignes`.'],
  ],
  facts: CMDLET_FACTS['Tee-Object'],
  parameters: {
    FilePath: ['Le fichier où écrire.', 'The file to write to.'],
    LiteralPath: LITERAL,
    Append: ['Ajoute à la fin du fichier au lieu de le remplacer.', 'Adds at the end of the file instead of replacing it.'],
    Variable: ['Garde dans cette variable au lieu d\'un fichier. Son nom s\'écrit sans `$`.', 'Keeps it in this variable instead of a file. Its name is written without `$`.'],
    Encoding: ENCODING,
    InputObject: PIPED,
  },
  see: ['Set-Content', 'Add-Content'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/tee-object',
  plays: 'FilePath LiteralPath Append Variable',
} satisfies CmdletManual;
