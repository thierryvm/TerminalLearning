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

## Fait (lot 3, 28 décembre)

git et 26 de ses commandes, tar, curl, ssh, ssh-keygen, scp. Les signes du shell (pipes, redirections, `&&`, jokers, tests) : `man bash` sous Linux, `man zsh` sous macOS, `Get-Help about_Pipelines`, `about_Redirection` et `about_Operators` sous Windows.

- **Comparé aux vrais programmes** : git 2.43, GNU tar 1.35, bash 5.2, PowerShell 7.7, OpenSSH 9.6. Relevés dans `src/test/fixtures/manualPrograms.json` et `manualTopics.json`. curl, ssh et scp demandent un vrai serveur : leurs options sont vérifiées par leur liste, pas par leurs réponses.
- **Une option trop récente** pour le git d'Ubuntu 24.04 n'apparaît que sous macOS et Windows, dont le git est plus neuf.
- **`git help` parle par thèmes**, comme le vrai, et `git commit -h` donne l'aide courte.
- **Ce qui n'est pas simulé ne valide rien** (`printedError`, `exerciseSteps.ts`). Avant, une option refusée passait quand l'exercice ne regardait que la commande tapée. Écarté : exécuter la commande sans l'option, comme avant. L'élève aurait cru que l'option marche.
- **Demander l'aide n'exécute rien**, même quand la page n'est pas arrivée : `curl --help all -o …` téléchargeait sur le serveur de vérification.
- **Écarté** : mettre une page `man pipe`, qui n'existe pas sur une vraie machine. Le terminal dit où lire.

## Suite

PowerShell (lot 4) : Import-Csv, Export-Csv, Test-Path, Get-FileHash, Get-Service, Get-ComputerInfo, Test-NetConnection, Get-LocalUser, Add-LocalGroupMember, icacls, Start-Job, Get-Job, Get-Command, Get-Member, Format-Table, Format-List.

## Limites

- Non simulés, et dits comme tels : `tar -f -`, `git stash -u`, `git commit --amend`, `$Matches`, `Format-List` avec des noms de colonnes sur des fichiers.
- `ssh-keygen` : créer une clé et lire son empreinte marchent ; `-p`, `-y` et `-R` sont expliqués, pas joués.
- `pwd; cd ..; pwd` sur une seule ligne montre deux tableaux ; PowerShell met les deux chemins dans le même.
- `Get-Process node | Format-List` montre encore le tableau, `pwd | Write-Output` ne montre rien, et `$PWD.Path && ls` n'est pas compris.
- Le PowerShell 7.7 de référence tournait sous Linux. Seuls les tableaux de `pwd` et de `Get-Process` ont aussi été relevés sur un vrai Windows (PowerShell 7.6.11) : ils sont identiques. Un Windows en français y écrit les nombres avec une virgule (`33,23`), notre terminal garde le point.
- Non simulés, et dits comme tels : `Group-Object -AsHashTable`, `ForEach-Object -Parallel`, `Where-Object -Is` et `-IsNot`.
- Sur macOS, `ps` montre encore des terminaux à la façon de Linux (`pts/0`, `?`) au lieu de `ttys000` et `??`.
- La taille d'un fichier compte un octet de moins par fin de ligne finale que sur un vrai disque.
- Changer de leçon pendant la lecture d'un manuel abandonne la ligne tapée.
