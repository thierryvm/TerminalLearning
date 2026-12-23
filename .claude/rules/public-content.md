---
paths:
  - "CHANGELOG*.md"
  - "STORY*.md"
  - "README.md"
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
- Aucune donnée personnelle, aucun identifiant interne : ces fichiers sont publics.
