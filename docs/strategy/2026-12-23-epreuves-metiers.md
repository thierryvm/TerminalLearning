# Épreuves de niveau 2 et 3 des parcours métier — 23 décembre 2026

> Objectif : chaque parcours se valide de bout en bout, niveau par niveau, sur un résultat et non sur des leçons cochées.
>
> **Statut :** niveau 1 commun en ligne depuis le 20 décembre. Niveau 2 écrit pour les 8 parcours. Niveau 3 écrit pour 7 parcours ; Admin suit avec son module.

## Ce qu'une épreuve doit respecter

- **Un cas de travail, pas un quiz.** Un export à vérifier, un poste qui rame, un studio à ranger, un TP à préparer.
- **La consigne dit le résultat, jamais la commande.** Toute façon correcte d'y arriver est acceptée, sur les trois systèmes.
- **Des données tirées au hasard** pour chaque élève et chaque essai. Recopier la réponse d'un autre donne un autre résultat. Un script assez général réussit partout, et peut alors être recopié : c'est une limite connue (voir « Risque résiduel »).
- **La note porte sur l'état final**, dans n'importe quel ordre. Le serveur rejoue les commandes avant de certifier.
- **Des aides progressives** : la leçon à revoir, puis une piste sans la commande.
- **Seules des compétences déjà enseignées** sont évaluées. Une compétence qui ne laisse aucune trace (lire l'aide d'une commande, choisir de ne pas être administrateur) est signalée comme non évaluée.

## Ordre des livraisons

| Lot | Contenu | Systèmes |
| --- | --- | --- |
| 1 | Niveau 2 : Data, Créatifs, Support, Enseignants (33 tâches) | Linux, macOS, Windows |
| 2 | Niveau 2 : Développeur, Admin système, Cybersécurité, Hacking éthique (47 tâches) | Trois systèmes pour Développeur ; Linux pour les autres, le métier se pratique sur un serveur |
| 3 | Niveau 3 : Data, Créatifs, Enseignants, Développeur, Cybersécurité, Hacking éthique (50 tâches) | Trois systèmes, sauf Cybersécurité et Hacking éthique : Linux |
| 4 | Niveau 3 : Support (7 tâches), avec le module « Dépanner un poste » | Trois systèmes |
| 5 | Niveau 3 : Admin système (11 tâches), avec le module « Administrer un système » | Linux : on y répare un serveur |

## Comment les épreuves ont été vérifiées

1. Les solutions types ont été jouées dans de vrais shells (GNU bash, zsh, PowerShell 7 sous Linux), puis comparées au simulateur.
2. Deux relecteurs ont tapé leurs propres réponses, sans connaître les solutions. Ils ont trouvé des bonnes réponses refusées, surtout en PowerShell, et de mauvaises réponses acceptées (une archive au mauvais format, des fichiers temporaires déplacés au lieu d'être supprimés). Chaque cas est devenu un test (`src/test/examsAnswers.test.ts`).
3. Le terminal a gagné au passage `tr`, `basename`, `dirname`, `pgrep`, `pidof`, `ps -ef`, `ps -o` et les propriétés d'objets PowerShell courants (`(Get-Process x).Id`).

Pour le lot 2, un relecteur a tapé environ 420 commandes. Il a trouvé une bonne réponse que Git simulé ignorait (`git commit -m "…" fichier`), un conseil de Git qui ne menait nulle part (`git config pull.rebase false`), un `PATH` corrigé qui ne lançait toujours pas le programme, et une sauvegarde simplement renommée que l'épreuve croyait dépubliée. Ses cas sont dans `src/test/examsServerAnswers.test.ts`. Le terminal connaît maintenant `sha256sum -c`, `git -C`, `git stash show`, `ps -u` et `Invoke-RestMethod`.

Pour le lot 3, deux relecteurs ont tapé leurs propres réponses. Les défauts trouvés, puis corrigés : des bonnes réponses refusées (`chmod 744`, `pkill -u`, un `git push --force-with-lease` après une erreur), et des triches acceptées (une preuve écrite à la main, un pare-feu qui ouvrait d'autres ports, un workflow GitHub désactivé). Deux audits de sécurité ont ensuite chronométré la correction sur des fichiers fabriqués pour la ralentir ; chaque cas trouvé a une limite et un test de durée.

Pour le lot 5, un relecteur a tapé environ 650 réponses. Trois exemples : un compte expiré (`usermod -e`) compte maintenant comme un compte fermé, `nginx -t` refuse un réglage en double ou mal écrit, et un service SSH arrêté ne passe plus pour un service sécurisé. Ses cas sont dans `src/test/systemeReviewed.test.ts` et `src/test/examsLevel3Answers.test.ts`.

## Décisions

| Retenu | Raison |
| --- | --- |
| Une seule migration (051) pour toutes les épreuves à venir | La base contrôle la forme du nom ; le serveur seul connaît la liste et signe |
| Le choix du système forcé pour les métiers du serveur | Une épreuve d'administration Linux jouée en PowerShell ne prouverait rien |
| Au niveau 3, le script de l'élève est lancé sur des fichiers inédits | Sinon, un script qui affiche la réponse du jour suffirait |
| La structure du cas est tirée au hasard (sens du conflit, façon d'entrer, porte ouverte) | Une même liste de commandes ne passe plus tous les tirages |

| Écarté | Raison |
| --- | --- |
| Simuler tout ce que le relecteur a essayé (`openssl`, `nmap`, `perl`…) | Une autre voie existe à chaque fois, et le terminal dit clairement ce qu'il ne simule pas |
| Une limite de temps | Elle mesure le stress, pas la compétence |
| Exiger toutes les leçons avant l'épreuve | Celui qui sait déjà doit pouvoir le prouver tout de suite |

## Risque résiduel

L'élève peut se faire aider, ou recopier un script général qui résout tous les tirages (vérifié : une même liste de commandes a réussi trois épreuves sur 300 comptes fictifs). Au niveau 3, la structure du cas change aussi, ce qui rend cette recopie plus difficile, pas impossible : le tirage dépend du compte et du numéro de l'essai, et le code est public. L'attestation dit qu'un cas a été réussi avec ce compte ; elle ne prouve pas l'identité et ne garantit pas un emploi.
