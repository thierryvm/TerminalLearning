# LTI 1.3 — État réel et guide d'intégration

> **Audience** : décideurs pédagogiques, admins LMS (Smartschool / Moodle / Canvas), institutions publiques (AVIQ, Forem, Bruxelles Formation, CFA, EFP, hautes écoles, secondaires).

> **Statut au 23 décembre 2026** : 🔴 **pas encore ouvert aux écoles**. L'intégration Moodle (LTI 1.3) est écrite et testée, mais **désactivée en production** jusqu'à un essai complet sur un vrai Moodle. Aucune école ne peut encore connecter son LMS à Terminal Learning. Ce guide décrit ce qui existe et ce qui manque. Il remplace une version antérieure qui annonçait une V1 pour le 10 juin 2026 : cette V1 n'a pas été livrée.

---

## En 30 secondes

Terminal Learning est un **outil pédagogique spécialisé** (pas un LMS). Le but de LTI 1.3 : que vos élèves ouvrent Terminal Learning depuis Smartschool, Moodle ou Canvas, sans second mot de passe, et que leurs résultats remontent dans votre carnet de notes.

**Aujourd'hui, sans LTI**, un enseignant peut déjà créer une classe dans Terminal Learning, y inviter ses élèves avec un code, suivre leurs leçons (dont celles vérifiées par le serveur), leur donner des devoirs et noter leur travail.

## Ce qui existe vraiment

| Brique | État | Détail |
|---|---|---|
| Connexion depuis Moodle (`/api/lti/login`, `/api/lti/launch`) | 🟡 Écrite et testée, désactivée | Connexion OIDC, signature RS256 vérifiée avec les clés du Moodle inscrit, anti-rejeu, ticket signé à usage unique. Répond `503` tant que `LTI_ENABLED` n'est pas activé. |
| Liaison du compte et du cours (`/app/lti`) | 🟡 Écrite et testée, désactivée | L'élève relie une fois son compte Moodle à son compte Terminal Learning ; l'enseignant relie son cours Moodle à une de ses classes. |
| Renvoi des notes (AGS) | 🟡 Écrit et testé, désactivé | Après chaque leçon vérifiée par le serveur, la note « leçons vérifiées / toutes les leçons du cours » part vers la colonne de l'activité dans le carnet de notes Moodle. |
| Inscription d'un Moodle (panneau administrateur) | 🟡 Écrite et testée, désactivée | Le super administrateur inscrit le Moodle d'une école (adresse, identifiant client, identifiant de déploiement) et l'active ; le panneau donne les valeurs à coller dans Moodle. |
| Liste des élèves (NRPS), Deep Linking | 🔴 Pas commencé | — |

> **Pour l'enseignant, quand ce sera ouvert** : créez **une seule** activité Terminal Learning pour tout le cours. Chaque activité reçoit la note de tout le cours, pas celle d'un module. La note bouge au fil des leçons vérifiées : elle est provisoire tant que l'élève n'a pas tout fini, et le total suit le nombre de leçons du site.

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

## Sécurité

Ces contrôles sont écrits dans `src/lib/lti/verifyJwt.ts` et appliqués à chaque lancement dès que l'intégration est activée :

1. **Signature RS256** — clé publique du LMS récupérée via son JWKS, jamais transmise par l'élève ; `alg=none` et HMAC rejetés
2. **Émetteur (`iss`)** — seuls les Moodle inscrits au registre (`lti_platforms`), sans joker
3. **Audience (`aud`)** — doit correspondre au `client_id` provisionné
4. **Expiration (`exp`) et émission (`iat`)** — tolérance d'horloge de 30 secondes
5. **Anti-rejeu (`jti`)** — mémoire + contrainte `UNIQUE` en base
6. **Deployment ID** obligatoire, **Target Link URI** limitée à `terminallearning.dev` (pas de redirection ouverte)

Audit : `.claude/agents/lti-auditor.md`, obligatoire avant toute PR LTI.

### Notes pour les RSSI / DPO

- **Clés JWKS** : récupérées côté serveur (fonction Vercel), jamais par le navigateur. Pas d'extension CSP `connect-src` nécessaire.
- **Hébergement** : Supabase en `eu-west-1` (Irlande), fonctions Vercel en région européenne.
- **Données partagées avec le LMS** : aucune aujourd'hui (intégration désactivée). Une fois ouverte : uniquement le score de l'élève (leçons vérifiées sur le total) et son identifiant Moodle, envoyés à la colonne du carnet de notes de l'activité, sur le serveur Moodle de l'école et nulle part ailleurs.
- **Mineurs** : pas de compte sous 13 ans (âge du consentement numérique en Belgique).

---

## Contact

- **Issues techniques** : github.com/thierryvm/TerminalLearning/issues
- **École intéressée par le pilote LTI** : ouvrir une issue GitHub ou passer par le formulaire de support de l'application
- **Tarification** : Terminal Learning est **gratuit pour les écoles**. Open source MIT.
