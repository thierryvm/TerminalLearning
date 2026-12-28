import type { TopicManual } from '../types';

export default {
  kind: 'topic',
  name: 'about_Redirection',
  title: ['envoyer le résultat ou les erreurs dans un fichier', 'sending the result or the errors to a file'],
  brief: [
    'PowerShell sépare ce qu\'une commande produit en plusieurs canaux : le résultat, les erreurs, les avertissements… Tous s\'affichent à l\'écran. Une redirection envoie un canal dans un fichier. `>` seul ne prend que le résultat : les erreurs, en rouge, restent à l\'écran.',
    'PowerShell separates what a command produces into several channels: the result, the errors, the warnings… All of them show on screen. A redirection sends a channel to a file. `>` alone only takes the result: the errors, in red, stay on screen.',
  ],
  examples: [
    ['Get-ChildItem photos > liste.txt', 'le résultat dans un fichier', 'the result in a file'],
    ['Get-ChildItem photos 2> soucis.txt', 'seulement les erreurs', 'only the errors'],
    ['Get-ChildItem photos > tout.txt 2>&1', 'les deux dans le même fichier', 'both in the same file'],
  ],
  sections: [
    {
      title: ['LES CANAUX', 'THE CHANNELS'],
      rows: [
        ['1', 'Le résultat. C\'est celui de `>` seul.', 'The result. This is the one of `>` alone.', true],
        ['2', 'Les erreurs.', 'The errors.', true],
        ['3', 'Les avertissements, écrits par `Write-Warning`.', 'The warnings, written by `Write-Warning`.'],
        ['4', 'Les détails, avec `-Verbose`.', 'The details, with `-Verbose`.'],
        ['5', 'Les messages de mise au point, avec `-Debug`.', 'The debugging messages, with `-Debug`.'],
        ['6', 'Les informations, écrites par `Write-Host` et `Write-Information`.', 'The information, written by `Write-Host` and `Write-Information`.'],
        ['*', 'Tous les canaux.', 'All the channels.', true],
      ],
    },
    {
      title: ['LES SIGNES', 'THE SIGNS'],
      rows: [
        ['a > fichier', 'Écrit le résultat dans le fichier. L\'ancien contenu est perdu.', 'Writes the result in the file. The old content is lost.', true],
        ['a >> fichier', 'L\'ajoute à la fin du fichier.', 'Adds it at the end of the file.', true],
        ['a 2> fichier', 'Écrit les erreurs. Collez le `2` au `>`.', 'Writes the errors. Join the `2` to the `>`.', true],
        ['a 2>> fichier', 'Ajoute les erreurs à la fin du fichier.', 'Adds the errors at the end of the file.', true],
        ['a > un 2> deux', 'Sépare : le résultat dans un fichier, les erreurs dans l\'autre.', 'Separates: the result in one file, the errors in the other.', true],
        ['a 2>&1', 'Mélange les erreurs au résultat : elles passent alors dans un pipe ou dans `>`. Seul le canal 1 peut être visé.', 'Mixes the errors with the result: they then go through a pipe or into `>`. Only channel 1 can be the target.', true],
        ['a *> fichier', 'Tout dans le fichier.', 'Everything in the file.', true],
        ['a *>> fichier', 'Tout, à la fin du fichier.', 'Everything, at the end of the file.', true],
        ['a > $null', 'Jette le résultat. `2> $null` jette les erreurs.', 'Throws the result away. `2> $null` throws the errors away.', true],
        ['a < fichier', 'N\'existe pas dans PowerShell : utilisez `Get-Content fichier | a`.', 'Does not exist in PowerShell: use `Get-Content file | a`.'],
      ],
    },
    {
      title: ['BON À SAVOIR', 'GOOD TO KNOW'],
      text: [
        ['`a > f` fait presque la même chose que `a | Out-File f`, qui permet en plus de choisir l\'encodage. `Set-Content` et `Add-Content` écrivent un texte dans un fichier, `Tee-Object` écrit et affiche à la fois.', '`a > f` does almost the same as `a | Out-File f`, which also lets you choose the encoding. `Set-Content` and `Add-Content` write a text in a file, `Tee-Object` writes and shows at the same time.'],
        ['Le fichier reçoit ce que vous auriez vu à l\'écran, en UTF-8. Pour réutiliser des données, préférez `Export-Csv`.', 'The file receives what you would have seen on screen, in UTF-8. To use the data again, prefer `Export-Csv`.'],
        ['Pour cacher les erreurs d\'une seule commande, il y a aussi `-ErrorAction SilentlyContinue`.', 'To hide the errors of a single command, there is also `-ErrorAction SilentlyContinue`.'],
      ],
      rows: [],
    },
  ],
  see: ['about_Pipelines', 'about_Operators', 'Out-File', 'Tee-Object'],
  source: { version: 'PowerShell 7.7', url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_redirection' },
} satisfies TopicManual;
