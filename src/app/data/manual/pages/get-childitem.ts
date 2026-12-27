import { CMDLET_FACTS } from '../cmdletFacts';
import { EXCLUDE, FILTER, INCLUDE, LITERAL } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Get-ChildItem',
  title: ['Liste ce que contient un dossier.', 'Lists what a folder contains.'],
  brief: [
    'Sans rien, `Get-ChildItem` montre le dossier où vous êtes ; avec un chemin, il montre ce dossier-là. Il marche aussi ailleurs que sur un disque : `Env:` contient les variables, `Alias:` les noms courts. Les fichiers cachés n\'apparaissent qu\'avec `-Force`.',
    'On its own, `Get-ChildItem` shows the folder you are in; with a path, it shows that folder. It also works elsewhere than on a disk: `Env:` holds the variables, `Alias:` the short names. Hidden files only appear with `-Force`.',
  ],
  examples: [
    ['Get-ChildItem Photos', 'Le contenu du dossier Photos.', 'The content of the folder Photos.'],
    ['Get-ChildItem Photos -Filter *.jpg', 'Seulement les images .jpg.', 'Only the .jpg pictures.'],
    ['Get-ChildItem Photos -Recurse -File', 'Tous les fichiers, sous-dossiers compris.', 'Every file, subfolders included.'],
  ],
  facts: CMDLET_FACTS['Get-ChildItem'],
  parameters: {
    Path: ['Le ou les dossiers à montrer. Par défaut, celui où vous êtes. Jokers permis.', 'The folder or folders to show. By default, the one you are in. Wildcards allowed.'],
    LiteralPath: LITERAL,
    Filter: FILTER,
    Include: INCLUDE,
    Exclude: EXCLUDE,
    Recurse: ['Descend dans tous les sous-dossiers.', 'Goes down into every subfolder.'],
    Depth: ['Descend, mais pas plus bas que ce nombre de niveaux.', 'Goes down, but no lower than this number of levels.'],
    Force: ['Montre aussi les éléments cachés et ceux du système.', 'Also shows hidden items and those of the system.'],
    Name: ['Ne donne que les noms, sans tableau.', 'Only gives the names, without a table.'],
    Attributes: ['Garde les éléments qui ont ces attributs : `Hidden`, `ReadOnly`, `Directory`... `!` veut dire non, `+` et, `,` ou.', 'Keeps the items that have these attributes: `Hidden`, `ReadOnly`, `Directory`... `!` means not, `+` and, `,` or.'],
    FollowSymlink: ['Avec `-Recurse`, entre aussi dans les dossiers visés par un lien symbolique.', 'With `-Recurse`, also goes into the folders a symbolic link points to.'],
    Directory: ['Seulement les dossiers.', 'Only folders.'],
    File: ['Seulement les fichiers.', 'Only files.'],
    Hidden: ['Seulement les éléments cachés.', 'Only hidden items.'],
    ReadOnly: ['Seulement les éléments en lecture seule.', 'Only read-only items.'],
    System: ['Seulement les éléments du système.', 'Only items of the system.'],
  },
  see: ['Get-Item', 'Set-Location', 'Get-Location'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-childitem',
  plays: 'Path LiteralPath Filter Recurse Depth Force Name Directory File Hidden',
} satisfies CmdletManual;
