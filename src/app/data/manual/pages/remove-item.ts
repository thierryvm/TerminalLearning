import { CMDLET_FACTS } from '../cmdletFacts';
import { CONFIRM, CREDENTIAL, EXCLUDE, FILTER, INCLUDE, LITERAL, STREAM, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Remove-Item',
  title: ['Efface des fichiers et des dossiers.', 'Deletes files and folders.'],
  brief: [
    '`Remove-Item` efface pour de bon : rien ne passe par la Corbeille. Un dossier qui n\'est pas vide demande `-Recurse` ; sans lui, PowerShell pose la question. Avec `-WhatIf`, la commande dit ce qu\'elle effacerait, sans rien toucher : un bon réflexe avant d\'utiliser `*`.',
    '`Remove-Item` deletes for good: nothing goes through the Recycle Bin. A folder that is not empty needs `-Recurse`; without it, PowerShell asks. With `-WhatIf`, the command says what it would delete, without touching anything: a good reflex before using `*`.',
  ],
  examples: [
    ['Remove-Item vieux.txt', 'Efface le fichier.', 'Deletes the file.'],
    ['Remove-Item *.log -WhatIf', 'Montre ce qui serait effacé.', 'Shows what would be deleted.'],
    ['Remove-Item Anciennes-photos -Recurse', 'Efface le dossier et tout ce qu\'il contient.', 'Deletes the folder and all it contains.'],
  ],
  facts: CMDLET_FACTS['Remove-Item'],
  parameters: {
    Path: ['Ce qu\'il faut effacer. Jokers permis.', 'What to delete. Wildcards allowed.'],
    LiteralPath: LITERAL,
    Filter: FILTER,
    Include: INCLUDE,
    Exclude: EXCLUDE,
    Recurse: ['Efface aussi tout le contenu des dossiers.', 'Also deletes all the content of folders.'],
    Force: ['Efface aussi les fichiers cachés ou en lecture seule.', 'Also deletes hidden or read-only files.'],
    Credential: CREDENTIAL,
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
    Stream: STREAM,
  },
  see: ['Move-Item', 'Get-ChildItem', 'Clear-Content'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/remove-item',
  plays: 'Path LiteralPath Recurse Force WhatIf',
} satisfies CmdletManual;
