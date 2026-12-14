# LTI 1.3 — État réel et guide d'intégration

> **Audience** : décideurs pédagogiques, admins LMS (Smartschool / Moodle / Canvas), institutions publiques (AVIQ, Forem, Bruxelles Formation, CFA, EFP, hautes écoles, secondaires).

> **Statut au 13 décembre 2026** : 🔴 **pas encore disponible**. L'intégration LTI 1.3 est un **prototype désactivé en production**. Aucune école ne peut encore connecter son LMS à Terminal Learning. Ce guide décrit ce qui existe, ce qui manque et l'ordre dans lequel ce sera construit. Il remplace une version antérieure qui annonçait une V1 pour le 10 juin 2026 : cette V1 n'a pas été livrée.

---

## En 30 secondes

Terminal Learning est un **outil pédagogique spécialisé** (pas un LMS). Le but de LTI 1.3 : que vos élèves ouvrent Terminal Learning depuis Smartschool, Moodle ou Canvas, sans second mot de passe, et que leurs résultats remontent dans votre carnet de notes.

**Aujourd'hui, sans LTI**, un enseignant peut déjà créer une classe dans Terminal Learning et y inviter ses élèves avec un code. Le suivi de la progression par l'enseignant est en cours de construction (voir *Ordre de construction*).

## Ce qui existe vraiment

| Brique | État | Détail |
|---|---|---|
| Point d'entrée `/api/lti/launch` | 🔴 Désactivé | Répond `503` tant que `LTI_ENABLED` n'est pas activé. Même activé, il ne fait aujourd'hui que lire le jeton et contrôler l'émetteur : **pas de vérification de signature, pas de compte créé, pas de session ouverte**. Il ne doit donc pas être activé dans cet état. |
| Vérificateur de jeton `src/lib/lti/verifyJwt.ts` | 🟡 Écrit et testé, pas branché | RS256 strict via `jose`, clés publiques du LMS (JWKS), contrôle `iss`/`aud`/`exp`/`iat`, anti-rejeu `jti`. Le point d'entrée ne l'appelle pas encore. |
| Anti-rejeu `src/lib/lti/nonceStore.ts` | 🟡 Écrit, pas branché | Mémoire + contrainte `UNIQUE` en base. |
| Journal `lti_launches` (migration 013) | 🟡 Table créée | Aucune écriture tant que le point d'entrée n'est pas branché. |
| Renvoi des notes (AGS), liste des élèves (NRPS), Deep Linking | 🔴 Pas commencé | — |

## Ordre de construction

LTI est volontairement la **dernière** étape de l'espace enseignement. Il réutilisera les classes, le suivi et les notes construits avant lui, qui servent aussi les écoles sans LMS.

| Étape | Ce que ça apporte | Condition pour passer à la suivante |
|---|---|---|
| 1. Classe autonome avec suivi | L'enseignant voit les leçons réussies de chaque élève, gère sa classe, exporte en CSV | Audits RGPD, isolation des classes et sécurité au vert |
| 2. Devoirs | L'enseignant assigne un parcours, un module ou des leçons, avec échéance | — |
| 3. Preuve et évaluation | Réussites vérifiées côté serveur, mode évaluation, attestation vérifiable | — |
| 4. LTI 1.3 | Connexion depuis le LMS (Moodle d'abord), puis renvoi des notes (AGS), liste des élèves (NRPS), Deep Linking | Une école pilote réelle + audit `lti-auditor` au vert |

Aucune date n'est promise : le projet est maintenu bénévolement par une seule personne, et chaque étape ne sort qu'après ses audits.

## Plateformes visées

| LMS | Statut | Note |
|---|---|---|
| **MoodleCloud / Moodle 3.9+** | 🔜 Première cible | Sandbox gratuite, standard LTI 1.3 complet |
| **Canvas Cloud** | 🔜 Ensuite | Selon la demande |
| **Smartschool** | 🔜 À valider avec une école pilote | Le support LTI 1.3 côté Smartschool reste à confirmer |
| **Google Classroom**, **Microsoft Teams Education** | ❌ Hors LTI 1.3 | Ces plateformes n'exposent pas LTI |
| LTI 1.1, SCORM | ❌ Jamais | Standards remplacés par LTI 1.3 |

> **Ne configurez rien dans votre LMS pour l'instant.** Les paramètres (Client ID, Deployment ID, URL de connexion OIDC, JWKS de Terminal Learning) seront publiés ici quand l'étape 4 sera ouverte aux écoles pilotes.

---

## Sécurité prévue (cible de l'étape 4)

Ces contrôles sont écrits dans `src/lib/lti/verifyJwt.ts` et seront appliqués à chaque lancement **une fois le point d'entrée branché** :

1. **Signature RS256** — clé publique du LMS récupérée via son JWKS, jamais transmise par l'élève ; `alg=none` et HMAC rejetés
2. **Émetteur (`iss`)** — liste blanche stricte, sans joker
3. **Audience (`aud`)** — doit correspondre au `client_id` provisionné
4. **Expiration (`exp`) et émission (`iat`)** — tolérance d'horloge de 30 secondes
5. **Anti-rejeu (`jti`)** — mémoire + contrainte `UNIQUE` en base
6. **Deployment ID** obligatoire, **Target Link URI** limitée à `terminallearning.dev` (pas de redirection ouverte)

Audit : `.claude/agents/lti-auditor.md`, obligatoire avant toute PR LTI.

### Notes pour les RSSI / DPO

- **Clés JWKS** : récupérées côté serveur (fonction Vercel), jamais par le navigateur. Pas d'extension CSP `connect-src` nécessaire.
- **Hébergement** : Supabase en `eu-west-1` (Irlande), fonctions Vercel en région européenne.
- **Données partagées avec le LMS** : aucune aujourd'hui. À l'étape 4, uniquement le score des activités que l'enseignant a reliées à son carnet de notes.
- **Mineurs** : pas de compte sous 13 ans (âge du consentement numérique en Belgique).

---

## Contact

- **Issues techniques** : github.com/thierryvm/TerminalLearning/issues
- **École intéressée par le pilote LTI** : ouvrir une issue GitHub ou passer par le formulaire de support de l'application
- **Tarification** : Terminal Learning est **gratuit pour les écoles**. Open source MIT.
