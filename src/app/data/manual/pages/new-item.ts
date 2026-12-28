import { CMDLET_FACTS } from '../cmdletFacts';
import { CONFIRM, CREDENTIAL, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'New-Item',
  title: ['Crée un fichier ou un dossier.', 'Creates a file or a folder.'],
  brief: [
    'Sans autre indication, `New-Item` crée un fichier vide. `-ItemType Directory` crée un dossier ; `mkdir` est un raccourci qui fait la même chose. Si le nom existe déjà, la commande refuse.',
    'With nothing else, `New-Item` creates an empty file. `-ItemType Directory` creates a folder; `mkdir` is a shortcut that does the same. If the name already exists, the command refuses.',
  ],
  examples: [
    ['New-Item courses.txt', 'Crée le fichier courses.txt.', 'Creates the file courses.txt.'],
    ['New-Item courses.txt -Value "pain"', 'Le crée avec un texte dedans.', 'Creates it with a text inside.'],
    ['New-Item Vacances\\2026 -ItemType Directory', 'Crée les deux dossiers, l\'un dans l\'autre.', 'Creates both folders, one inside the other.'],
  ],
  facts: CMDLET_FACTS['New-Item'],
  parameters: {
    Path: ['Où créer l\'élément, nom compris. Plusieurs, séparés par une virgule.', 'Where to create the item, name included. Several, separated by a comma.'],
    Name: ['Le nom, si `-Path` ne donne que le dossier.', 'The name, if `-Path` only gives the folder.'],
    ItemType: ['`File` (fichier), `Directory` (dossier), `SymbolicLink`, `HardLink`, `Junction` (liens).', '`File`, `Directory`, `SymbolicLink`, `HardLink`, `Junction` (links).'],
    Value: ['Le contenu du fichier, ou ce que vise le lien.', 'The content of the file, or what the link points to.'],
    Force: ['Crée les dossiers qui manquent et accepte un dossier qui existe déjà. Attention : vide un fichier qui existe déjà.', 'Creates missing folders and accepts a folder that already exists. Careful: empties a file that already exists.'],
    Credential: CREDENTIAL,
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
  },
  see: ['Set-Content', 'Copy-Item', 'Remove-Item'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/new-item',
  plays: 'Path Name ItemType Value Force WhatIf',
} satisfies CmdletManual;
