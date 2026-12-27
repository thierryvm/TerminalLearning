import { CMDLET_FACTS } from '../cmdletFacts';
import { CONFIRM, CREDENTIAL, EXCLUDE, FILTER, INCLUDE, LITERAL, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Move-Item',
  title: ['Déplace ou renomme des fichiers et des dossiers.', 'Moves or renames files and folders.'],
  brief: [
    'D\'abord ce que l\'on déplace, ensuite où. Avec un nouveau nom dans le même dossier, l\'élément est simplement renommé (`Rename-Item` le fait aussi). Un dossier se déplace avec tout son contenu. Si un fichier du même nom existe à l\'arrivée, la commande refuse, sauf avec `-Force`.',
    'First what you move, then where. With a new name in the same folder, the item is simply renamed (`Rename-Item` does it too). A folder moves with all its content. If a file of the same name exists at the destination, the command refuses, except with `-Force`.',
  ],
  examples: [
    ['Move-Item brouilon.txt brouillon.txt', 'Corrige le nom du fichier.', 'Corrects the name of the file.'],
    ['Move-Item brouillon.txt Archives\\', 'Le range dans le dossier Archives.', 'Puts it into the folder Archives.'],
    ['Move-Item *.txt Archives\\ -WhatIf', 'Dit ce qui serait déplacé, sans rien bouger.', 'Says what would be moved, without moving anything.'],
  ],
  facts: CMDLET_FACTS['Move-Item'],
  parameters: {
    Path: ['Ce qu\'il faut déplacer. Jokers permis.', 'What to move. Wildcards allowed.'],
    LiteralPath: LITERAL,
    Destination: ['Où le mettre ; un nouveau nom le renomme.', 'Where to put it; a new name renames it.'],
    Force: ['Remplace un fichier du même nom, même en lecture seule.', 'Replaces a file of the same name, even a read-only one.'],
    Filter: FILTER,
    Include: INCLUDE,
    Exclude: EXCLUDE,
    PassThru: ['Renvoie les éléments déplacés ; sinon, rien n\'est affiché.', 'Returns the items moved; otherwise nothing is printed.'],
    Credential: CREDENTIAL,
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
  },
  see: ['Rename-Item', 'Copy-Item', 'Remove-Item'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/move-item',
  plays: 'Path LiteralPath Destination Force WhatIf',
} satisfies CmdletManual;
