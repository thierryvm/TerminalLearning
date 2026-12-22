# Valider une PR avant merge

> Détail des règles résumées dans `CLAUDE.md`. Créé le 22 décembre 2026 à partir de l'ancien `CLAUDE.md`. Règle de merge modifiée le soir même (voir ci-dessous).

Règle du 22 décembre 2026, décidée par Thierry : Claude merge seul quand tous les tests passent et que la voie A ou C est entièrement vérifiée. Il demande l'accord explicite de Thierry avant de merger ce qui touche :

- à la sécurité : tout ce qui demande `security-auditor` dans le tableau de `CLAUDE.md` ;
- à la base de données : `supabase/migrations/`, RLS, données de production ;
- à ce qui coûte de l'argent.

Un doute sur la catégorie, ou une vérification impossible : demander. Les autres accords restent dus, comme celui sur tout changement de design system.

Obtenir une preview : [`vercel-deployments.md`](vercel-deployments.md). Les branches `claude/*` n'en créent pas toutes seules.

## Commentaires de relecture

```bash
gh pr view N --comments
# Session cloud, où gh pr est refusé :
gh api repos/thierryvm/TerminalLearning/issues/N/comments
gh api repos/thierryvm/TerminalLearning/pulls/N/comments
```

Sourcery a commenté : corriger, repousser, puis seulement proposer le merge. « Skipped » ou quota atteint : acceptable.

## Voie A — vérification par Claude (par défaut)

Quand la PR touche `src/`, `api/`, `vercel.json` ou tout fichier qui change ce qui s'exécute.

1. Ouvrir la preview dans un navigateur piloté (Chrome MCP sur le PC, Playwright dans le cloud) avec `?x-vercel-protection-bypass=<VALEUR>&x-vercel-set-bypass-cookie=samesitenone`. Une seule navigation avec ce paramètre par domaine : le cookie persiste ensuite.
2. Tester la page modifiée, et `/` si possible, sur ordinateur **et** en 390 × 844.
3. Contrôler : console sans erreur, réseau sans 4xx ni 5xx, `document.documentElement.scrollWidth - clientWidth === 0`, captures regardées.
4. Mise en page sensible (navigation, tiroir, grille, cartes, formulaires) : lancer aussi `mobile-responsive-auditor`.
5. PR qui demande l'accord de Thierry : lui présenter les captures et les résultats, puis attendre. Sinon, merger et lui donner le résultat.

## Voie B — validation directe par Thierry

Quand le contournement de la protection bloque, ou quand une vérification rapide suffit : Thierry ouvre l'URL dans son navigateur, où il est déjà connecté à Vercel. Inadapté au-delà d'une ou deux pages à tester à fond.

## Voie C — documentation seule

Toutes ces conditions à la fois :

- uniquement des `*.md` ou `docs/` ; aucun fichier de `src/`, `api/`, `supabase/`, ni `package.json`, `vercel.json` ou autre fichier qui change ce qui s'exécute ;
- CI verte, Sourcery vert ou passé ;
- contrôle rapide de la preview : HTTP 200 sur 4 à 8 adresses (`/`, `/app`, `/sitemap.xml`, la page modifiée) et contenu modifié bien servi. Un script de build peut servir un autre fichier que celui committé (incident du sitemap, PR #283) ;
- mention dans le message de merge : « Voie C — docs-only, scope vérifié, 0 risque runtime, smoke test preview PASS ».

`CHANGELOG*.md` et `STORY*.md` sont affichés par le site : regarder la page rendue.

## Jeton de contournement Vercel

Jamais `curl -I` sur une URL protégée : l'en-tête `Set-Cookie: _vercel_jwt=…` contient le jeton. N'afficher que ce qu'on demande :

```bash
curl -sS -o /dev/null -w "HTTP %{http_code}\n" \
     -H "x-vercel-protection-bypass: $VERCEL_BYPASS" "<PREVIEW_URL>"
```

En-têtes indispensables pour déboguer : `curl -sS -D /tmp/h -o /tmp/b …`, puis `grep -vi '^set-cookie:\|_vercel_jwt' /tmp/h`, puis `rm /tmp/h /tmp/b`.

## Fuite de secret : évaluer avant de demander une rotation

Une fuite impose une pause et une évaluation, pas une rotation automatique.

1. **Surface** : publique (commit, log de CI public, URL partagée) : rotation. Locale (conversation, `.secrets/` ignoré par git) : nettoyer et continuer.
2. **Durée** : une fuite limitée à la conversation disparaît avec elle.
3. **Coût** : régénérer en trois minutes, ou toucher une clé liée à des crédits et à des comptes de test.
4. **Cause** : corriger d'abord ce qui a provoqué la fuite.

## Plusieurs PR à la fois

Une session mène une PR jusqu'au merge avant d'ouvrir la suivante. Deux exceptions :

- **Relecture externe longue** : noter explicitement qu'un autre travail démarre en parallèle.
- **Production cassée** : branche `fix/hotfix-*` depuis `main`, cinq fichiers au plus, un seul sujet, `[HOTFIX]` dans le titre et lien vers l'incident. Voie A obligatoire, sauf production inaccessible (alors voie B immédiate). Noter ensuite la reprise de la PR interrompue.

## Relecture de code

- `feature-dev:code-reviewer` s'ajoute à Sourcery et aux agents spécialisés, il ne les remplace pas. Il passe en dernier, sur un diff qui ne bouge plus.
- Il doit chercher les incohérences entre fichiers (compteurs figés, dérives) et, pour un exercice en étapes, les séquences dans le désordre.
- Relecture périodique des zones jamais couvertes : THI-306.
