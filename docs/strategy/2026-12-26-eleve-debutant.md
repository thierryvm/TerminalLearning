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
