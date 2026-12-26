# Ajouter une leçon ne referme pas les modules suivants

> Décision du 26 décembre 2026. Règle de Thierry, 21 décembre : ce qui a été déverrouillé une fois le reste.

## Le problème

Un module s'ouvre quand toutes les leçons des modules qu'il demande sont faites. Une leçon ajoutée à un module déjà fini le rendait incomplet, et les modules suivants où l'élève n'était pas encore entré se refermaient.

## La décision

Une leçon ajoutée après coup porte `addedLater: true` dans le curriculum. Elle s'affiche « à faire » et le module n'est plus affiché comme terminé, mais elle ne compte pas pour ouvrir les modules suivants (`isModuleEarned`, `src/app/lib/progressSync.ts`).

La progression enregistrée ne change pas, ni sur l'appareil ni dans le compte. Aucune migration.

Un test rejoue la progression d'un élève qui avait fini chaque module tel qu'il est sorti (`src/test/unlocking.test.ts`). Une leçon ajoutée sans la marque, ou un module demandé en plus, le fait échouer.

Sur l'aperçu d'un module encore fermé, « Reprendre le parcours guidé » mène d'abord à une leçon qui ouvre la suite, pas à une leçon ajoutée dans un module déjà fini.

## Écarté

- **Comparer les dates.** Le compte garde le jour de chaque réussite, pas l'appareil d'un élève sans compte. Un élève sans compte resterait bloqué.
- **Enregistrer la liste des modules ouverts.** Elle n'existe pas pour les élèves qui ne sont pas revenus avant l'ajout, et il faudrait la faire suivre d'un appareil à l'autre.

## Limite acceptée

Un nouvel élève peut lui aussi ouvrir le module suivant sans avoir fait la leçon ajoutée. Elle reste « à faire » dans son module. Pour limiter l'effet, une leçon ajoutée ne se place jamais en dernier.

Les leçons ajoutées avant cette date ne sont pas marquées : par exemple les missions de fin de module, `sort`, `uniq`, `cut` et `diff` dans Lecture, ou trois leçons dans Fichiers. Un élève qui avait fini un de ces modules avant l'ajout, sans entrer dans le suivant, doit donc faire ces leçons, ou choisir l'accès libre. Les marquer ouvrirait à tous les nouveaux le module suivant avant la mission.
