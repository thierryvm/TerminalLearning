# Une aide aussi complète que l'officielle

> Décision du 26 décembre 2026. Origine : Thierry veut que l'aide de nos terminaux (`man`, `help`, selon le système) soit aussi complète que la version officielle, quelle que soit la leçon.

- **Complet, avec nos mots.** Toutes les options y sont, les phrases sont les nôtres. Les pages officielles sont sous GPL ou GFDL (coreutils, grep, nano) ou sous la licence de vim, le dépôt est sous MIT : les recopier mélangerait les licences. Chaque page donne le lien officiel.
- **Un résumé d'abord.** Une page complète perd un débutant. Elle commence par ce qu'il faut savoir et des exemples, puis viennent toutes les options.
- **✓ : fonctionne ici.** Une option réelle que ce terminal ne joue pas répond « n'est pas simulée » et la commande ne s'exécute pas (`src/app/data/commands/unplayedOptions.ts`). Écarté : l'ignorer en silence. `vim -R` enregistrait le fichier.
- **Jamais la réponse d'un exercice** dans les exemples d'un manuel complet. Un test compare avec `lessonSolutions.ts`.
- **Chargé à la demande** : une page arrive quand une ligne la demande (`src/app/data/manual/loader.ts`). Hors ligne et sur le serveur, l'aide courte prend le relais.
- **D'où viennent les listes** : `--help` d'Ubuntu 24.04, `help` de bash 5.2, `Get-Command` de PowerShell 7.7, relevés dans `src/test/fixtures/manualOptions.json`. Pour macOS, les pages d'Apple ont été lues, sans Mac pour les rejouer.

## Fait (lot 1)

Unix : ls, cat, cd, cp, mv, rm, mkdir, touch, grep, pwd, echo, man, nano, vim. PowerShell : Get-ChildItem, Get-Content, Get-Help, Get-Location, Set-Location, Set-Content, New-Item, Copy-Item, Move-Item, Remove-Item, Select-String. Dans les éditeurs : Ctrl+G, F1 et `:help`.

## Le manuel français

Thierry, 26 décembre : rester proche du terrain. Vérifié sur Ubuntu 24.04 avec man-db 2.12.0 et `manpages-fr` 4.21.0-2 : ls, cp, grep, tar et bash sont traduits ; touch, less, git et curl ne le sont pas ; vim et man apportent eux-mêmes leur page française. `man -L fr ls` marche même sans réglage du système en français. La page de `man` le dit, `man -L` choisit la langue ici aussi, et le paquet s'installe dans le terminal.

Écart voulu : ici, `man touch` s'ouvre en français, même sans le paquet.

## Fait (lot 2, 27 décembre)

Unix : sort, uniq, cut, wc, head, tail, tee, find, chmod, sed, awk, ps, kill. PowerShell : Rename-Item, Sort-Object, Group-Object, Measure-Object, Select-Object, Where-Object, ForEach-Object, Get-Unique, Add-Content, Tee-Object, Get-Process, Stop-Process.

- **Le moteur a suivi les manuels.** 189 lignes Unix comparées avec Ubuntu 24.04, 163 lignes PowerShell avec PowerShell 7.7. Relevés gardés dans `src/test/fixtures/` (`powershellObjects.json`, `manualOptions.json`).
- **`-WhatIf`** est joué par les commandes qui créent, copient, déplacent, renomment ou écrivent, avec la phrase du vrai PowerShell. Il ne valide jamais un exercice (`exerciseSteps.ts`).
- **`-ErrorAction`** tait l'erreur d'une commande qui échoue, jamais une faute de frappe dans la ligne, et l'échec reste connu de `||` et de `$?`.

- **Affichage de PowerShell 7** (28 décembre) : `pwd`, `Get-Location` et `$PWD` montrent leur tableau ; dans un texte, après un pipe qui veut du texte et avec `.Path`, le chemin est seul. `Get-Process` suit les colonnes de PowerShell 7.7 (mémoire en mégaoctets, colonne `SI`). Écarté : garder le chemin seul « pour faire simple ». L'élève aurait été surpris devant un vrai PowerShell, et un script qui compare `$PWD` à un texte aurait paru juste.

## Suite

1. Une page sur les pipes et les redirections : aucune aide complète n'explique `2>`.
2. PowerShell : Import-Csv, Get-Service, Get-ComputerInfo, Test-NetConnection, Get-LocalUser, Add-LocalGroupMember, icacls, Start-Job, Get-Job, Get-Command, Get-Member.
3. git, tar, curl, ssh et le reste.

## Limites

- `pwd; cd ..; pwd` sur une seule ligne montre deux tableaux ; PowerShell met les deux chemins dans le même.
- `Get-Process node | Format-List` montre encore le tableau, `pwd | Write-Output` ne montre rien, et `$PWD.Path && ls` n'est pas compris.
- Le PowerShell 7.7 de référence tournait sous Linux. Seuls les tableaux de `pwd` et de `Get-Process` ont aussi été relevés sur un vrai Windows (PowerShell 7.6.11) : ils sont identiques. Un Windows en français y écrit les nombres avec une virgule (`33,23`), notre terminal garde le point.
- Non simulés, et dits comme tels : `Group-Object -AsHashTable`, `ForEach-Object -Parallel`, `Where-Object -Is` et `-IsNot`.
- Sur macOS, `ps` montre encore des terminaux à la façon de Linux (`pts/0`, `?`) au lieu de `ttys000` et `??`.
- La taille d'un fichier compte un octet de moins par fin de ligne finale que sur un vrai disque.
- Changer de leçon pendant la lecture d'un manuel abandonne la ligne tapée.
