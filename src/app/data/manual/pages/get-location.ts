import { CMDLET_FACTS } from '../cmdletFacts';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Get-Location',
  title: ['Dit dans quel dossier vous êtes.', 'Says which folder you are in.'],
  brief: [
    '`Get-Location` affiche le chemin complet du dossier où vous êtes. C\'est la première chose à taper quand on se sent perdu. Elle ne change jamais rien.',
    '`Get-Location` prints the full path of the folder you are in. It is the first thing to type when you feel lost. It never changes anything.',
  ],
  examples: [
    ['cd Photos; Get-Location', 'Se déplace, puis dit où l\'on est arrivé.', 'Moves, then says where you have arrived.'],
    ['(Get-Location).Path', 'Le chemin seul, sans le tableau : utile dans un script.', 'The path alone, without the table: useful in a script.'],
  ],
  facts: CMDLET_FACTS['Get-Location'],
  parameters: {
    PSProvider: ['Le dossier actuel de ce fournisseur : `FileSystem`, `Registry`...', 'The current folder of this provider: `FileSystem`, `Registry`...'],
    PSDrive: ['Le dossier actuel de ce lecteur : `C`, `D`...', 'The current folder of this drive: `C`, `D`...'],
    Stack: ['Montre la pile des dossiers mis de côté par `Push-Location`.', 'Shows the stack of folders set aside by `Push-Location`.'],
    StackName: ['Montre la pile qui porte ce nom.', 'Shows the stack with this name.'],
  },
  see: ['Set-Location', 'Get-ChildItem'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-location',
  plays: '',
} satisfies CmdletManual;
