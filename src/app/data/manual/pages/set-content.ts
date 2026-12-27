import { CMDLET_FACTS } from '../cmdletFacts';
import { BYTES, CONFIRM, CREDENTIAL, ENCODING, EXCLUDE, FILTER, INCLUDE, LITERAL, STREAM, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Set-Content',
  title: ['Écrit un texte dans un fichier, à la place de l\'ancien.', 'Writes a text into a file, in place of the old one.'],
  brief: [
    '`Set-Content` crée le fichier s\'il manque et remplace tout son contenu s\'il existe, sans prévenir. Pour ajouter une ligne sans rien perdre, prenez `Add-Content`.',
    '`Set-Content` creates the file if it is missing and replaces all its content if it exists, without a warning. To add a line without losing anything, use `Add-Content`.',
  ],
  examples: [
    ['Set-Content courses.txt "pain"', 'Le fichier ne contient plus que cette ligne.', 'The file now only contains this line.'],
    ['Set-Content courses.txt "pain", "lait"', 'Deux lignes, séparées par une virgule dans la commande.', 'Two lines, separated by a comma in the command.'],
    ['Get-ChildItem -Name | Set-Content noms.txt', 'Écrit dans un fichier ce qui arrive par le pipe.', 'Writes into a file what comes through the pipe.'],
  ],
  facts: CMDLET_FACTS['Set-Content'],
  parameters: {
    Path: ['Le fichier où écrire. Jokers permis.', 'The file to write to. Wildcards allowed.'],
    LiteralPath: LITERAL,
    Value: ['Le texte à écrire, une ligne par valeur.', 'The text to write, one line per value.'],
    PassThru: ['Renvoie aussi le texte écrit.', 'Also returns the text written.'],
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
  see: ['Add-Content', 'Get-Content', 'Out-File'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/set-content',
  plays: 'Path LiteralPath Value PassThru Force NoNewline WhatIf',
} satisfies CmdletManual;
