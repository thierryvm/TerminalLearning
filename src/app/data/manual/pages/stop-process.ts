import { CMDLET_FACTS } from '../cmdletFacts';
import { CONFIRM, WHAT_IF } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Stop-Process',
  title: ['Arrête un programme en cours.', 'Stops a running program.'],
  brief: [
    'Donnez son numéro, lu dans `Get-Process`, ou son nom avec `-Name`. L\'arrêt est immédiat : ce qui n\'est pas enregistré est perdu. Un nom arrête tous les programmes qui le portent ; vérifiez d\'abord avec `-WhatIf`.',
    'Give its number, read in `Get-Process`, or its name with `-Name`. It stops at once: what is not saved is lost. A name stops every program that has it; check first with `-WhatIf`.',
  ],
  examples: [
    ['Stop-Process 2048', 'Le programme qui porte ce numéro.', 'The program that has this number.'],
    ['Stop-Process -Name notepad -WhatIf', 'Dit ce qui serait arrêté, sans rien arrêter.', 'Says what would be stopped, without stopping anything.'],
    ['Get-Process notepad | Stop-Process', 'Arrête ce que la première commande a trouvé.', 'Stops what the first command found.'],
  ],
  facts: CMDLET_FACTS['Stop-Process'],
  parameters: {
    Id: ['Le numéro du processus. Plusieurs, séparés par une virgule.', 'The number of the process. Several, separated by a comma.'],
    Name: ['Le nom du programme, sans `.exe`. Jokers permis.', 'The name of the program, without `.exe`. Wildcards allowed.'],
    InputObject: ['Les processus reçus par le pipe.', 'The processes received through the pipe.'],
    PassThru: ['Affiche le processus arrêté.', 'Shows the process that was stopped.'],
    Force: ['Arrête sans demander, même le programme d\'un autre compte si vous en avez le droit.', 'Stops without asking, even the program of another account if you are allowed to.'],
    WhatIf: WHAT_IF,
    Confirm: CONFIRM,
  },
  see: ['Get-Process'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/stop-process',
  plays: 'Id Name InputObject Force WhatIf',
} satisfies CmdletManual;
