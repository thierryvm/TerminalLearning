import { CMDLET_FACTS } from '../cmdletFacts';
import { BYTES, CREDENTIAL, ENCODING, EXCLUDE, FILTER, INCLUDE, LITERAL, STREAM } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Get-Content',
  title: ['Affiche le contenu d\'un fichier.', 'Prints the content of a file.'],
  brief: [
    '`Get-Content` lit un fichier de texte, ligne par ligne. `-TotalCount` ne lit que le début, `-Tail` que la fin. Le résultat peut passer par un pipe `|` pour être trié, compté ou filtré.',
    '`Get-Content` reads a text file, line by line. `-TotalCount` only reads the start, `-Tail` only the end. The result can go through a pipe `|` to be sorted, counted or filtered.',
  ],
  examples: [
    ['Get-Content recette.txt', 'Affiche le fichier.', 'Prints the file.'],
    ['Get-Content recette.txt -TotalCount 4', 'Seulement les quatre premières lignes.', 'Only the first four lines.'],
    ['(Get-Content recette.txt)[0]', 'La première ligne : on compte à partir de 0.', 'The first line: counting starts at 0.'],
  ],
  facts: CMDLET_FACTS['Get-Content'],
  parameters: {
    Path: ['Le ou les fichiers à lire. Jokers permis.', 'The file or files to read. Wildcards allowed.'],
    LiteralPath: LITERAL,
    TotalCount: ['Lit seulement ce nombre de lignes, depuis le début.', 'Only reads this number of lines, from the start.'],
    Tail: ['Lit seulement ce nombre de lignes, à la fin.', 'Only reads this number of lines, at the end.'],
    ReadCount: ['Envoie les lignes par paquets de cette taille ; 0 : toutes d\'un coup.', 'Sends lines in groups of this size; 0: all at once.'],
    Filter: FILTER,
    Include: INCLUDE,
    Exclude: EXCLUDE,
    Force: ['Avec un joker comme `*`, lit aussi les fichiers cachés. Un fichier nommé en entier se lit sans elle.', 'With a wildcard such as `*`, also reads hidden files. A file named in full is read without it.'],
    Credential: CREDENTIAL,
    Delimiter: ['Coupe le texte à ce signe au lieu de la fin de ligne.', 'Cuts the text at this sign instead of the end of the line.'],
    Wait: ['Reste ouvert et montre chaque ligne ajoutée ; Ctrl+C arrête.', 'Stays open and shows each line added; Ctrl+C stops it.'],
    Raw: ['Rend tout le fichier en un seul texte, pas ligne par ligne.', 'Returns the whole file as a single text, not line by line.'],
    Encoding: ENCODING,
    AsByteStream: BYTES,
    Stream: STREAM,
  },
  see: ['Set-Content', 'Add-Content', 'Select-String'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-content',
  plays: 'Path LiteralPath TotalCount Tail Raw',
} satisfies CmdletManual;
