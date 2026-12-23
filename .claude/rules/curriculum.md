---
paths:
  - "src/app/data/**"
  - "src/app/i18n/lessons/**"
  - "src/test/lesson*"
  - "src/test/terminalEngine.test.ts"
---

# Leçons, exercices et moteur du terminal

Suivre `docs/processes/curriculum-delivery-checklist.md` pour toute commande, leçon ou module : captures dans un vrai shell, trois environnements, page Référence, compteurs publics, preview, production.

## Exercices

- La consigne dit le résultat à atteindre, l'indice donne une piste. Ni l'une ni l'autre ne contient la commande. La théorie montre tout ce qu'il faut, avec un autre exemple (test `lessonPedagogy`).
- Un autre chemin juste vers le résultat est accepté ; une réponse fausse ou dangereuse est refusée.
- Exercice en étapes : aucune impasse. Une étape d'observation passe dès que l'élève observe, une étape d'action passe aussi quand son effet est déjà là, et toute impasse restante a un `warn` qui dit quoi faire. La relecture de code essaie les étapes dans le désordre.

## Langues et systèmes

- Tout nouveau contenu est livré en français et en anglais dans la même PR. La version anglaise est la même page, traduite, jamais une page recréée.
- Linux, macOS et Windows sont traités tous les trois. Pas de commande Unix montrée à un élève Windows : `contentByEnv`, `labelByEnv`.

## Fidélité

- Un attendu de test vient du vrai shell, jamais de la sortie du moteur. Cela vaut aussi pour `steps`, `warn`, `restart` et `successMessage` quand ils décrivent le shell. Vérificateur : `terminal-fidelity-auditor`.
- Les cliquets `KNOWN_THEORY_GAPS`, `BASH_SHOWN_ON_WINDOWS_MAX` (`src/test/lessonTheoryGaps.ts`) et `KNOWN_DESYNCS` (`lessonFidelity.test.ts`) ne peuvent que baisser. Après une correction : `npm run theory:gaps`. L'option `--allow-new` est réservée à un correctif déjà planifié.
- Les compteurs publics vivent dans `src/app/data/landingContent.ts`, gardés par `publicCounters.test.ts`.

## Parcours métier

- Avant de créer ou de compléter un parcours, le comparer à au moins deux formations publiées pour le même métier (certification, titre professionnel, cursus reconnu). Lire leur programme, pas un résumé, et noter la source et la date dans `docs/strategy/2026-12-23-parcours-et-formations.md`.
- Classer chaque écart : à enseigner ici, à confier à une ressource externe, ou à écarter. Dire pourquoi.
- Ne jamais écrire qu'un parcours suffit pour exercer un métier. Refaire la comparaison au moins une fois par an.
