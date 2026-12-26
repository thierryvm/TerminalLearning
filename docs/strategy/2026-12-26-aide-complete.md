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

## Suite

1. PowerShell : Rename-Item, Sort-Object, Group-Object, Measure-Object, Select-Object, Where-Object, ForEach-Object, Get-Unique, Add-Content, Tee-Object. Ce sont eux qui ont obligé l'élève de test à rouvrir la théorie.
2. Unix : sort, uniq, cut, wc, head, tail, tee, find, chmod, sed, awk, ps, kill. Une page sur les pipes et les redirections : aucune aide n'explique `2>`.
3. git, tar, curl, ssh et le reste.

## Limites

- `rm -i` pose la question pour des fichiers (corrigé après l'audit « élève débutant »). Avec `-r`, dans un script ou un enchaînement, il supprime sans demander, et le terminal le dit.
- Changer de leçon pendant la lecture d'un manuel abandonne la ligne tapée.
