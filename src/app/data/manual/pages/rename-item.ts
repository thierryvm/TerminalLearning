import { CMDLET_FACTS } from '../cmdletFacts';
import { CONFIRM, CREDENTIAL, LITERAL, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Rename-Item',
  title: ['Renomme un fichier ou un dossier.', 'Renames a file or a folder.'],
  brief: [
    'D\'abord le nom actuel, ensuite le nouveau. L\'élément reste dans son dossier : pour le changer de place, c\'est `Move-Item`. Pour renommer plusieurs fichiers d\'un coup, on les envoie par le pipe et le nouveau nom se calcule dans un bloc `{ }`, où `$_` est le fichier en cours. Essayez d\'abord avec `-WhatIf` : rien ne sera touché.',
    'First the current name, then the new one. The item stays in its folder: to move it elsewhere, use `Move-Item`. To rename several files at once, send them through the pipe and work out the new name in a `{ }` block, where `$_` is the current file. Try it first with `-WhatIf`: nothing will be touched.',
  ],
  examples: [
    ['Rename-Item brouillon.txt lettre.txt', 'Un fichier change de nom.', 'A file changes its name.'],
    ['Rename-Item vacances voyage-2026', 'Pareil pour un dossier.', 'The same for a folder.'],
    ['Get-ChildItem *.txt | Rename-Item -NewName { "vieux-$($_.Name)" } -WhatIf', 'Montre les nouveaux noms de tous les fichiers .txt, sans rien changer.', 'Shows the new names of all the .txt files, without changing anything.'],
  ],
  facts: CMDLET_FACTS['Rename-Item'],
  parameters: {
    Path: ['Le fichier ou le dossier à renommer. Un seul, sans joker.', 'The file or folder to rename. Only one, without wildcard.'],
    LiteralPath: LITERAL,
    NewName: ['Le nouveau nom seul, sans chemin. Après un pipe, un bloc `{ }` peut le calculer.', 'The new name alone, without a path. After a pipe, a `{ }` block can work it out.'],
    Force: ['Renomme aussi les éléments cachés ou en lecture seule. N\'écrase jamais un fichier qui porte déjà ce nom.', 'Also renames hidden or read-only items. Never overwrites a file that already has this name.'],
    PassThru: ['Affiche l\'élément renommé.', 'Shows the renamed item.'],
    Credential: CREDENTIAL,
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
  },
  see: ['Move-Item', 'Get-ChildItem', 'ForEach-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/rename-item',
  plays: 'Path LiteralPath NewName Force PassThru WhatIf',
} satisfies CmdletManual;
