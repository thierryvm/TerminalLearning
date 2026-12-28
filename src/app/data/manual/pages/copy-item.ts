import { CMDLET_FACTS } from '../cmdletFacts';
import { CONFIRM, CREDENTIAL, EXCLUDE, FILTER, INCLUDE, LITERAL, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Copy-Item',
  title: ['Copie des fichiers et des dossiers.', 'Copies files and folders.'],
  brief: [
    'D\'abord ce que l\'on copie, ensuite où. Si la destination est un dossier, la copie garde son nom et se range dedans. Pour un dossier et tout ce qu\'il contient, il faut `-Recurse` : sans lui, seul un dossier vide est créé. Un fichier du même nom est remplacé sans prévenir.',
    'First what you copy, then where. If the destination is a folder, the copy keeps its name and goes inside. For a folder and all it contains, you need `-Recurse`: without it, only an empty folder is created. A file of the same name is replaced without a warning.',
  ],
  examples: [
    ['Copy-Item menu.txt menu-noel.txt', 'Fait une copie sous un autre nom.', 'Makes a copy under another name.'],
    ['Copy-Item menu.txt Recettes\\', 'Copie le fichier dans le dossier Recettes.', 'Copies the file into the folder Recettes.'],
    ['Copy-Item Recettes Recettes-copie -Recurse', 'Copie le dossier entier.', 'Copies the whole folder.'],
  ],
  facts: CMDLET_FACTS['Copy-Item'],
  parameters: {
    Path: ['Ce qu\'il faut copier. Jokers permis.', 'What to copy. Wildcards allowed.'],
    LiteralPath: LITERAL,
    Destination: ['Où mettre la copie ; un nouveau nom la renomme.', 'Where to put the copy; a new name renames it.'],
    Container: ['Garde les dossiers comme ils sont pendant la copie (par défaut) ; avec `-Container:$false` et un joker comme `photos\\*`, les fichiers arrivent tous dans le même dossier.', 'Keeps the folders as they are during the copy (the default); with `-Container:$false` and a wildcard such as `photos\\*`, the files all land in the same folder.'],
    Force: ['Remplace même un fichier en lecture seule.', 'Replaces even a read-only file.'],
    Filter: FILTER,
    Include: INCLUDE,
    Exclude: EXCLUDE,
    Recurse: ['Copie aussi tout le contenu des dossiers.', 'Also copies all the content of folders.'],
    PassThru: ['Renvoie les éléments copiés ; sinon, rien n\'est affiché.', 'Returns the items copied; otherwise nothing is printed.'],
    Credential: CREDENTIAL,
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
    FromSession: ['Copie depuis un autre ordinateur, par une session PowerShell ouverte.', 'Copies from another computer, through an open PowerShell session.'],
    ToSession: ['Copie vers un autre ordinateur, de la même façon.', 'Copies to another computer, in the same way.'],
  },
  see: ['Move-Item', 'Remove-Item', 'Get-ChildItem'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/copy-item',
  plays: 'Path LiteralPath Destination Force Recurse WhatIf',
} satisfies CmdletManual;
