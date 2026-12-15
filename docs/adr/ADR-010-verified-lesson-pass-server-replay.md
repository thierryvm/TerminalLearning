# ADR-010 — Réussite vérifiée : le serveur rejoue l'exercice

**Date** : 15 décembre 2026
**Statut** : Accepté. Brique 1, le rejeu, est livrée par la PR de ce document. Les briques 2 à 4 restent à faire.
**Décideurs** : Thierry, qui a délégué la feuille de route de l'espace enseignement le 13/12 et donné carte blanche le 14/12, et Claude.

## Contexte

Une leçon est cochée quand le navigateur de l'élève dit que l'exercice est réussi. Le client écrit lui-même la ligne `progress` (upsert, RLS « own rows »). N'importe quel élève connecté peut donc cocher toutes les leçons avec un appel à l'API, sans taper une commande. Pour le suivi formatif, c'est acceptable. Pour une note ou une attestation, ça ne l'est pas : Thierry veut que l'enseignant puisse « coter » le travail, et que les « petits malins » ne puissent pas tricher (13/12).

Le fil des parcours métier prévoit aussi des épreuves notées sur leur résultat. Elles ont le même besoin.

## Décision

Le serveur rejoue l'exercice à partir des commandes que l'élève a tapées. Il ne se contente pas de croire le navigateur.

1. **Rejeu (brique 1, livrée)** : `src/lib/verify/replayExercise.ts`, une fonction pure et synchrone.
   - Elle part du terminal de la leçon, comme LessonPage : `createInitialState()`, puis le `setup` de l'exercice.
   - Elle tape chaque commande dans le vrai moteur (`processCommand`) et fait avancer l'exercice avec `progressExercise`, la fonction de la page.
   - L'exercice est validé seulement si ce rejeu le termine.
   - Interface :
     - `replayLesson({ lessonKey, env, commands })` pour une leçon du curriculum, avec une clé au format de `progress.lesson_id` ;
     - `replayExercise(exercise, env, commands)` pour n'importe quel exercice, une épreuve par exemple.
   - Résultat : `{ ok: true, completedAt, commandsRun }` ou `{ ok: false, reason, commandsRun }`.
2. **Point d'entrée (brique 2)** : `api/verify-lesson`.
   - Il vérifie le JWT Supabase de l'élève, limite le débit, borne la taille du corps, puis appelle `replayLesson`.
   - Si l'exercice est réussi, il écrit `verified_at` sur la ligne `progress` avec la clé service.
   - Une migration ajoute `progress.verified_at`. Une garde empêche le client de l'écrire : seul le serveur le pose.
   - Le client envoie la transcription quand l'exercice est réussi, en plus de l'upsert actuel.
3. **Vue enseignant (brique 3)** : la page de classe distingue « réussie » de « réussie et vérifiée ». Le mode évaluation ne compte que les réussites vérifiées et en tire une note par parcours ou par module.
4. **Attestation (brique 4)** : un PDF signé côté serveur, vérifiable par un lien, à partir des réussites vérifiées.

## Garde-fous du rejeu

- **Entrée bornée** : 200 commandes au plus, de 500 caractères chacune. Une clé de leçon mal formée ou inconnue est refusée avant toute exécution.
- **Travail borné** : une commande peut grossir les fichiers (`cat a a a > b`). Le rejeu s'arrête dès que l'état du terminal sérialisé dépasse 512 Ko. Le test garantit moins de 5 s même pour une transcription hostile.
- **Pas d'oracle** : un rejeu refusé dit seulement que l'exercice n'est pas réussi, jamais ce qui manque. Le point d'entrée ne devra pas servir à tester des réponses gratuitement, d'où la limite de débit de la brique 2.

## Limites connues

- **Hashs Git** : ils dépendent de l'horloge et du hasard. Une commande qui tape un hash vu à l'écran (`git checkout 3f2a1b9`) désigne un autre commit au rejeu. Aucune leçon n'en a besoin (`HEAD~1` et les noms de branche suffisent). Une telle réussite reste « déclarée », jamais « vérifiée ».
- **Ce que le rejeu prouve** : quelqu'un a tapé, depuis ce compte, une suite de commandes qui réussit l'exercice. Il ne prouve pas que c'est l'élève qui a réfléchi. Une solution recopiée passe. Pour l'évaluation, l'épreuve sans indice sur des données aléatoires (fil des parcours métier) complétera ce rejeu.

## Alternatives écartées

- **Vérifier dans Postgres** : impossible, le moteur est en TypeScript.
- **Signer la réussite côté client** : la clé serait dans le navigateur, donc à la portée de n'importe qui.
- **Ne garder que les épreuves** : les leçons resteraient falsifiables, alors qu'elles sont la base du suivi de classe.
