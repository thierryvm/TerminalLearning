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

## Reste

- Lot 2 : parcours « Hacking éthique » et « Cybersécurité » en entier, épreuves comprises, avec la mission anti-piratage.
- Ensuite le reste de l'application, sous Linux, Windows et macOS. macOS est simulé : rien n'est vérifié sur un vrai Mac.
- `tasklist /FI` ignore son filtre dans le simulateur.
