import type { TopicManual } from '../types';

export default {
  kind: 'topic',
  name: 'about_Operators',
  title: ['comparer, calculer, réunir des conditions', 'comparing, calculating, joining conditions'],
  brief: [
    'Dans PowerShell, `>` et `<` servent aux fichiers : les comparaisons s\'écrivent avec des lettres, comme `-gt` pour « plus grand que ». Elles répondent `True` (vrai) ou `False` (faux), et ne distinguent pas les majuscules.',
    'In PowerShell, `>` and `<` are for files: comparisons are written with letters, such as `-gt` for “greater than”. They answer `True` or `False`, and make no difference between upper and lower case.',
  ],
  examples: [
    ['12 -gt 7', '12 est plus grand que 7 : `True`', '12 is greater than 7: `True`'],
    ['"photo.jpg" -like "*.jpg"', 'le nom finit par .jpg : `True`', 'the name ends with .jpg: `True`'],
    ['Get-ChildItem | Where-Object { $_.Length -gt 1000 -and $_.Name -like "*.txt" }', 'deux conditions à la fois', 'two conditions at once'],
  ],
  sections: [
    {
      title: ['COMPARER', 'COMPARING'],
      rows: [
        ['-eq, -ne', 'Égal ; différent.', 'Equal; different.', true],
        ['-gt, -ge', 'Plus grand ; plus grand ou égal.', 'Greater; greater or equal.', true],
        ['-lt, -le', 'Plus petit ; plus petit ou égal.', 'Less; less or equal.', true],
        ['-like, -notlike', 'Ressemble à un modèle avec jokers : `*` pour tout, `?` pour un caractère.', 'Looks like a pattern with wildcards: `*` for anything, `?` for one character.', true],
        ['-match, -notmatch', 'Correspond à une expression régulière.', 'Matches a regular expression.', true],
        ['$Matches[0]', 'Ce que le dernier `-match` a trouvé.', 'What the last `-match` found.'],
        ['-contains, -notcontains', 'La liste, à gauche, contient cette valeur.', 'The list, on the left, holds this value.', true],
        ['-in, -notin', 'La valeur, à gauche, est dans cette liste.', 'The value, on the left, is in this list.', true],
        ['-is, -isnot', 'Est de ce type : `5 -is [int]`.', 'Is of this type: `5 -is [int]`.'],
        ['-ceq, -clike, -cmatch…', 'Avec un `c` devant, distingue les majuscules. Avec un `i`, ne les distingue pas (par défaut).', 'With a `c` in front, makes a difference between upper and lower case. With an `i`, makes none (the default).', true],
      ],
    },
    {
      title: ['RÉUNIR DES CONDITIONS', 'JOINING CONDITIONS'],
      rows: [
        ['-and', 'Les deux sont vraies.', 'Both are true.', true],
        ['-or', 'Au moins une est vraie.', 'At least one is true.', true],
        ['-xor', 'Une seule est vraie.', 'Only one is true.', true],
        ['-not', 'Le contraire.', 'The opposite.', true],
        ['!', 'La même chose, en plus court.', 'The same, shorter.'],
        ['( )', 'Calcule d\'abord ce qui est dedans.', 'Works out first what is inside.', true],
      ],
    },
    {
      title: ['CALCULER ET RANGER', 'CALCULATING AND STORING'],
      rows: [
        ['+, -, *, /, %', 'Les quatre opérations et le reste de la division. `+` met aussi deux textes bout à bout.', 'The four operations and the remainder of the division. `+` also puts two texts end to end.', true],
        ['=', 'Range une valeur dans une variable : `$prix = 12`.', 'Stores a value in a variable: `$price = 12`.', true],
        ['+=, -=, *=, /=, %=', 'Calcule et range le résultat au même endroit.', 'Calculates and stores the result in the same place.', true],
        ['++, --', 'Ajoute ou retire 1 : `$i++`.', 'Adds or removes 1: `$i++`.', true],
        ['??=', 'Range seulement si la variable est vide (`$null`).', 'Stores only if the variable is empty (`$null`).'],
        ['-band, -bor, -bxor, -bnot, -shl, -shr', 'Calcule bit par bit.', 'Calculates bit by bit.'],
      ],
    },
    {
      title: ['LES TEXTES ET LES LISTES', 'TEXTS AND LISTS'],
      rows: [
        ['-replace', 'Remplace, avec une expression régulière : `"a.b" -replace "\\.", "-"`.', 'Replaces, with a regular expression: `"a.b" -replace "\\.", "-"`.', true],
        ['-split', 'Coupe un texte en morceaux : `"a,b" -split ","`.', 'Cuts a text into pieces: `"a,b" -split ","`.', true],
        ['-join', 'Réunit des morceaux : `"a", "b" -join "-"`.', 'Joins pieces: `"a", "b" -join "-"`.', true],
        ['-f', 'Remplit un modèle : `"{0} sur {1}" -f 3, 10`.', 'Fills in a template: `"{0} of {1}" -f 3, 10`.', true],
        [',', 'Fait une liste : `"a", "b"`.', 'Makes a list: `"a", "b"`.', true],
        ['..', 'Une suite de nombres : `1..5`.', 'A series of numbers: `1..5`.', true],
        ['[0], [-1]', 'Le premier élément d\'une liste, le dernier.', 'The first item of a list, the last one.', true],
        ['@( ), $( )', 'Fait toujours une liste ; met le résultat d\'une commande dans un texte.', 'Always makes a list; puts the result of a command in a text.', true],
        ['[int]', 'Change le type d\'une valeur : `[int]"12"`.', 'Changes the type of a value: `[int]"12"`.', true],
        ['-as', 'La même chose, sans erreur si c\'est impossible : `"12" -as [int]`.', 'The same, with no error when it is impossible: `"12" -as [int]`.'],
      ],
    },
    {
      title: ['LANCER, CHOISIR, ATTEINDRE', 'RUNNING, CHOOSING, REACHING'],
      rows: [
        ['|, &&, ||, ;', 'Relient des commandes : voir `about_Pipelines`.', 'Connect commands: see `about_Pipelines`.', true],
        ['>, >>, 2>, *>', 'Écrivent dans un fichier : voir `about_Redirection`.', 'Write to a file: see `about_Redirection`.', true],
        ['& "commande"', 'Lance la commande dont voici le nom ou le chemin.', 'Runs the command whose name or path this is.', true],
        ['. ./script.ps1', 'Lance un script ici même : ses variables restent.', 'Runs a script right here: its variables stay.', true],
        ['.', 'Une propriété d\'un objet : `$fichier.Length`.', 'A property of an object: `$file.Length`.', true],
        ['::', 'Une propriété ou une méthode d\'un type : `[math]::Round(2.5)`.', 'A property or a method of a type: `[math]::Round(2.5)`.', true],
        ['a ? b : c', '`b` si `a` est vrai, sinon `c`.', '`b` if `a` is true, otherwise `c`.'],
        ['a ?? b', '`a`, ou `b` si `a` est vide (`$null`).', '`a`, or `b` if `a` is empty (`$null`).'],
        ['?., ?[ ]', 'N\'échoue pas si l\'objet est vide.', 'Does not fail if the object is empty.'],
      ],
    },
  ],
  see: ['about_Pipelines', 'about_Redirection', 'Where-Object'],
  source: { version: 'PowerShell 7.7', url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_operators' },
} satisfies TopicManual;
