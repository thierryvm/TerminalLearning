# ADR-011 — LTI 1.3 avec Moodle : registre des plateformes, aucun service_role, comptes liés

**Date** : 20 décembre 2026
**Statut** : Accepté (lot 1 livré, désactivé en production jusqu'au lot 4)
**Décideurs** : Thierry (feu vert phase 4, 20/12/2026), Claude (conception déléguée)
**Remplace en partie** : ADR-006 (création de comptes par l'API Admin, liste d'émetteurs figée)

## Contexte

ADR-006 prévoyait une liste d'émetteurs codée en dur (Canvas, MoodleCloud, Smartschool) et la création
des comptes par l'API Admin de Supabase, donc une clé `service_role` sur Vercel. Deux faits l'ont rendu
inapplicable :

- Chaque école héberge **son propre Moodle** : l'émetteur (`iss`) est l'adresse de ce Moodle. Aucune liste
  dans le code ne peut les contenir, et en ajouter une par PR ne passe pas à l'échelle.
- Depuis le 15/12/2026 (ADR-010), la règle est **aucune clé `service_role` sur Vercel** : une fuite de
  cette clé ouvre toute la base.

## Décision

1. **Registre en base** (`lti_platforms`, migration 046). Une ligne par Moodle : émetteur, `client_id`,
   URL d'autorisation, URL des clés (JWKS), déploiements, établissement, `enabled` (faux à la création).
   Seul un `super_admin` écrit (un écran pour l'`institution_admin` viendra au lot 4). Les URL sont
   contraintes en base : `https`, sans identifiants, bornées. Les points d'entrée lisent UNE plateforme
   activée par la RPC `lti_platform_config` (accordée à `anon`), jamais la table.
2. **Flux OIDC sans base de session** : `/api/lti/login` choisit `state` et `nonce`, les range dans un
   cookie signé HMAC (`LTI_SECRET`, 10 min, `HttpOnly; Secure; SameSite=None; Partitioned`, nommé
   d'après le `state` pour permettre deux onglets). `/api/lti/launch` exige ce cookie, vérifie le jeton
   (RS256 avec les clés de la plateforme enregistrée, `aud` = `client_id`, `nonce` du cookie,
   `LtiResourceLinkRequest` 1.3.0, déploiement enregistré, `target_link_uri` sur notre origine), efface
   le cookie, puis redirige vers `/app/lti#ticket=…` : un ticket signé de 10 min, dans le fragment
   (jamais envoyé à un serveur ni journalisé), sans nom, e-mail ni titre de cours, avec un identifiant
   aléatoire (usage unique imposé par la RPC de liaison, lot 2). Il est lié au navigateur : la réponse
   pose un cookie `__Host-tl_lti_bind` (HttpOnly, SameSite=Lax) dont l'empreinte est dans le ticket.
   Sans ce cookie, un lien de ticket envoyé à quelqu'un d'autre ne peut pas lier le compte Moodle de
   l'expéditeur au compte de la victime (liaison forcée).
   L'anti-rejeu repose sur le `nonce` lié au cookie ; `jti` est facultatif en LTI 1.3 et n'est pas exigé.
3. **Aucune création de compte en douce** (lot 2) : au premier lancement, l'utilisateur se connecte une
   fois à Terminal Learning ; une RPC qui vérifie la signature du ticket (secret partagé avec le Vault,
   comme `record_verified_pass`) lie `(lti_platforms.id, sub)` à son compte, jamais `(iss, sub)` : deux
   inscriptions ne peuvent pas se faire passer l'une pour l'autre. Le rôle enseignant d'un cours vient
   des seuls rôles `membership` du contexte, pas du rôle d'établissement. Les lancements suivants le
   reconnaissent. Pas de clé `service_role`, pas de compte fantôme, consentement explicite.
   Mise en œuvre (lot 2a, migration 050) : `main.tsx` range le ticket dans `sessionStorage` et retire
   le fragment AVANT le démarrage de Sentry ; la page `/app/lti` demande la connexion puis un clic
   « Relier mon compte Moodle » ; `/api/lti/link` (même origine, JWT de l'utilisateur) lit le cookie
   `__Host-tl_lti_bind`, que la page ne peut pas lire, et appelle `link_lti_account(ticket, bind)` en
   tant qu'utilisateur. La fonction revérifie tout avec le secret Vault `lti_ticket_hmac` (= `LTI_SECRET`),
   consomme l'identifiant du ticket (`lti_ticket_uses`) et refuse un compte Moodle déjà lié à un autre
   compte. L'utilisateur voit et peut supprimer ses liens (RLS). 10 min de ticket : le temps de se
   connecter ; l'usage unique est garanti par la base.
   Réparation (migration 052) : un compte Moodle lié par erreur à un autre compte (session restée
   ouverte sur un PC d'école) se reprend depuis un nouveau lancement, par un clic explicite
   (`p_take_over`) : le ticket prouve la possession du compte Moodle, comme pour la première liaison.
   La reprise est refusée si le compte connecté a déjà un autre lien sur ce Moodle, et datée
   (`taken_over_at`) ; chaque reprise est journalisée (`lti_link_takeovers` : ancien et nouveau
   compte, sans aucun accès client). Le bouton nomme le compte connecté (« Relier ce compte Moodle à
   {email} ») et « Ce n'est pas mon compte » passe avant ; se déconnecter depuis la page jette le
   ticket, pour que la personne suivante sur un PC partagé doive relancer depuis Moodle. Le profil liste les liens (`get_my_lti_links`) et permet de les défaire ; la
   section reste cachée tant que `VITE_LTI_ENABLED` n'est pas `true`.
   Cours relié à une classe (lot 2b, migration 053) : chaque liaison vérifiée note pour 30 min ce
   que le lancement prouve sur le cours (`lti_course_grants` : rôle, identifiant du contexte Moodle).
   L'enseignant, avec ce seul droit, relie le cours à une de ses classes ouvertes
   (`link_lti_course`) ; un cours relié à la classe ouverte d'un autre enseignant est refusé, une
   classe archivée le libère. Un élève qui lance l'activité depuis un cours relié entre dans la classe,
   sans code. Le titre du cours n'est pas transporté : le ticket passe par l'URL, sans nom ni titre.
   Seul un compte `student` est inscrit, une seule fois par cours et par classe
   (`lti_course_enrolments`) : un élève retiré par l'enseignant n'est pas réinscrit au lancement
   suivant. Limites assumées : la classe fait confiance aux inscriptions du cours Moodle (quiconque y
   est inscrit y entre) ; tout rôle « Instructor » du cours (assistant, correcteur compris) peut relier
   le cours en premier, et seul l'archivage de la classe ou le support le libère ; déplacer le cours
   vers une autre classe laisse les élèves déjà inscrits dans l'ancienne.
   La vérification du ticket vit dans `lti_link_account_core` (fermée aux clients), que
   `link_lti_account` appelle avant de lire le cours.
4. **Nouvelle fenêtre conseillée dans Moodle** tant que `frame-ancestors` ne liste pas les Moodle
   enregistrés (en-tête statique) et que les cookies tiers sont bloqués.

## Conséquences

- SSRF : les URL du registre doivent être en `https`, sur un nom d'hôte public à point, sans IP
  littérale, `localhost`, `.local`, `.internal`, port ni identifiants (contrainte en base et
  `isPublicHttpsUrl` dans le code). Reste ouvert : un nom DNS qui résout vers une adresse privée. Sans
  gravité tant que seul `super_admin` écrit ; à fermer (résolution et refus des plages privées) avant
  d'ouvrir l'écriture aux `institution_admin`.
- Accepté : `lti_platform_config` est appelable avec la clé publique et confirme qu'un émetteur donné
  est inscrit (données publiques par nature : client_id, URL, déploiements).
- L'ancienne règle d'en-têtes `/(lti|api/lti)/(.*)` de `vercel.json` est retirée : écrasée par la règle
  générale (vérifié en prod), elle aurait permis à n'importe quel tenant `*.moodlecloud.com` d'encadrer
  ces pages si l'ordre avait changé. L'affichage dans un iframe Moodle se fera par un `frame-ancestors`
  propre aux plateformes inscrites (lot 4).

- Ajouter une école = une ligne en base, pas une PR.
- Le code du flux (`src/lib/lti/oidc.ts`, `http.ts`, `verifyJwt.ts`) est empaqueté avec `jose` dans
  `api/_lti/lti-core.mjs` (même raison que le worker de rejeu : le bundler Node de Vercel ne suit pas
  les imports `.ts` entre fichiers). Les fonctions `api/lti/login.ts` et `launch.ts` ne font que la
  porte `LTI_ENABLED` et le chargement.
- La table `lti_launches` (migration 013) supposait `service_role` : elle n'est pas utilisée. Le rejeu
  d'un jeton est bloqué par le `nonce` lié au cookie ; un journal signé viendra avec la liaison (lot 2).
- Limite assumée : un Moodle compromis peut signer des lancements pour ses propres utilisateurs. Il ne
  peut rien pour un autre Moodle, ni pour un compte Terminal Learning que personne n'a lié.
- Depuis le 25 décembre 2026, un Moodle s'inscrit avec son école (`lti_platforms.institution_id`), et un
  cours ne se relie qu'à une classe de cette école (migration 060). La colonne reste facultative en base.

## Lots

1. Registre, connexion OIDC, lancement vérifié (ce lot).
2. Liaison du compte (2a, page `/app/lti`), puis cours Moodle relié à une classe (2b).
3. Notes renvoyées au carnet de notes Moodle (AGS). 3a (migration 055) : chaque lancement d'élève
   garde la ligne du carnet de notes de l'activité (`lti_ags_targets`), seulement si Moodle accorde le
   droit d'y écrire et si l'URL est en https sur l'hôte même du Moodle ; `lti_platforms.auth_token_url`
   (même hôte) ; l'outil signe ses demandes de jeton avec sa propre clé RS256 (`LTI_TOOL_PRIVATE_KEY`,
   PKCS#8, variable d'environnement Vercel, jamais dans le dépôt) et publie la clé publique sur
   `/api/lti/jwks` (URL du jeu de clés à donner à Moodle). `src/lib/lti/ags.ts` envoie un score et
   refuse toute URL hors de l'hôte du Moodle. Un lancement sans ce droit efface l'ancienne ligne ; si le
   ticket dépasse 4096 caractères, la ligne est abandonnée plutôt que la liaison. 3b (migration 056) : après
   une leçon vérifiée, `api/verify-lesson` appelle `my_lti_grade_targets()` avec le JWT de l'élève (lignes de
   ses comptes Moodle liés, par `auth.uid()`, et ses leçons vérifiées par le serveur), puis
   `src/lib/lti/grade.ts` (paquet `api/_lti/lti-grade.mjs`) envoie à au plus deux lignes le score « leçons
   vérifiées / toutes les leçons du cours », le même total que la page de classe de l'enseignant. Rien ne
   vient du navigateur. Un hôte Moodle qui se résout vers une adresse privée, de bouclage ou link-local est
   refusé ; risque résiduel : la résolution DNS peut changer entre ce contrôle et l'appel (rebinding), accepté
   tant que seul un super admin inscrit un Moodle. L'envoi tient dans le temps restant de la fonction (5 s au
   plus, chargement du paquet compris) ; à échéance, tout appel en cours est interrompu. Ses échecs ne changent
   pas la réponse (la leçon reste vérifiée) et laissent une ligne de journal à mots fixes, sans URL ni identité.
   La date du score est prise avant la lecture en base : de deux envois concurrents, Moodle garde le plus haut.
   La réponse à l'élève attend l'envoi (5 s au plus) ; l'envoyer après la réponse demanderait `waitUntil`
   (`@vercel/functions`), écarté pour ne pas ajouter de dépendance tant que seuls des élèves liés à Moodle
   attendent. Limites assumées : chaque activité Moodle reçoit la note de tout le cours (une activité par cours) ;
   le total suit le nombre de leçons du site ; seules les deux lignes les plus récentes sont notées ; un script
   qui rejoue les solutions publiques peut atteindre 100 % (limite d'ADR-010, désormais visible dans un carnet).
   Les épreuves métier n'envoient rien pour l'instant.
   Rotation de clé : publier l'ancienne et la nouvelle côte à côte au moins 5 minutes (cache du jeu de clés).
4. Écran d'inscription d'un Moodle, guide `docs/lti-install.md`, essai sur un vrai Moodle, mise en service.
   4a : section « Moodle des écoles » du panneau administrateur (`/app/admin`, cachée tant que
   `VITE_LTI_ENABLED` n'est pas `true`) : valeurs à coller dans Moodle, liste avec activation, formulaire qui
   construit la ligne du registre à partir de l'adresse du Moodle (chemins fixes `/mod/lti/auth.php`,
   `certs.php`, `token.php`), inscrite désactivée. Écriture directe dans `lti_platforms` : la RLS de 046 la
   réserve au super_admin, les contraintes de 046 et 055 revérifient les URL. Pas de nouvelle migration.
   `/privacy` décrit les données Moodle et les cookies techniques. Migration 057 : URL de connexion et de clés
   sur l'hôte même du Moodle, identifiants de déploiement de 255 caractères au plus, colonnes du carnet de
   notes effacées quand le lien Moodle est défait ou le compte supprimé. La récupération des clés du Moodle
   refuse aussi un hôte qui se résout vers une adresse privée. Reste : pas de journal des écritures du
   super_admin dans le registre (seulement `updated_at`).
   À la mise en service : appliquer 046, 050, 052, 053, 055, 056 et 057 AVANT d'activer `LTI_ENABLED` (l'API appelle la
   fonction à trois arguments), et activer `VITE_LTI_ENABLED` en même temps, sinon la page promet un
   écran du profil qui reste caché. Créer aussi la paire de clés de l'outil (`LTI_TOOL_PRIVATE_KEY`).
   Tout cela tient dans un script, `scripts/ops/enable-lti.ps1`, lancé sur le PC de Thierry : migrations
   dans l'ordre (une migration déjà présente est sautée), secret Vault `lti_ticket_hmac` = `LTI_SECRET`, clé
   RSA 2048 générée en mémoire, variables Vercel de production ; aucun secret affiché. Puis redéploiement de
   la production, et `/api/lti/jwks` doit servir une clé.
