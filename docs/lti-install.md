# LTI 1.3 — État réel et guide d'intégration

> **Audience** : décideurs pédagogiques, admins LMS (Smartschool / Moodle / Canvas), institutions publiques (AVIQ, Forem, Bruxelles Formation, CFA, EFP, hautes écoles, secondaires).

> **Statut au 25 décembre 2026** : ✅ **disponible**. L'intégration Moodle (LTI 1.3) est active en production depuis le 23 décembre 2026, pour les Moodle inscrits par l'administrateur. Le 25 décembre 2026, le lancement, la liaison du compte et le retour de la note ont fonctionné sur un vrai Moodle 5.3 de démonstration. Relier un cours à une classe n'y a pas été essayé, et aucune école pilote ne s'en sert encore. Ce guide décrit ce qui existe et ce qui manque. Il remplace une version antérieure qui annonçait une V1 pour le 10 juin 2026 : cette V1 n'a pas été livrée.

---

## En 30 secondes

Terminal Learning est un **outil pédagogique spécialisé** (pas un LMS). Le but de LTI 1.3 : que vos élèves ouvrent Terminal Learning depuis Smartschool, Moodle ou Canvas, en reliant une seule fois leur compte, et que leurs résultats remontent dans votre carnet de notes.

**Aujourd'hui, sans LTI**, un enseignant peut déjà créer une classe dans Terminal Learning, y inviter ses élèves avec un code, suivre leurs leçons (dont celles vérifiées par le serveur), leur donner des devoirs et noter leur travail.

## Ce qui existe vraiment

| Brique | État | Détail |
|---|---|---|
| Connexion depuis Moodle (`/api/lti/login`, `/api/lti/launch`) | ✅ Disponible | Connexion OIDC, signature RS256 vérifiée avec les clés du Moodle inscrit, anti-rejeu, ticket signé à usage unique. Un Moodle non inscrit est refusé. |
| Liaison du compte et du cours (`/app/lti`) | ✅ Disponible | L'élève relie une fois son compte Moodle à son compte Terminal Learning ; l'enseignant relie son cours Moodle à une de ses classes (ce dernier point n'a pas encore été essayé sur un vrai Moodle). |
| Renvoi des notes (AGS) | ✅ Disponible | Après chaque leçon vérifiée par le serveur, la note « leçons vérifiées / toutes les leçons du site » part vers la colonne de l'activité dans le carnet de notes Moodle. |
| Inscription d'un Moodle (panneau administrateur) | ✅ Disponible | Le super administrateur crée l'école, puis inscrit son Moodle (école, adresse, identifiant client, identifiant de déploiement) et l'active ; le panneau donne les valeurs à coller dans Moodle. |
| Liste des élèves (NRPS), Deep Linking | 🔴 Pas commencé | — |

> **Pour l'enseignant** : créez **une seule** activité Terminal Learning pour tout le cours. La note porte sur tout le site, pas sur un module, et seules les deux activités ouvertes le plus récemment par l'élève la reçoivent. Elle part à la première leçon vérifiée après la liaison, puis bouge à chaque leçon vérifiée. La leçon qui exécute Python dans le navigateur ne peut pas être vérifiée par le serveur : la note n'atteint donc pas tout à fait 100 %.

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
| **MoodleCloud / Moodle 3.9+** | ✅ Disponible | Première cible, standard LTI 1.3 complet |
| **Canvas Cloud** | 🔜 Ensuite | Selon la demande |
| **Smartschool** | 🔜 À valider avec une école pilote | Le support LTI 1.3 côté Smartschool reste à confirmer |
| **Google Classroom**, **Microsoft Teams Education** | ❌ Hors LTI 1.3 | Ces plateformes n'exposent pas LTI |
| LTI 1.1, SCORM | ❌ Jamais | Standards remplacés par LTI 1.3 |

> **Le pas-à-pas est sur le site** : [terminallearning.dev/guide-enseignant](https://terminallearning.dev/guide-enseignant), section « Ton école utilise Moodle ». Il donne les valeurs à coller dans Moodle, ce que font l'administrateur, l'enseignant et les élèves, et le sens des messages d'erreur les plus courants.

### Comment une école est vérifiée

Un courriel ne prouve rien à lui seul. Avant d'activer un Moodle, l'administrateur de Terminal Learning contrôle :

1. **toujours**, que l'école est au courant. Il envoie un code à usage unique à l'adresse e-mail officielle de l'école, trouvée sur son site et non dans la demande. Le message dit qui demande quoi, et de ne transmettre le code que si l'école est d'accord ;
2. que le code revient par « Aide & feedback », depuis le compte qui a fait la demande. Seul quelqu'un à qui l'école l'a donné peut le connaître ;
3. que l'adresse du Moodle est sur le domaine officiel de l'école. Pour un Moodle hébergé ailleurs, le message donne cette adresse en toutes lettres et l'école la confirme en répondant.

Sans code en retour, le Moodle reste désactivé. Une adresse personnelle ou celle d'un seul enseignant ne convient pas : il faut celle du secrétariat ou de la direction. Personne n'est appelé au téléphone (décision de Thierry, 25 décembre 2026).

Message type :

> Bonjour,
>
> [nom], [fonction], demande à relier le Moodle de votre établissement ([adresse du Moodle]) à Terminal Learning, un site gratuit pour apprendre le terminal : https://terminallearning.dev
>
> Si vous êtes d'accord, donnez-lui ce code : [code]. Si vous ne connaissez pas cette demande, ne faites rien : sans ce code, rien n'est activé.
>
> Nous ne demandons jamais de mot de passe ni de paiement.

### Donner le code de l'école

Un cours Moodle ne se relie qu'à une classe de la même école. Les enseignants entrent donc le code de l'école dans leur profil **avant** de créer la classe. Dans la réponse qui annonce l'activation du Moodle, donner ce code (panneau administrateur, « Écoles »). Une école avec un seul enseignant n'a pas besoin d'administrateur : le code suffit.

### Nommer l'administrateur d'un établissement

Deux codes au hasard, envoyés par e-mail, qui reviennent ensemble par « Aide & feedback » **depuis le compte à nommer** :

1. le premier à l'adresse officielle de l'école, avec le nom et l'adresse du compte à nommer : l'école est d'accord ;
2. le second à l'adresse du compte : la personne lit bien cette boîte. Lui demander, dans ce message, de passer par « Mot de passe oublié ? » avant de répondre : le mot de passe change, et toute autre personne connectée à ce compte est mise dehors, au plus tard une heure après. Attendre cette heure avant de nommer. Le panneau montre la date de la dernière connexion : elle doit être plus récente que l'envoi du code.

Une adresse confirmée ne suffit pas : un élève a pu créer un compte avec l'adresse d'un enseignant, qui aurait confirmé sans comprendre. L'élève connaît alors le mot de passe mais ne lit pas la boîte ; l'enseignant lit la boîte mais ne connaît pas le mot de passe. Nos e-mails demandent le mot de passe avant de confirmer (`src/app/components/auth/NewPassword.tsx`), mais des comptes plus anciens ont été confirmés sans cela : refaire le mot de passe met fin à cet accès. S'il est impossible à refaire, ne pas nommer : quelqu'un a peut-être verrouillé le compte.

Une exception, refusée par le panneau et par la base : un compte qui s'ouvre de plusieurs façons (mot de passe, Google, GitHub). Chacun pourrait y entrer de son côté. Demander un compte neuf avec une autre adresse, ou l'effacement de celui-ci.

Au moindre doute, ne pas nommer. Risque restant : une boîte e-mail de l'école piratée passe tous ces contrôles. La date de connexion ne dit pas non plus qui s'est connecté : elle ne protège pas une personne qui répond sans avoir refait son mot de passe.

Terminal Learning ne demande jamais de mot de passe, de compte administrateur ni de clé privée.

L'école est vérifiée une fois. Ensuite, un Moodle inscrit peut être désactivé ou retiré du panneau administrateur. Le retrait efface les liaisons de comptes et de cours, l'envoi des notes et l'historique des réparations de liens de cette école ; pour suspendre une école, la désactiver suffit. Les notes déjà arrivées dans Moodle, les classes et la progression des élèves restent.

---

## Sécurité

Ces contrôles sont écrits dans `src/lib/lti/` et la base, et appliqués à chaque lancement :

1. **Signature RS256** — clé publique du LMS récupérée via son JWKS, jamais transmise par l'élève ; `alg=none` et HMAC rejetés
2. **Émetteur (`iss`)** — seuls les Moodle inscrits au registre (`lti_platforms`), sans joker
3. **Audience (`aud`)** — doit correspondre au `client_id` provisionné
4. **Expiration (`exp`) et émission (`iat`)** — tolérance d'horloge de 30 secondes
5. **Anti-rejeu (`nonce`)** — lié au navigateur par un cookie signé et retenu en mémoire ; le ticket de liaison ne sert qu'une fois, contrôlé en base
6. **Deployment ID** obligatoire, **Target Link URI** limitée à `terminallearning.dev` (pas de redirection ouverte)

Audit : `.claude/agents/lti-auditor.md`, obligatoire avant toute PR LTI.

### Notes pour les RSSI / DPO

- **Clés JWKS** : récupérées côté serveur (fonction Vercel), jamais par le navigateur. Pas d'extension CSP `connect-src` nécessaire.
- **Hébergement** : Supabase en `eu-west-1` (Irlande), fonctions Vercel en région européenne.
- **Données partagées avec le LMS** : uniquement, pour un élève qui a relié son compte (que le cours soit relié à une classe ou non), le score de l'élève (leçons vérifiées sur le total) et son identifiant Moodle, envoyés à la colonne du carnet de notes de l'activité, sur le serveur Moodle de l'école et nulle part ailleurs.
- **Mineurs** : pas de compte sous 13 ans (âge du consentement numérique en Belgique).

---

## Contact

- **Issues techniques** : github.com/thierryvm/TerminalLearning/issues
- **École intéressée par le pilote LTI** : « Aide & feedback » dans l'application, une fois connecté (pas d'issue GitHub : elles sont publiques)
- **Tarification** : Terminal Learning est **gratuit pour les écoles**. Open source MIT.
