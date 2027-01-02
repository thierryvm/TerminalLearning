/**
 * « Vérifier avant de lancer », lessons 4 to 6: an AI's figure, option and
 * script, checked in the terminal. They lived in « L'IA comme outil dev » until
 * January 2027 (movedLessons.ts): their ids did not change. Exercises in
 * iaVerifier.ts. English in i18n/lessons/verifier-ia.ts (same blocks, same order).
 */
import type { Lesson } from '../curriculum';
import { iaVerifier } from './iaVerifier';

export const capacites: Lesson = {
  id: 'ia-dev-capacites',
  title: "Ce que l'IA sait vraiment faire",
  description: "Ce qu'une IA fait bien, et pourquoi on vérifie quand même ses chiffres",
  blocks: [
    {
      type: 'text',
      content:
        "Une IA comme ChatGPT, Claude ou Gemini répond à une demande écrite avec vos mots. Elle sait expliquer une commande, en proposer une, traduire un message d'erreur ou résumer un texte. Elle répond vite, et presque toujours avec assurance, même quand elle se trompe.",
    },
    {
      type: 'code',
      content: '# Des demandes à écrire à une IA, pas des commandes à taper\n"Explique cette ligne, morceau par morceau : ls -la Documents"\n"Quelle commande compte les lignes d\'un fichier ?"\n"Que veut dire ce message d\'erreur ?"',
      contentByEnv: {
        windows: '# Des demandes à écrire à une IA, pas des commandes à taper\n"Explique cette ligne, morceau par morceau : Get-ChildItem Documents -Name"\n"Quelle commande compte les lignes d\'un fichier ?"\n"Que veut dire ce message d\'erreur ?"',
      },
      label: 'Des demandes qui marchent bien',
    },
    {
      type: 'info',
      content:
        "Les chiffres sont un point faible. Une IA qui n'a pas d'outil pour calculer écrit le nombre le plus probable : elle ne compte pas vraiment. Pour un nombre, un total ou une date, demandez-lui plutôt **la commande qui le calcule**, et lancez cette commande vous-même.",
    },
    {
      type: 'tip',
      content:
        "Règle pratique : plus une réponse est facile à vérifier, plus vous pouvez vous en servir. Un chiffre se vérifie à la source, dans le fichier de départ. C'est ce que vous allez faire.",
    },
    {
      type: 'code',
      content: '# Le dossier s\'écrit devant le nom : bureau/equipe.csv\n# Compter les lignes qui contiennent un mot\ngrep -c Lina bureau/equipe.csv\n\n# Noter le vrai résultat dans un fichier\necho "Lina: 7" > bureau/note.txt',
      contentByEnv: {
        windows: '# Le dossier s\'écrit devant le nom : bureau\\equipe.csv\n# Compter les lignes qui contiennent un mot\n# (Measure-Object -Line compte les lignes trouvées : lisez la colonne Lines)\nSelect-String -Path bureau\\equipe.csv -Pattern Lina | Measure-Object -Line\n\n# Noter le vrai résultat dans un fichier\necho "Lina: 7" > bureau\\note.txt',
      },
      label: 'Vérifier un chiffre',
    },
  ],
  exercise: iaVerifier.capacites,
};

export const limites: Lesson = {
  id: 'ia-dev-limites',
  title: "Ce que l'IA ne sait pas faire",
  description: "Une IA invente parfois, avec la même assurance : le terminal dit ce qui existe",
  blocks: [
    {
      type: 'text',
      content:
        "Une IA dit rarement « je ne sais pas ». Quand une information lui manque, elle peut en inventer une qui a l'air vraie : une option, un nom de fichier, une adresse. On appelle cela une **hallucination**. Rien, dans la réponse, ne la distingue du reste.",
    },
    {
      type: 'warning',
      content:
        "Dans le meilleur des cas, le terminal refuse l'option inventée et affiche une erreur, souvent en anglais. Dans le pire, la commande fait autre chose que prévu. N'essayez donc jamais sur vos vrais fichiers une commande inconnue qui efface ou remplace : essayez-la sur une copie.",
    },
    {
      type: 'code',
      content: '# ✗ Inventée : elle semble logique, elle n\'existe pas\nhead --first 3 liste/prenoms.txt\n\n# ✓ Vraie : elle est dans le manuel\nhead -n 3 liste/prenoms.txt\n#    ^^ la différence',
      contentByEnv: {
        windows: '# ✗ Inventée : elle semble logique, elle n\'existe pas\nGet-Content liste\\prenoms.txt -FirstLines 3\n\n# ✓ Vraie : elle est dans le manuel\nGet-Content liste\\prenoms.txt -TotalCount 3\n#                             ^^^^^^^^^^^ la différence',
      },
      label: 'Une option inventée, une vraie',
    },
    {
      type: 'info',
      content:
        "Une IA a appris jusqu'à une certaine date. Ce qui a changé ensuite, elle peut l'ignorer. Pour une option, le manuel du terminal a le dernier mot. Pour une version, un prix ou une règle, c'est la page officielle.",
    },
    {
      type: 'code',
      content: '# Le manuel de la commande liste ses vraies options\nsort --help\n\n# Trier à l\'envers : de Z à A. Si chaque ligne commence par sa date, la plus récente passe en tête\nsort -r liste/prenoms.txt',
      contentByEnv: {
        macos: '# Le manuel de la commande liste ses vraies options (touche q pour sortir)\nman sort\n\n# Trier à l\'envers : de Z à A. Si chaque ligne commence par sa date, la plus récente passe en tête\nsort -r liste/prenoms.txt',
        windows: '# Le manuel de la commande liste ses vraies options\nGet-Help Sort-Object\n\n# Trier à l\'envers : de Z à A. Si chaque ligne commence par sa date, la plus récente passe en tête\nGet-Content liste\\prenoms.txt | Sort-Object -Descending',
      },
      label: 'Une option se vérifie',
    },
  ],
  exercise: iaVerifier.limites,
};

export const valider: Lesson = {
  id: 'ia-dev-valider',
  title: 'Relire un script avant de le lancer',
  description: 'Un script peut cacher une ligne de trop : trouvez-la, puis retirez-la',
  blocks: [
    {
      type: 'text',
      content:
        "Une IA peut écrire un **script** entier : une suite de commandes, rangées dans un fichier. Vous le lancez une seule fois, et toutes ses lignes s'exécutent, avec vos droits. C'est donc vous qui répondez du résultat, pas elle.",
    },
    {
      type: 'warning',
      content:
        "Le nom d'un script et ses commentaires disent ce que son auteur **voulait** faire. Seules les commandes disent ce qu'il **fait**. Une seule ligne de trop peut effacer un dossier entier.",
    },
    {
      type: 'code',
      content: '# Avant de lancer un script\n□ J\'ai lu chaque ligne, du début à la fin\n□ Je sais dire ce que fait chaque ligne\n□ J\'ai repéré ce qui efface, remplace ou télécharge\n□ Je l\'essaie d\'abord sur une copie',
      label: 'Quatre cases à cocher',
    },
    {
      type: 'tip',
      content:
        "Une ligne vous échappe ? Demandez à l'IA : « Que fait la ligne 4, et que peut-elle effacer ? » Puis vérifiez sa réponse dans le manuel. Si vous ne comprenez toujours pas la ligne, ne lancez pas le script.",
    },
    {
      type: 'code',
      content: '# Un script .sh est une liste de commandes, exécutées l\'une après l\'autre\n# rm -rf efface un dossier avec tout son contenu, sans rien demander\n# $HOME désigne votre dossier personnel\n# (dans rm -rf, r veut dire « dossiers compris » et f « sans demander » ;\n# une première ligne #!/bin/bash dit quel programme lit le script)\n\n# Trouver un mot, avec le numéro de chaque ligne\ngrep -n curl outils/installer.sh\n\n# Tout garder, sauf les lignes qui contiennent ce mot\ngrep -v curl outils/installer.sh > outils/installer-sur.sh',
      contentByEnv: {
        windows: '# Un script .ps1 est une liste de commandes, exécutées l\'une après l\'autre\n# Remove-Item -Recurse -Force efface un dossier avec tout son contenu, sans rien demander\n# C:\\Users\\user est votre dossier personnel dans ce terminal\n\n# Trouver un mot : le numéro de la ligne suit le nom du fichier\nSelect-String -Path outils\\installer.ps1 -Pattern Invoke\n\n# Tout garder, sauf les lignes qui contiennent ce mot\n# (Where-Object filtre ligne par ligne : $_ est la ligne en cours,\n# -notmatch veut dire « ne contient pas »)\nGet-Content outils\\installer.ps1 | Where-Object { $_ -notmatch "Invoke" } > outils\\installer-sur.ps1',
      },
      label: 'Trouver une ligne, puis la retirer',
    },
  ],
  exercise: iaVerifier.valider,
};
