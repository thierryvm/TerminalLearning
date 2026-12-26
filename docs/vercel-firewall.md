# Vercel Firewall — Terminal Learning

> Configuration du WAF Vercel pour terminallearning.dev.
> Toute modification s'applique dans le tableau de bord Vercel ou via l'API REST (pas via `vercel.json`), est documentée ici, et testée avec l'agent `vercel-firewall-auditor`.

## Identifiants

| Clé           | Valeur                                  |
|---------------|-----------------------------------------|
| Team          | `team_1OqGNo4IePhrMgU0nfCnuqyK`         |
| Project       | `prj_mfBbwmor5DhN57SEasB1RtYAFE5m`      |
| WAF config    | `waf_YU6q43MK7LUx`                      |
| Plan          | Hobby (3 règles personnalisées au maximum, 3 utilisées) |

## Endpoints API utilisés

```
GET   https://api.vercel.com/v1/security/firewall/config?projectId=...&teamId=...
PATCH https://api.vercel.com/v1/security/firewall/config?projectId=...&teamId=...
```

Header requis : `Authorization: Bearer <VERCEL_TOKEN>`.
**Le token n'est jamais commité.** Utiliser une variable d'environnement en session uniquement et **révoquer** après usage via https://vercel.com/account/tokens.

## Managed rules — état (relevé le 23 décembre 2026)

| Ruleset         | État | Remarque |
|-----------------|------|----------|
| bot_protection  | `log` | `challenge` est gratuit sur Hobby, non activé par choix (voir ci-dessous) |
| ai_bots         | Allow | Les robots des IA peuvent lire et citer le site |
| BotID           | non configuré | |
| owasp           | indisponible | Réservé aux plans payants |
| traffic_sources | indisponible | Réservé aux plans payants |

### Pourquoi Bot Protection reste en `log`

Relevé des 24 heures précédant le 23 décembre 2026 (tableau de bord, Firewall → Traffic) :

- Environ 90 000 requêtes repérées, dont environ 89 500 viennent de nos propres tests automatiques (navigateurs Playwright lancés depuis le cloud). Il reste quelques centaines de requêtes de vrais robots.
- Ces robots ne faussent presque pas les statistiques : sur environ 170 envois à `/_vercel/insights/view`, 4 viennent d'hébergeurs repérés comme robots et 8 du réseau de Facebook. Environ 150 viennent de Belgique.
- Parmi les requêtes repérées figure un visiteur probablement humain : Safari sur Mac, en Suisse, derrière le filtre web Cisco OpenDNS. Écoles et entreprises utilisent ce genre de filtre ; ces visiteurs verraient un écran de vérification.
- L'annuaire des robots vérifiés de Vercel contient Google, Bing, OpenAI, Anthropic, Perplexity, Facebook, LinkedIn et X, mais pas WhatsApp, Discord, Slack ni Telegram. En `challenge`, leurs aperçus de partage risquent de disparaître.
- `security-sentinel.yml` lit les en-têtes de la production avec `curl` : il échouerait.

À revoir si les robots faussent les statistiques ou consomment le quota. Il faudrait alors d'abord une règle `bypass` pour les aperçus de partage et pour nos contrôles.

### Pourquoi aucune règle sur la Chine

Une centaine de requêtes par jour, aucune dans les statistiques. Le projet vise un public international : pas de filtrage par pays (décision du 14 avril 2026, `STORY.md`).

## Custom rules — actives

### Rule 1 — Block Common Attack Paths

- **ID** : `rule_block_common_attack_paths_vdZOUZ`
- **Action** : `deny` (403 avec header `x-vercel-mitigated: deny`)
- **Type** : `path` avec opérateur `re` (regex)
- **Pattern** :

  ```
  ^/(wp-admin|wp-login\.php|wp-content|wp-includes|wp-config|wp-json|xmlrpc\.php|\.env|\.git|phpmyadmin|phpMyAdmin|pma|administrator|wordpress|adminer|cgi-bin|media/system)|\.php(/|$)
  ```

- **Élargie le 23 décembre 2026** : tout chemin en `.php`, `/wp-json` et `/media/system`. Motif précédent, pour revenir en arrière :

  ```
  ^/(wp-admin|wp-login\.php|wp-content|wp-includes|wp-config|xmlrpc\.php|\.env|\.git|phpmyadmin|phpMyAdmin|pma|administrator|wordpress|adminer|cgi-bin)
  ```

- **Rationale** : chemins que jamais aucun user légitime ne visite sur un SPA Vite. Bloque les scanners WordPress/Joomla/phpMyAdmin avant qu'ils ne consomment une invocation Fluid Compute.
- **Faux positifs possibles** : aucun identifié. `.env` et `.git` ne sont pas servis en prod (`.gitignore` + Vite dist).

### Rule 2 — Block Scanner User Agents

- **ID** : `rule_block_scanner_user_agents_JRvc3A`
- **Action** : `deny`
- **Type** : `user_agent` avec opérateur `sub` (substring, case-sensitive)
- **Condition groups** (OR logique entre les groupes) :
  `sqlmap` · `nikto` · `acunetix` · `nuclei` · `masscan` · `gobuster` · `dirbuster` · `feroxbuster` · `wpscan` · `nessus` · `openvas` · `zgrab` · `CensysInspect`
- **Rationale** : UAs utilisés presque exclusivement par des scanners offensifs. `curl`, `wget`, `python-requests` et navigateurs ne sont **pas** bloqués — devs et outils légitimes préservés.
- **Limite connue** : case-sensitive. Un attaquant peut changer `sqlmap` en `SQLMAP` — c'est une limite de l'opérateur `sub`. Acceptable : la majorité des bots utilisent la casse par défaut.

### Rule 3 — Limit Linux Machine Downloads

Ajoutée le 25 décembre 2026, avec l'accord de Thierry, pour ouvrir `/app/machine`.

- **Action** : `rate_limit`, fenêtre fixe, 40 requêtes par 10 minutes et par adresse IP, puis `429`
- **Type** : `path` qui contient `/state.bin.zst`
- **Raison** : cette image pèse 28 Mo et l'offre gratuite donne 100 Go par mois. 40 suffisent à une classe derrière une seule adresse, car le navigateur garde l'image une semaine.
- **Limite connue** : une même adresse peut encore prendre environ 1,1 Go d'image par 10 minutes, et beaucoup d'adresses à la fois passent la règle. Elle ne couvre que l'image : les autres fichiers de `/vm/` (environ 65 Mo) et de `/python/` n'ont pas de limite, l'offre gratuite n'en permet qu'une. À surveiller dans la consommation Vercel.
- **Côté élève** : la page reconnaît le `429` et le `403`, et dit d'attendre dix minutes (`download.ts`).
- **Testée** depuis une seule connexion : `429` après 27 à 40 requêtes, aussi avec `%2E`, `%73`, des majuscules ou `?x=1`. Le pare-feu passe ensuite en `403` si on insiste. Les autres pages répondent `200`.

## Tests de validation (exécutés le 14 avril 2026)

| Requête                              | Attendu | Obtenu        |
|--------------------------------------|---------|---------------|
| `GET /wp-admin`                      | 403     | 403 ✅ `x-vercel-mitigated: deny` |
| `GET /xmlrpc.php`                    | 403     | 403 ✅         |
| `GET /` (navigateur)                 | 200     | 200 ✅         |
| `GET / -A "sqlmap/1.7"`              | 403     | 403 ✅         |
| `GET / -A "Mozilla/5.0 ..."`         | 200     | 200 ✅         |

## Tests de validation (exécutés le 23 décembre 2026, après l'élargissement)

- Bloqués (403, `x-vercel-mitigated: deny`) : `/index.php`, `/admin.php`, `/a/b.php`, `/media/system/js/core.js`, `/wp-json/`, `/wp-admin`, `/.env`, `/.git/config`, `/xmlrpc.php`, et l'agent `sqlmap/1.7`.
- Servis (200) : les 119 adresses du sitemap, `robots.txt`, `llms.txt`, le script des statistiques.
- Servis (200) sur `/` avec le nom de ces robots : Googlebot, bingbot, WhatsApp, facebookexternalhit, LinkedInBot, Twitterbot, Discordbot, Slackbot, TelegramBot, GPTBot, ClaudeBot, PerplexityBot, curl.
- Les quatre routes `/api` répondent elles-mêmes, sans blocage du pare-feu.

## Procédure de rollback

Si une rule cause un faux positif en prod :

1. **Désactiver sans supprimer** (réversible en 1 call) :

   ```bash
   curl -X PATCH -H "Authorization: Bearer $VERCEL_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"action":"rules.update","id":"<RULE_ID>","value":{"active":false}}' \
     "https://api.vercel.com/v1/security/firewall/config?projectId=prj_mfBbwmor5DhN57SEasB1RtYAFE5m&teamId=team_1OqGNo4IePhrMgU0nfCnuqyK"
   ```

2. **Supprimer définitivement** :

   ```bash
   curl -X PATCH -H "Authorization: Bearer $VERCEL_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"action":"rules.remove","id":"<RULE_ID>"}' \
     "https://api.vercel.com/v1/security/firewall/config?projectId=prj_mfBbwmor5DhN57SEasB1RtYAFE5m&teamId=team_1OqGNo4IePhrMgU0nfCnuqyK"
   ```

3. **Désactiver tout le firewall** (dernier recours) :

   ```bash
   curl -X PATCH -H "Authorization: Bearer $VERCEL_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"action":"firewallEnabled","value":false}' \
     "https://api.vercel.com/v1/security/firewall/config?projectId=prj_mfBbwmor5DhN57SEasB1RtYAFE5m&teamId=team_1OqGNo4IePhrMgU0nfCnuqyK"
   ```

L'UI Vercel (`/[team]/terminal-learning/firewall`) permet aussi ces actions en 1 clic.

## Limitations du plan Hobby

- **Règles personnalisées** : 3 au maximum, 3 utilisées, dont la seule limite de débit permise
- **Exceptions par IP** (bypass) : aucune sur Hobby
- **OWASP, Traffic Sources, BotID Deep Analysis** : plans payants

Source : [documentation Vercel](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing), lue le 23 décembre 2026.

## Évolutions futures

- [ ] Après Phase 9 admin panel : afficher les métriques firewall dans le Security Center
- [ ] Ajouter rule IP-based si des IPs récurrentes apparaissent dans les Denied IPs (scan hebdomadaire manuel ou via agent)
- [ ] Considérer un middleware Vercel pour rate-limiter `/auth/*` une fois migré en API routes (actuellement Supabase gère côté serveur externe)

## Traçabilité

- **Créé le** : 14 avril 2026
- **Par** : Claude Code session (Opus 4.6) via API REST Vercel
- **Référence agent** : `.claude/agents/vercel-firewall-auditor.md`
- **Entrée CHANGELOG** : Durcissement firewall Vercel (14 avril 2026)
