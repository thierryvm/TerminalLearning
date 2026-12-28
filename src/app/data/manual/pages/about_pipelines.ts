import type { TopicManual } from '../types';

export default {
  kind: 'topic',
  name: 'about_Pipelines',
  title: ['donner le résultat d\'une commande à la suivante', 'giving the result of a command to the next'],
  brief: [
    'Le signe `|` relie des commandes : chacune reçoit ce que la précédente produit. Dans PowerShell, ce ne sont pas des lignes de texte mais des objets, avec leurs propriétés : `Get-Process | Sort-Object CPU` trie sur le nombre, pas sur ce qui est écrit.',
    'The `|` sign connects commands: each receives what the one before produces. In PowerShell, these are not lines of text but objects, with their properties: `Get-Process | Sort-Object CPU` sorts on the number, not on what is written.',
  ],
  examples: [
    ['Get-ChildItem | Sort-Object Length', 'les fichiers, du plus petit au plus gros', 'the files, from the smallest to the biggest'],
    ['Get-Process | Where-Object CPU -gt 10 | Select-Object Name, CPU', 'filtre, puis garde deux colonnes', 'filters, then keeps two columns'],
    ['Get-Content notes.txt | Measure-Object -Line', 'compte les lignes', 'counts the lines'],
  ],
  sections: [
    {
      title: ['LES COMMANDES QU\'ON BRANCHE', 'THE COMMANDS YOU CONNECT'],
      rows: [
        ['Where-Object', 'Garde ce qui remplit une condition.', 'Keeps what meets a condition.', true],
        ['Select-Object', 'Garde des propriétés, ou les premiers : `-First 5`.', 'Keeps properties, or the first ones: `-First 5`.', true],
        ['Sort-Object', 'Trie ; `-Descending` à l\'envers.', 'Sorts; `-Descending` the other way.', true],
        ['Measure-Object', 'Compte, additionne, fait la moyenne.', 'Counts, adds up, averages.', true],
        ['Group-Object', 'Réunit ce qui est pareil.', 'Groups what is the same.', true],
        ['ForEach-Object', 'Fait quelque chose pour chacun, rangé dans `$_`.', 'Does something for each one, stored in `$_`.', true],
        ['Select-String', 'Garde les lignes qui contiennent un texte.', 'Keeps the lines that hold a text.', true],
        ['Out-File, Tee-Object', 'Écrit dans un fichier ; écrit et laisse passer.', 'Writes in a file; writes and lets through.', true],
        ['Format-Table, Format-List', 'Met en forme, à la toute fin : après elles, il n\'y a plus de données à trier.', 'Shapes the result, at the very end: after them, there is no data left to sort.'],
        ['Get-Member', 'Montre les propriétés de ce qui passe : à essayer quand on ne sait pas quoi trier.', 'Shows the properties of what goes through: try it when you do not know what to sort.'],
      ],
    },
    {
      title: ['LES SIGNES', 'THE SIGNS'],
      rows: [
        ['a | b', 'Donne à `b` ce que `a` produit.', 'Gives `b` what `a` produces.', true],
        ['$_, $PSItem', 'L\'objet en cours, dans les accolades : `{ $_.Length -gt 1000 }`.', 'The current object, inside the braces: `{ $_.Length -gt 1000 }`.', true],
        ['a && b', 'Lance `b` seulement si `a` a réussi.', 'Runs `b` only if `a` succeeded.', true],
        ['a || b', 'Lance `b` seulement si `a` a échoué.', 'Runs `b` only if `a` failed.', true],
        ['a ; b', 'Lance l\'une puis l\'autre, sans rien transmettre.', 'Runs one then the other, passing nothing on.', true],
        ['a &', 'Lance `a` à l\'arrière-plan : `Get-Job` la retrouve.', 'Runs `a` in the background: `Get-Job` finds it.', true],
        ['a 2>&1 | b', 'Transmet aussi les erreurs.', 'Also passes the errors on.', true],
      ],
    },
    {
      title: ['BON À SAVOIR', 'GOOD TO KNOW'],
      text: [
        ['Une ligne peut se couper après un `|` : PowerShell attend la suite. Depuis la version 7, la ligne suivante peut aussi commencer par `|`.', 'A line can be cut after a `|`: PowerShell waits for the rest. Since version 7, the next line can also start with `|`.'],
        ['Toutes les commandes n\'acceptent pas le pipe : `Get-Help commande -Full` dit, pour chaque paramètre, s\'il le reçoit.', 'Not every command accepts the pipe: `Get-Help command -Full` says, for each parameter, whether it takes it.'],
      ],
      rows: [],
    },
  ],
  see: ['about_Redirection', 'about_Operators', 'Where-Object', 'ForEach-Object'],
  source: { version: 'PowerShell 7.7', url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_pipelines' },
} satisfies TopicManual;
