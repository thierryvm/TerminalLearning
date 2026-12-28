# Audit « élève qui ne connaît rien » — 26 décembre 2026

Demande de Thierry : tester les leçons sans tricher avec ce que l'IA sait déjà, et coller au plus près du réel.

## Méthode

- Un élève (Claude Sonnet 5.6) ne voit que le texte de l'écran, dans un vrai navigateur. Pour chaque commande, il cite la phrase du cours qui la justifie ; les citations sont vérifiées.
- « Réussi seul » ne prouve rien : le modèle connaît le terminal. Les défauts sortent en rejouant ses parcours avec des erreurs et des gestes de débutant.
- Un vrai débutant humain reste le meilleur test.

## Lot 1 : navigation, fichiers, lecture (Linux et Windows)

Douze défauts confirmés et corrigés, plus deux exercices rendus réalistes (`ls -la`, « Anatomie d'une commande »).

## Décisions

- `rm -i` et `Remove-Item -Confirm` posent la question à l'écran, pour des fichiers nommés sur une ligne seule. Avec `-r` ou dans un script, le moteur supprime et le dit.
- Une demande d'aide (`help mkdir`) n'est pas un usage de la commande : la leçon 1 ne la rappelle donc plus, ce qui donnait la réponse.
- `netstat` : dit dans la théorie des ports, sans le présenter comme un détecteur de piratage. Simulé sous Windows seulement ; sous Linux (absent d'office) et macOS, le terminal renvoie vers `ss` ou `lsof`.
- L'exercice « programme qui parle vers l'extérieur » est traité avec la mission anti-piratage, pas ici.

## Lot 2 : parcours « Cybersécurité » et « Hacking éthique »

Leçons sous Linux, Windows et macOS (celles dont le texte diffère de Linux), puis les cinq épreuves sur les trois systèmes. Aucun élève bloqué dans les leçons ; sous Windows, l'élève n'a trouvé ni dans le cours ni dans l'aide de quoi faire dix des cinquante-deux tâches d'épreuve.

- `Set-ExecutionPolicy` sans `-Scope` est refusé, comme sur un PC sans droits d'administrateur (message repris de PowerShell 7, pas rejoué sur un vrai Windows).
- Durcissement SSH : pas d'étape de rechargement ajoutée (macOS et Windows n'en ont pas besoin) ; le message de fin le dit sous Linux.
- Le site des épreuves de hacking reste `boulangerie.example`, désormais annoncé comme le site d'essai du client, compris dans l'autorisation.
- `redis`, `redis-ser` et `redis-server` sont acceptés : `lsof` coupe le nom.
- Épreuves de serveur : les liens « Revoir » ouvrent la leçon en version Linux (`?env=linux`, pour cet onglet seulement, sans toucher au réglage enregistré). Un module « passerelle Linux » pour les élèves Windows est écarté : la leçon Linux existe déjà.
- Les manuels complets (`chmod`, `sed`, cmdlets sans page) restent au chantier de l'aide (`2026-12-26-aide-complete.md`) ; seuls des résumés courts ont été complétés ici.
- Toute commande demandée par un exercice répond à `help` (`data/commands/lessonHelp.ts`, gardé par `lessonHelp.test.ts`). Aucun exemple de ces pages n'est la réponse d'un exercice.
- Boutons qui ouvrent une leçon (26/12, Thierry) : 134 leçons × 3 systèmes, ordinateur, 390 px et anglais, puis « Revoir », « Suivant » et le tableau de bord, sur une copie de production locale : aucune page cassée. Attention : un robot qui bloque l'adresse `sentry` bloque aussi un fichier du site et ne lit plus que les pages pré-rendues.
- Passe clavier au navigateur (Tab, flèches, coller, Ctrl+C) sur quelques commandes : rien trouvé.

## Reste

- Les leçons macOS dont le texte est identique à Linux.
- Sous Windows, `Where-Object` ne filtre pas la sortie de `Group-Object` dans le simulateur.
- Les commandes qui n'ont qu'une aide courte (`data/commands/lessonHelp.ts`) attendent leur manuel complet.
- « Connexions » et « Force brute » (Windows) racontent la même intrusion de deux façons (bureau à distance, puis SSH) : les journaux sont à redessiner.
- Le journal de l'épreuve cybersécurité niveau 3 n'a aucune ligne « invalid user » : un script qui lit la 11e colonne passe.
- Ensuite le reste de l'application, sous Linux, Windows et macOS. macOS est simulé : rien n'est vérifié sur un vrai Mac.
- `tasklist /FI` ignore son filtre dans le simulateur.

## Lot 3 (28 décembre) : macOS (navigation, fichiers) et Windows (« Dépanner », « Administrer »)

28 leçons, aucune bloquante. Les 138 leçons ont été résolues en 390 px sur les trois systèmes avec les réponses de référence : aucun débordement, aucune erreur de console.

- `mission-fichiers` : un fichier renommé est reconnu à son contenu, et la mission dit comment le reprendre au lieu d'imposer « Réinitialiser ».
- `arborescence` supprime un dossier `temporaire` créé pour elle. Un vrai Mac protège `Downloads` contre la suppression (non vérifié sur un Mac), et le supprimer est un mauvais geste partout.
- `nano`, `vim` : un point en trop à la fin de la ligne est signalé, pas accepté (dans un fichier de réglages, il change la valeur).
- Windows, comptes : le message de fin ne promet plus qu'Inès peut ouvrir une session sans le groupe `Users`. Pas d'étape ajoutée à l'exercice.
- Laissés : la longueur de `help`, les touches `~` et `|` d'un clavier Mac français (aucune combinaison non vérifiée dans une leçon), les services sans commande pour leur journal.
- À corriger à part, avec un vrai PowerShell : le simulateur accepte `mkdir a b` sous Windows.

## Lot 4 (28 décembre) : Linux (variables, `chown`, redirection, scripts, processus)

14 leçons : 13 réussies seul, 1 avec l'indice (`mission-variables`, étape 5 : `>>` jamais montré).

- Corrigés : `>>` et `Add-Content` montrés, rôle d'`export`, mot de passe `sudo` (rien à l'écran, ou des étoiles sur les Ubuntu récents avec `sudo-rs`), ligne `#!`, `exit 0`, jargon de `tee`, `paie.csv`, identifiant de `node` entre `top` et `ps`, temps processeur de la mission « La machine qui rame ».
- Écarté : expliquer `>` à nouveau dans la leçon sur les scripts au-delà d'un commentaire. Le module « Redirection » est un prérequis.
- Reste : faire pratiquer l'arrière-plan (`&`, `jobs`, `kill %1`), que le moteur ne joue pas. `top` reste une image fixe, et la leçon le dit.

## Lot 5 (28 décembre) : Windows (personnaliser, réseau, données, Git)

14 leçons jamais jouées : 12 réussies seul, 1 avec une aide, 1 avec l'indice (`donnees/python`), aucune bloquée.

- Corrigés : le message « Le montant devient un nombre » affiché sur un programme cassé, les crochets dans `-replace` et `sed`, « dépôt » et « commit », le jargon de `ping`, la première connexion de `scp`, « en-têtes », le `$` recopié d'un exemple, la sortie inventée d'`Invoke-WebRequest -OutFile`.
- Laissés : `. $PROFILE` annonce « loaded » alors qu'un vrai shell se tait. C'est un retour voulu du simulateur, qui n'a sinon rien à montrer. La leçon Git « annuler » demande de fabriquer l'erreur exprès.
- À vérifier sur un vrai Windows PowerShell 5.1 : relire et réécrire un fichier accentué avec `Get-Content` / `Set-Content`.

## Lot 6 (28 décembre) : macOS simulé (Git, puis GitHub et collaboration)

13 leçons jamais jouées : 11 réussies seul, 1 avec l'aide, 1 avec l'indice (`git-branch`), aucune bloquée.

- Corrigés : revenir sur une branche (`git switch main`, leçon et aide), message « placez-vous sur main » quand on y est, essais comptés à tort sur une étape à plusieurs commandes, compte et dépôt GitHub à créer, vocabulaire de GitHub Actions, `HEAD` dans un conflit, `code index.html` (absent), « Ouvrez index.html » qui poussait vers `open`, et des astérisques affichés tels quels dans quatre leçons.
- Reste, plus gros : la leçon Pull Request s'arrête au push (aucune PR ouverte, relue ou fusionnée) ; `git log --graph` n'est pas dessiné pour un historique qui se sépare ; la mission des conflits ne force jamais à corriger le fichier à la main.

## Lot 7 (28 décembre) : Linux (« L'IA comme outil dev »)

12 leçons jamais jouées : 12 réussies seul. « Réussi seul » surestime un débutant, qui doit transposer chaque exemple.

- Corrigés : dossier devant le nom dans les exemples, `>>` avec `echo`, consignes des demandes (langage, fonction à garder), exemples à lire signalés, `.env`, `rm -rf`, `$HOME`, `ls` avant de choisir un modèle, « publier » remplacé par « entrer dans `main` », deux messages de réussite, `ai-help` annoncé comme propre au site, installation de Claude Code (npm fonctionne toujours, la documentation propose aussi son installateur).
- Laissés : les sigles des exemples avancés (signalés), les messages de Git en anglais (comme le vrai), l'absence de modèle « bureautique » (contenu à ajouter, pas une correction).

## Lot 8 (28 décembre) : Windows (variables, droits, redirection, scripts, processus)

14 leçons : 11 réussies seul, 1 avec l'aide, 1 avec l'indice, 1 avec la réponse, aucune bloquée. Le banc n'ouvre pas les « rappels » des missions : `2>` et `$args[0]`, signalés introuvables, y sont.

- Corrigés : les messages de réussite de `chown`, de la mission des droits et de la mission des scripts.
- Restes : `top` demande cinq processus sur une machine qui en a trois, des titres Linux (`.bashrc`, « Scripts bash », « bg, fg et & ») s'affichent sous Windows.


## Lot 9 (28 décembre) : Linux (personnaliser, réseau, données, git)

14 leçons déjà jouées sous Windows : 14 réussies seul, aucune bloquée. « Réussi seul » surestime un débutant.

- Corrigés : un second `sed -i.bak` qui écrasait la sauvegarde d'origine et validait quand même, `ping` sans `-c` qui s'arrête seul sans le dire, `scp` qui ne demande ni confirmation ni mot de passe, les deux adresses de la mission réseau et le droit d'écrire dans `/var/www`, « dépôt » et « branche » avant le module Git, `HEAD`, les réglages déjà présents dans `git config --list`, la copie du fichier de configuration avant l'invite.
- Restes : `git reset` n'est pas pratiqué dans l'exercice ; la ligne `PS1` en couleur reste longue à assembler.

## Lot 10 (28 décembre) : macOS simulé (variables, droits, redirection, scripts, processus)

14 leçons : 10 réussies seul, 2 avec l'aide, 1 avec l'indice, 1 avec la réponse, aucune bloquée.

- Corrigés : l'invite de `sudo` (`Password:`), la ligne mémoire de `top`, la ligne de titres après un tri, les consignes sur le fichier de réglages de zsh et sur le script d'une seule commande.
- Écartés : `$?`, `$1`, `2>` et `killall` « introuvables » sont dans les rappels des missions, que le banc n'ouvrait pas. Le banc les ouvre maintenant (`click rappels`).
- Restes : `ps` garde des détails de Linux en macOS (`pts/0`, `/sbin/init`), à comparer avec un vrai Mac.

## Lot 11 (28 décembre) : macOS simulé (personnaliser, réseau, données)

14 leçons réussies seul.

- Corrigés : « API », « JSON », `GET` et `POST` dits dans la leçon `curl`, le `\` en fin de ligne, `ssh-keygen -C`, les options de `sort` dans « Calculer », `wget` absent d'un vrai Mac, un chemin après `wget -O`, la consigne du signe derrière la branche Git et le titre de son exemple, la ligne des temps de `ping` en macOS.
- Écartés : `source` qui annonce la relecture (choix du simulateur : un vrai shell n'affiche rien, l'élève a besoin du retour) ; une étape de plus à la mission réseau (la leçon reste à cinq étapes) ; l'adresse d'exemple d'`example.com`.
- Restes : `scp -r` vers `/var/www` crée un sous-dossier sur un vrai serveur, et affiche chaque fichier.

## Lot 12 (28 décembre) : macOS simulé (lecture, dépannage)

13 leçons réussies seul.

- Corrigés : le service d'impression tombé affiche `- 1` et plus `- 0` à la mission « Dépanner » ; la fiche du poste ne dit plus « à jour » ; la leçon réseau dit lire la réponse de `ping` et l'arrêter avec `-c 4` ; les numéros et `---` de `diff` ; les rappels `sudo` et `ps` sous macOS ; la méthode de la mission ne demande plus le redémarrage automatique sous macOS.
- Écartés : des chemins complets dans les consignes de `diff` (la consigne générale dit déjà `Documents`, et se tromper de dossier s'apprend) ; `Password:` déjà enseigné à la leçon `sudo`.
- Le banc d'essai n'ouvrait pas encore les « rappels » : corrigé et vérifié après le lot 11.

## Lot 13 (28 décembre) : macOS simulé (journaux, sécurité réseau)

13 leçons réussies, dont 2 avec l'aide du terminal.

- Corrigés : la sauvegarde à choisir est « d'avant la modification » (et non la visite) ; le mot `from` devant l'adresse dans un journal SSH ; `(LISTEN)` dit dans la leçon des ports ; la phrase du mode furtif du pare-feu ; l'heure d'exemple de la mission n'est plus celle d'une vraie connexion.
- Écartés : des rappels `ls` et `cat` (enseignés au premier module) ; retirer le paragraphe `awk` (utile au-delà de l'exercice) ; l'explication de `Password:` (leçon `sudo`).

## Lot 14 (28 décembre) : macOS simulé (administrer, avec nano et vim)

6 leçons réussies seul.

- Corrigés : les demandes de mot de passe de la création d'un compte sont dites ; les comptes système sans `_` sont cités ; le retour arrière dans nano et les flèches dans vim ; le refus d'accès après « Prouvez-le » est annoncé.
- Écartés : « Café offert. » avec le point (le message du terminal l'explique) ; des prénoms différents entre la leçon des comptes et la mission.

## Lot 15 (28 décembre) : Linux (GitHub et collaboration)

8 leçons réussies seul.

- Corrigés : l'inversion de `ours` et `theirs` pendant un rebase ; ce que `git branch -D` force ; `pull` qui n'intègre pas quand les historiques divergent ; la lecture de `HEAD..origin/main`.
- Écartés pour l'instant, trop gros : une Pull Request ouverte et fusionnée à l'écran, un push refusé à pratiquer, le contenu de `ci.yml` montré pendant l'exercice.

## Lot 16 (28 décembre) : Windows (GitHub et collaboration)

8 leçons réussies seul.

- Corrigés : `New-Item` annoncé bavard alors que ce terminal reste muet ; un `git branch -d` qui réussit est maintenant montré ; `--theirs` abandonne l'autre version ; SSH sans clé sur une vraie machine ; `-q` et « Fast-forward » expliqués ; le message final dit d'où vient `bash script.sh`.
- Restent les mêmes gros manques qu'au lot 15 : Pull Request à l'écran, conflit corrigé à la main, push refusé vécu, `git clone` pratiqué.

## Lot 17 (28 décembre) : Windows (L'IA comme outil de dev)

12 leçons réussies, 11 seul et 1 avec l'aide du terminal.

- Corrigés : `Where-Object`, `$_`, `-notmatch` et `Measure-Object -Line` expliqués ; le titre modifié par l'agent est bien la ligne `<h1>` ; les cinq étapes du cycle complet s'affichent aussi sous Windows ; « un modèle de demande par métier » ne le promettait pas pour tous.
- Écartés : masquer les consignes des étapes à venir (choix d'affichage de l'application), définir tout le jargon d'un coup.

## Lot 18 (28 décembre) : macOS simulé (L'IA comme outil de dev)

12 leçons réussies seul. Toutes les leçons des trois systèmes ont maintenant été jouées.

- Corrigés : sur Mac, la leçon envoie vers `man sort` et non `sort --help` ; « comptez-les vous-même » demande bien de faire compter le terminal ; « prompt » est défini ; `-f`, `*` et `#!/bin/bash` sont expliqués.
- Écartés : dire le prix et l'adresse des IA (change trop vite), masquer les étapes à venir (choix d'affichage de l'application).
