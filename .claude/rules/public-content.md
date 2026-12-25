---
paths:
  - "CHANGELOG*.md"
  - "STORY*.md"
  - "README.md"
  - "docs/ROADMAP.md"
  - "docs/ARCHITECTURE.md"
  - "docs/lti-install.md"
  - "index.html"
  - "public/llms*.txt"
  - "src/app/data/landingContent.ts"
  - "src/app/i18n/landing.ts"
  - "src/app/components/landing/**"
  - "scripts/demo-scenes.json"
---

# Textes publics

- `CHANGELOG.en.md` et `STORY.en.md` suivent le français ligne pour ligne : mêmes lignes, mêmes chiffres, mêmes `code`, mêmes liens, dans la même PR. « Le défi / La décision / L'impact » devient “The challenge / The decision / The impact”. Tests : `src/test/i18n/changelog.test.tsx` et `story.test.tsx`.
- `/changelog` s'adresse aux décideurs et aux enseignants (métriques, livraisons), `/story` à la communauté (débats, décisions humain et IA). De petits ajouts réguliers valent mieux qu'une grande mise à jour.
- Une fonction livrée quitte « En cours ». Une fonction éteinte n'est pas « faite ».
- Une animation ou un GIF ne montre que ce que le vrai terminal affiche. Les GIF du README sont filmés dans l'application : `npm run generate-demo` (scènes dans `scripts/demo-scenes.json`). Dans un conteneur cloud, `DEMO_BROWSER` doit pointer vers Chromium.
- Chiffres et versions gardés par `docLessonCount`, `publicCounters`, `landingTotals` ; GIF par `demoScenes`.
- Statuts gardés par `publicStatus` : une phase a le même état dans le README, `docs/ROADMAP.md` et `docs/ARCHITECTURE.md` ; le statut de Moodle part de la roadmap de l'accueil (`landingContent.ts`). Quand il échoue, corriger les textes, pas le test.
- Contrôle de CI `scripts/check-public-docs.mjs` : une PR `feat` modifie le changelog, l'histoire (français et anglais) et un texte de statut (README, `docs/ROADMAP.md` ou `landingContent.ts`). Si l'un d'eux n'a vraiment rien à dire, l'écrire dans un message de commit, avec la raison : `Changelog: none (raison)`, `Story: none (raison)`, `Roadmap: none (raison)`.
- Aucune donnée personnelle, aucun identifiant interne : ces fichiers sont publics.
