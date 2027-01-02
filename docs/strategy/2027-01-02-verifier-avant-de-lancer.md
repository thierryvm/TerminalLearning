# Vérifier avant de lancer : un petit module, tôt dans le parcours

> 2 janvier 2027. Étude du 28 décembre 2026, étapes 1 et 2 validées par Thierry le même jour.

## Le constat

Six leçons du module sur l'IA apprenaient déjà à contrôler une réponse, mais au niveau 5, derrière Git et GitHub. Un parcours métier sur huit les citait. Or le débutant a souvent une IA ou un forum ouvert à côté du terminal, dès le premier jour.

## Ce qui est fait

- **Un module `verifier`, niveau 2**, ouvert par `redirection`. Il n'est le prérequis d'aucun autre : rien ne se reverrouille.
- **Trois questions**, une par leçon nouvelle : que touche-t-elle (`effacer-large`) ? que va-t-on perdre (`ecraser`) ? d'où vient-elle (`commande-a-coller`) ?
- **Dans chaque exercice, une proposition fausse et une juste.** La juste doit être acceptée et lancée : se méfier de tout n'apprend rien. L'élève agit dans le terminal, il ne coche pas oui ou non.
- **Trois leçons déplacées** depuis `ia-dev` (`capacites`, `limites`, `valider`), réécrites en mots simples. Mêmes identifiants, `movedLessons.ts` garde la réussite, `vercel.json` redirige les anciennes adresses.
- **Les huit parcours métier** passent par les six leçons.

La compétence visée est « lire une commande avant de la lancer », quelle que soit la source. Le site ne promet pas de savoir arrêter une IA dangereuse.

## Écarté, et pourquoi

- Un volet IA dans chaque module : beaucoup d'entretien, et un piège que l'on devine au bout du troisième.
- Ajouter ces exercices aux leçons `rm` et `redirection-sortie` : elles présentent la commande pour la première fois. Contrôler la proposition de quelqu'un d'autre vient après.
- Jouer pour de vrai `curl … | bash` : le terminal dit ce qui se serait passé, et rien ne sort de la page.

## La suite, sous condition

L'étape 3 (`chmod`, scripts, Git, un cas par métier) n'est pas validée. Elle attend l'essai de 6 à 8 vrais débutants : trouvent-ils la proposition fausse sans rejeter la juste ?

## À savoir

Un devoir « parcours » déjà terminé à 100 % redevient incomplet : il compte toutes les leçons du parcours, et il y en a de nouvelles. Rien de ce que l'élève a réussi n'est perdu.

## Limite connue

Dans le simulateur, `rm -i` avec un joker ne pose pas la question fichier par fichier : la leçon ne l'enseigne donc pas.

Dans l'espace admin, une leçon déplacée compte deux fois pour un élève qui l'avait réussie avant le 2 janvier : une ligne sous l'ancienne adresse, une sous la nouvelle. Même effet que pour les leçons déplacées le 22 décembre. Seules ces statistiques internes sont touchées, ni la progression ni les notes. À corriger dans une prochaine migration (`admin_platform_stats`).
