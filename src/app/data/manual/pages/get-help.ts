import { CMDLET_FACTS } from '../cmdletFacts';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Get-Help',
  title: ['Affiche l\'aide d\'une commande.', 'Prints the help of a command.'],
  brief: [
    '`Get-Help` suivi du nom d\'une commande dit à quoi elle sert et comment l\'écrire. `-Examples` montre des exemples : souvent le plus utile. `-Detailed` explique chaque paramètre, `-Full` ajoute les détails techniques. Sur un PC neuf, l\'aide complète se télécharge une fois avec `Update-Help`.',
    '`Get-Help` followed by the name of a command says what it is for and how to write it. `-Examples` shows examples: often the most useful. `-Detailed` explains each parameter, `-Full` adds the technical details. On a new PC, the full help is downloaded once with `Update-Help`.',
  ],
  examples: [
    ['Get-Help Copy-Item -Examples', 'Seulement les exemples.', 'Only the examples.'],
    ['Get-Help Copy-Item -Parameter Recurse', 'Un seul paramètre.', 'A single parameter.'],
    ['help Copy-Item -Full', 'Le même en entier, page par page.', 'The whole of it, page by page.'],
  ],
  facts: CMDLET_FACTS['Get-Help'],
  parameters: {
    Name: ['La commande dont on veut l\'aide. Jokers permis : `*service*`. Marche aussi avec les sujets `about_...`.', 'The command you want help with. Wildcards allowed: `*service*`. Also works with the `about_...` topics.'],
    Path: ['Montre l\'aide propre à cet emplacement, comme `Cert:` : certaines commandes y changent.', 'Shows the help specific to this location, such as `Cert:`: some commands work differently there.'],
    Category: ['Ne cherche que cette sorte d\'aide : `Cmdlet`, `Function`, `Alias`, `HelpFile`...', 'Only looks for this kind of help: `Cmdlet`, `Function`, `Alias`, `HelpFile`...'],
    Detailed: ['Ajoute l\'explication des paramètres et les exemples.', 'Adds the explanation of the parameters and the examples.'],
    Full: ['Montre tout, avec les détails techniques de chaque paramètre.', 'Shows everything, with the technical details of each parameter.'],
    Examples: ['Ne montre que les exemples.', 'Only shows the examples.'],
    Parameter: ['Ne montre que ce paramètre ; `*` : tous.', 'Only shows this parameter; `*`: all of them.'],
    Component: ['Garde les commandes de ce composant.', 'Keeps the commands of this component.'],
    Functionality: ['Garde les commandes qui servent à cela.', 'Keeps the commands with this use.'],
    Role: ['Garde l\'aide destinée à ce rôle.', 'Keeps the help meant for this role.'],
    Online: ['Ouvre la page de Microsoft dans le navigateur.', 'Opens the page of Microsoft in the browser.'],
    ShowWindow: ['Ouvre l\'aide dans une fenêtre à part. Windows seulement.', 'Opens the help in a separate window. Windows only.'],
  },
  see: ['Update-Help', 'Get-Command', 'Get-Member'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.core/get-help',
  plays: 'Name Detailed Full Examples Parameter Online',
} satisfies CmdletManual;
