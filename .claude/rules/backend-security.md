---
paths:
  - "api/**"
  - "supabase/**"
  - "src/lib/**"
  - "vercel.json"
  - ".github/workflows/**"
  - "docs/vercel-firewall.md"
---

# API, base de données et sécurité

- Lire le rapport complet de `security-auditor` et corriger CRITICAL et HIGH avant le merge. Résumer dans la PR le type de changement (auth, RLS, chiffrement, protection d'API) et y archiver le résultat, sans détail exploitable : le dépôt est public.
- Endpoint `api/` : `route-attack-auditor` teste la preview et rend un verdict « prêt à livrer » obligatoire.
- `prompt-guardrail-auditor` avant toute PR sur `src/lib/ai/` ; `security-auditor` en plus (CSP `connect-src`, fuite de clé vers Sentry).

## CSP

- Elle vit dans `vercel.json`, à deux endroits : les garder alignés. `img-src` liste chaque hôte autorisé (avatars GitHub et Google compris) : un nouvel hôte s'ajoute explicitement.

## Migrations Supabase

- Modèle avec RLS et `GRANT` obligatoires : `docs/CONVENTIONS.md`, section « Migrations Supabase ».
- Application immédiate par la Management API : `POST https://api.supabase.com/v1/projects/jdnukbpkjyyyjpuwgxhv/database/query`, corps `{"query": "<contenu de la migration>"}`, jeton `SUPABASE_ACCESS_TOKEN` en en-tête `Authorization: Bearer`, jamais dans l'URL.
- Le jeton n'existe que sur le PC de Thierry (`work perso -NoCd`). Aucune migration ne reste en attente après un merge : une session cloud, qui n'a pas le jeton, le dit à Thierry et dans la PR avant de merger.
- Réponse 401 : jeton expiré, Thierry le régénère (`Set-Secret -Vault DevContext -Name "devctx/perso/supabase-token"`). Aucun autre canal.
- Interdits : le connecteur `mcp__claude_ai_Supabase__*` (compte professionnel tiers) et `supabase db push` (historique distant désynchronisé, il rejouerait toutes les migrations).

## Secrets GitHub

- `gh secret set --repo thierryvm/TerminalLearning`, sans laisser un secret en attente.
- `supabase projects api-keys` affiche la clé `service_role` : toujours rediriger sa sortie vers `gh secret set`, jamais à l'écran.

## Firewall Vercel

- Il se modifie par l'API REST Vercel, pas par `vercel.json`. Documenter chaque changement dans `docs/vercel-firewall.md` (identifiants, motifs, raison, retour en arrière), puis lancer `vercel-firewall-auditor`.
- `VERCEL_TOKEN` : variable de session uniquement, révoquée après usage.

## Secret exposé après un merge

Revert immédiat, rotation de toutes les clés exposées, note dans `SECURITY.md`, puis envisager `git filter-repo`.
