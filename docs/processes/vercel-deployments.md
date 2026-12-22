# Déploiements Vercel : rester sous le quota gratuit

> Offre Hobby : 100 déploiements par jour (fenêtre glissante). Le 13 et le 14 décembre 2026, le quota a été atteint trois fois : la production ne se déployait plus après un merge.

## Règle en place

`vercel.json` contient :

```json
"git": { "deploymentEnabled": { "claude/*": false } }
```

- Un push sur une branche `claude/*` (sessions de travail de Claude) **ne crée plus de déploiement**. C'étaient elles qui consommaient le quota : chaque push de correction, de resynchronisation avec `main` ou de CHANGELOG comptait pour un déploiement.
- `main` (production) et les branches `feature/*`, `fix/*` gardent leur déploiement automatique.

## Obtenir une preview quand même

La vérification de la preview avant merge reste obligatoire (voir [`pr-validation.md`](pr-validation.md)). Elle se demande **une fois**, quand la PR est prête et la CI verte :

- par le connecteur Vercel : `create_deployment` avec la source git (dépôt + SHA du commit de tête), cible preview ;
- ou par la CLI : `vercel deploy` depuis la branche ;
- ou depuis le tableau de bord Vercel : « Create Deployment » sur le commit.

Une preview par PR prête, au lieu d'une par push.

## Si le quota est quand même atteint

- Le statut GitHub « Vercel » indique `Deployment rate limited`. Le code est bien sur `main`, mais la production sert encore la version précédente.
- Ne pas repousser de commit pour « relancer » : chaque essai compte. Attendre la réouverture de la fenêtre, puis redéployer `main` (`create_deployment` sur le SHA de tête, cible production) ou laisser le merge suivant le faire.

## Retour en arrière

Supprimer le bloc `git` de `vercel.json` : toutes les branches retrouvent leur déploiement automatique.
