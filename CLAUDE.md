<!-- Entretien (ce commentaire n'est pas envoyé à Claude) : viser 150 lignes, jamais plus de 200.
     N'écrire ici que ce qui sert à CHAQUE session et que le code ne dit pas.
     Règle liée à des fichiers précis : .claude/rules/ (chargée quand Claude lit ces fichiers).
     Procédure en plusieurs étapes : docs/processes/. Historique : CHANGELOG.md, docs/plan.md, SECURITY.md.
     Gardé par src/test/claudeMd.test.ts. -->

# Terminal Learning

Application gratuite et open source pour apprendre le terminal, de zéro au niveau intermédiaire. Ce fichier a priorité sur le CLAUDE.md global.

- Site : https://terminallearning.dev, déployé par Vercel à chaque merge sur `main`.
- Stack : Vite 8, React 19, React Router v8, Tailwind CSS v4, shadcn/ui, TypeScript strict, Supabase (projet `jdnukbpkjyyyjpuwgxhv`), Vitest, Playwright.
- État du projet : lignes 1 à 5 de `docs/plan.md` et `docs/ROADMAP.md`. Livraisons : `CHANGELOG.md`.
- Chantier en cours : phase 5d, [`docs/strategy/2026-10-01-bases-vers-intermediaire.md`](docs/strategy/2026-10-01-bases-vers-intermediaire.md). Les outils de métier ne sont pas simulés : on oriente vers des labos externes.

## Commandes

```bash
npm ci --legacy-peer-deps            # même commande que la CI et Vercel
npm run type-check && npm run lint && npm run test && npm run build   # les contrôles de la CI
npx vitest run src/test/<fichier>    # un seul fichier de tests
npm run test:e2e:chromium -- --trace off
node docker/stack.mjs up             # copie complète du site avec sa base et 8 comptes de test (docker/README.md)
```

`npm run build` régénère `public/sitemap.xml` : `git checkout -- public/sitemap.xml` avant de committer.

## Honnêteté

- Ne rien inventer : fichier, API, numéro de PR, métrique, résultat de test, statut de CI. Dire « je suppose » ou « j'ai vérifié », et aller chercher la preuve.
- N'annoncer « fait », « vert » ou « mergé » qu'avec la preuve sous les yeux (sortie de commande, code HTTP, run de CI).
- Ne jamais maquiller un échec : pas de `.only`, de `.skip`, de mock ni de valeur en dur pour faire passer un test. Un résultat incomplet et honnête vaut mieux qu'un faux résultat complet.
- Ces règles valent aussi pour les sous-agents.

## Décider

- Une idée de Thierry est une suggestion à examiner, sauf quand il donne un ordre clair. Avant de la réaliser, la soumettre à un agent au regard socratique (utilité pour l'élève, coût, entretien, cohérence avec le site), puis trancher et mettre en place ce qui est pertinent.
- Lui dire en une phrase ce qui est écarté et pourquoi. Noter la décision dans `docs/strategy/`.

## Secrets

- Aucun mot de passe, clé ou jeton en clair, nulle part : code, migration SQL, script, commentaire, documentation. Le dépôt est public et l'historique git est permanent.
- Utiliser `.env.local` (ignoré par git) ou `${{ secrets.NOM }}`. Ne jamais lire `.secrets/` ni afficher la valeur d'une variable secrète.
- Avant tout merge, chercher `password`, `secret`, `token`, `key`, `sk-` dans `git diff origin/main...HEAD` : aucune valeur réelle.
- Jamais `curl -I` sur une URL Vercel protégée : le `Set-Cookie` contient le jeton de contournement. Commande sûre et conduite en cas de fuite : `docs/processes/pr-validation.md`.

## Git et PR

- Jamais de commit direct sur `main`. Branche `feature/`, `fix/`, `docs/` ou `chore/` ; `claude/…` quand une session cloud l'impose.
- Commits en anglais : `feat|fix|refactor|test|docs|chore|security(scope): description`. Un sujet par commit.
- Une PR à la fois par session, jusqu'au merge. Exceptions (relecture externe longue, hotfix de production) : `docs/processes/pr-validation.md`.
- Changement hors sujet découvert en route : le signaler et le committer à part, jamais en silence.
- Une branche `claude/*` ne crée pas de preview Vercel : en demander une seule, quand la PR est prête (`docs/processes/vercel-deployments.md`, quota de 100 déploiements par jour).

### Avant de merger, dans cet ordre

1. CI verte, contrôles `Safari · iPhone` compris quand ils tournent (`docs/ios-simulator.md`).
2. Commentaires de Sourcery lus et corrigés. « Skipped » ou quota atteint : acceptable.
3. Preview vérifiée par Claude, sur ordinateur et en 390px : console sans erreur, réseau sans 4xx ni 5xx, aucun débordement horizontal, captures regardées.
4. Accord explicite de Thierry si la PR touche à la sécurité (tout ce qui demande `security-auditor` dans le tableau ci-dessous), à la base de données ou à ce qui coûte de l'argent.
5. Sinon, Claude merge seul, une fois les points 1 à 3 vérifiés (décision de Thierry, 22 décembre 2026). Un point impossible à vérifier : lui demander.

Cette règle ne porte que sur le merge. Les autres accords restent dus, comme celui sur tout changement de design system.

Détail des voies A, B et C : `docs/processes/pr-validation.md`. Après le merge : vérifier la production, passer l'issue Linear en Done, mettre à jour `docs/plan.md`.

## Agents à lancer selon ce qui change

Avant d'ouvrir la PR, sauf mention contraire. Un CRITICAL bloque le merge ; les IMPORTANT de la relecture de code se corrigent aussi. Matrice complète des agents : `.claude/agents/README.md`.

| Ce qui change | Agent |
|---|---|
| `curriculum.ts`, `modules/` | `curriculum-validator` avant d'écrire, `test-runner` après |
| Moteur, `commands/`, sortie de terminal d'une leçon | `test-runner`, `terminal-fidelity-auditor` |
| Composant UI | `ui-auditor` ; `mobile-responsive-auditor` si la mise en page bouge |
| `src/lib/ai/`, `components/ai/` | `prompt-guardrail-auditor` et `security-auditor` |
| Auth, rôles, RLS, `supabase/migrations/`, `src/lib/supabase.ts`, limites de débit, CSP, secrets | `security-auditor` (HIGH bloque aussi) |
| `api/` | `security-auditor` et `route-attack-auditor` (contre la preview) |
| LTI | `lti-auditor` |
| Firewall Vercel | `vercel-firewall-auditor`, après la modification |
| Tout code dans `src/`, `api/`, `supabase/` | `feature-dev:code-reviewer`, en dernier, sur le diff stabilisé |

`feature-dev:code-reviewer` vient d'un plugin : s'il est absent (session cloud), utiliser le skill `/code-review`. PR de documentation ou de configuration triviale : pas de relecture de code.

## Fichiers à toucher avec précaution

- `src/app/data/curriculum.ts` et `src/app/data/modules/` : une modification peut casser les tests et la progression des élèves.
- `src/app/context/ProgressContext.tsx` : un bug ici fait perdre des données aux élèves.
- `src/app/data/terminalEngine.ts` et `commands/` : chaque commande a son test, et l'attendu vient d'un vrai shell, jamais de la sortie du moteur.
- `vitest.config.ts` : ne jamais retirer `e2e/**` de `exclude`.
- `vercel.json` : porte la CSP ; un nouveau domaine externe s'y ajoute.

## Code

- Alias `@/` vers `src/` et `~/` vers la racine (`~/STORY.md?raw`). Pas d'import en `../../../`.
- Aucun nouveau `any`. Aucune injection de HTML brut.
- Aucun secret côté client.

## Contenu juste, partout

Règle permanente de Thierry, à appliquer sans qu'il la redemande.

- Tout ce qui se lit ou se regarde dit vrai : pages, animations, GIF, image de partage, README, `docs/`, FAQ d'`index.html`, `llms*.txt`, feuille de route.
- À chaque PR, chercher (`grep` du chiffre, du nom, de la commande) ce que le changement rend faux ailleurs et le corriger dans la même PR, en français et en anglais.
- Un chiffre ajouté dans un texte public reçoit son test, ou ne s'écrit pas. Quand un test de compteur échoue, corriger le texte, pas le test.
- Ce qu'aucun test ne voit (statuts, promesses, captures) se relit à l'œil avant la PR.
- Mettre à jour `CHANGELOG.md` et `STORY.md`, avec leurs jumeaux anglais, à chaque livraison ou décision qui compte. Même chose pour le README et les roadmaps dès qu'un statut change, sans attendre que Thierry le demande (24 décembre 2026). La CI le contrôle : `.claude/rules/public-content.md`.

## Base de données

- Une nouvelle migration s'applique sans attendre, par la Management API Supabase. Interdits : le connecteur `mcp__claude_ai_Supabase__*` (compte tiers) et `supabase db push` (il rejouerait tout). Procédure : `.claude/rules/backend-security.md`.

## Sessions

- Début : `git status`, PR ouvertes, CI de `main`, lignes 1 à 5 de `docs/plan.md`, issue Linear active.
- Second cerveau, le coffre Obsidian « Athenaeum » : lire `90_Meta/conventions.md` puis le dossier `10_Projects/terminal-learning` avant de travailler ; mettre à jour la fiche concernée après chaque chantier terminé, sans qu'on le demande.
- Coffre inaccessible (PC éteint, session cloud) : lire la mémoire du projet et `docs/plan.md`, y noter ce qui reste à reporter, le dire à Thierry, puis reporter dès que le PC répond.
- Fin : ne jamais écrire « rien d'orphelin » sans avoir listé toutes les PR ouvertes du dépôt.
- Sur le PC de Thierry, lancer `session-orchestrator` et `/obsidian-session-sync` au début et à la fin. Protocole complet : `docs/processes/session-protocol.md`.
