import { CMDLET_FACTS } from '../cmdletFacts';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Get-Process',
  title: ['Montre les programmes en cours.', 'Shows the programs that are running.'],
  brief: [
    'Chaque ligne est un processus. `Id` est son numéro, celui que demande `Stop-Process` ; `CPU(s)` est le temps de calcul utilisé, en secondes, et la colonne s\'appelle `CPU` quand on la demande ; `WS` est la mémoire occupée. Le nom s\'écrit sans `.exe`.',
    'Each line is a process. `Id` is its number, the one `Stop-Process` asks for; `CPU(s)` is the computing time used, in seconds, and the column is called `CPU` when you ask for it; `WS` is the memory taken. The name is written without `.exe`.',
  ],
  examples: [
    ['Get-Process notepad', 'Seulement le Bloc-notes, s\'il est ouvert.', 'Only Notepad, if it is open.'],
    ['Get-Process -Name p*', 'Ceux dont le nom commence par p.', 'Those whose name starts with p.'],
    ['Get-Process | Where-Object CPU -gt 10', 'Ceux qui ont calculé plus de dix secondes.', 'Those that computed for more than ten seconds.'],
  ],
  facts: CMDLET_FACTS['Get-Process'],
  parameters: {
    Name: ['Le nom du programme, sans `.exe`. Jokers permis, plusieurs avec une virgule.', 'The name of the program, without `.exe`. Wildcards allowed, several with a comma.'],
    Id: ['Le numéro du processus.', 'The number of the process.'],
    InputObject: ['Un processus déjà obtenu, d\'habitude gardé dans une variable.', 'A process already obtained, usually kept in a variable.'],
    IncludeUserName: ['Ajoute une colonne avec le compte qui a lancé le programme.', 'Adds a column with the account that started the program.'],
    Module: ['Liste les fichiers que le programme a chargés.', 'Lists the files the program has loaded.'],
    FileVersionInfo: ['Montre la version du fichier du programme.', 'Shows the version of the program file.'],
  },
  see: ['Stop-Process', 'Sort-Object', 'Where-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-process',
  plays: 'Name Id',
} satisfies CmdletManual;
