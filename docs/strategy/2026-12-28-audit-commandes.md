# Quelles commandes ajouter ? Audit de tout le terminal

> Décision du 28 décembre 2026. Origine : Thierry demande de comparer toutes les commandes qui existent avec chaque module, et d'étoffer autant que possible, surtout avec les commandes peu connues mais très efficaces.

- **Méthode** : 604 noms de commandes d'Ubuntu, puis les listes de macOS et de PowerShell, lancés un par un dans notre terminal ; 485 ne sont pas joués. La plupart n'ont rien à faire dans un cours pour débuter. Un agent au regard socratique a relu le tri, avec une question à chaque fois : que fera l'élève avec cette commande la semaine prochaine ?
- **Ce que l'audit a trouvé d'abord : des promesses non tenues.** La Référence donnait des exemples de `less`, que le terminal ne jouait pas. `jq` recopiait son entrée au lieu de l'analyser. La touche `Tab` marchait depuis des mois sans qu'aucune leçon en parle. On répare avant d'ajouter.

## Les cinq lots, une PR chacun

- [x] **Lot 1, lire long et taper moins** : leçon `lecture/less` (`more` sous Windows), touches `Tab` et `↑` dans la leçon `cd`, `tr` dans « Remplacer du texte » et dans la Référence, `jq` pour de vrai.
- [ ] **Lot 2, retrouver et ouvrir** : `grep -r` et `-C`, `Select-String -Context`, `find -mtime`, ouvrir le dossier courant (`open .`, `explorer .`, `xdg-open .`), presse-papiers fidèle, `Get-Member`, `Ctrl+R`.
- [ ] **Lot 3, relier et copier** : `ln -s`, `rsync -n`, `robocopy /L`.
- [ ] **Lot 4, dépanner** : `ipconfig /flushdns`, `traceroute` et `tracert`, `nc -zv` ; `sfc` et `DISM` expliqués, pas simulés.
- [ ] **Lot 5, petits outils** : dans la Référence seulement, `column -t`, `seq`, `paste`, `nl`, `tac`, `shuf`, `type`, `time` et `Measure-Command`, `file` ; JSON (`jq`, `ConvertFrom-Json`) dans le module Données.
- [ ] **Une seule rubrique « Pour aller plus loin »** : `rg`, `fd`, `bat`, `fzf`, `tldr`. Ce sont de bonnes alternatives, mais à installer : on les montre, on ne les simule pas.

Les tâches en arrière-plan et Git ont leur propre chantier. L'aide des commandes PowerShell aussi.

## Choix du lot 1

- **Une leçon entière pour `less`** : un débutant qui ouvre une page de `man` et ne sait pas en sortir ferme la fenêtre. C'est la première vraie frayeur du terminal. La leçon suit `cat`, elle porte `addedLater` : elle ne referme rien à ceux qui ont fini le module.
- **Un exercice qui a besoin de l'outil** : un carnet de 97 lignes, une seule information à trouver, et un dossier à créer avec la réponse. Une autre commande qui trouve la ligne est acceptée à la seconde étape.
- **Le même lecteur que les manuels** : les touches viennent de `less` 590, essayées dans un vrai terminal. `more` sous Windows ne sait que descendre, comme le vrai.
- **`Tab` dans la leçon `cd`, pas dans une leçon à part** : c'est là que l'élève tape son premier chemin.
- **`tr` sans leçon à lui** : un exemple et une fiche suffisent. On dit qu'il laisse les lettres accentuées comme elles sont.
- **`jq` s'installe d'abord** : la leçon `curl` le dit maintenant. Sous Windows, elle ne le propose plus.

## Écarté

- L'administration de bas niveau (`fdisk`, `mkfs`, `dd`, `iptables`…) : dangereux à recopier sur une vraie machine, loin du niveau visé.
- Les commandes abandonnées par leurs auteurs (`telnet`, `rsh`, `finger`…).
- Les commandes propres à macOS dont on ne peut pas vérifier la sortie sans un vrai Mac.
- Les outils d'attaque : le site oriente vers des plateformes faites pour ça (décision du 1er octobre).

## Limites

- `less` et `more` : un seul fichier à la fois, et les options d'affichage rares répondent qu'elles ne sont pas simulées. La recherche porte sur un texte, pas sur un motif.
- `jq` : `.`, un chemin, une liste, `keys`, `length`, `-r` et `-c`. Pour un JSON mal écrit, le vrai donne la ligne et la colonne de l'erreur, pas nous.
- `less fichier &` ouvre la page, comme `man ls &` ici ; un vrai shell met la tâche en pause.
- Les touches de macOS et de Windows n'ont pas été essayées sur ces machines.
