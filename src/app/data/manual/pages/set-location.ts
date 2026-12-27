import { CMDLET_FACTS } from '../cmdletFacts';
import { LITERAL } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Set-Location',
  title: ['Change de dossier.', 'Changes folder.'],
  brief: [
    '`Set-Location`, que l\'on tape le plus souvent `cd`, vous déplace : les commandes suivantes travaillent dans le dossier choisi. `cd ..` remonte d\'un cran, `cd ~` ramène à votre dossier personnel, `cd -` revient au dossier d\'avant. L\'invite montre toujours où vous êtes.',
    '`Set-Location`, most often typed `cd`, moves you: the next commands work in the folder you chose. `cd ..` goes up one level, `cd ~` brings you back to your home folder, `cd -` returns to the previous folder. The prompt always shows where you are.',
  ],
  examples: [
    ['Set-Location Photos\\2026', 'Entre dans Photos, puis dans 2026.', 'Goes into Photos, then into 2026.'],
    ['cd "Mes photos"', 'Un nom avec une espace se met entre guillemets.', 'A name with a space goes in quotes.'],
    ['cd ..\\Musique', 'Remonte, puis entre dans le dossier voisin.', 'Goes up, then into the folder next door.'],
  ],
  facts: CMDLET_FACTS['Set-Location'],
  parameters: {
    Path: ['Le dossier où aller. `-` : le dossier d\'avant, `+` : le suivant.', 'The folder to go to. `-`: the previous folder, `+`: the next one.'],
    LiteralPath: LITERAL,
    PassThru: ['Renvoie le nouveau dossier ; sinon, rien n\'est affiché.', 'Returns the new folder; otherwise nothing is printed.'],
    StackName: ['Choisit la pile de dossiers dont se servent `Push-Location` et `Pop-Location`.', 'Chooses the stack of folders that `Push-Location` and `Pop-Location` use.'],
  },
  see: ['Get-Location', 'Get-ChildItem', 'Push-Location'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/set-location',
  plays: 'Path LiteralPath',
} satisfies CmdletManual;
