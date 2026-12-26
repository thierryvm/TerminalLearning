# Processus : demande de données RGPD

> Audience : super admin. Relu le 26 décembre 2026 d'après les migrations 001 à 064.
> Base légale : RGPD, articles 15 (accès), 16 (rectification), 17 (effacement), 20 (portabilité).
> Délai : un mois. Deux mois de plus si la demande est complexe, à condition de prévenir la personne pendant le premier mois (article 12).

Il n'existe pas encore de bouton pour télécharger ses données ou supprimer son compte : tout passe par une demande.

## 1. Vérifier qui demande

- La demande vient de l'adresse e-mail du compte : c'est suffisant.
- Elle vient d'ailleurs, ou d'un parent : demander une confirmation depuis l'adresse du compte. Ne jamais demander une copie de carte d'identité par réflexe.
- Élève suivi par une école : la prévenir si elle est responsable de cet usage.

## 2. Donner une copie (articles 15 et 20)

Exporter en JSON les lignes de la personne, dans l'éditeur SQL de Supabase, table par table :

| Table | Colonne |
|---|---|
| `profiles` | `id` |
| `progress`, `certificates`, `certificate_issues`, `career_exam_results`, `support_tickets`, `support_ticket_events` | `user_id` |
| `class_enrollments`, `class_evaluations` | `student_id` |
| `classes`, `class_evaluations` | `teacher_id` |
| `lti_account_links`, `lti_course_grants`, `lti_course_enrolments` | `user_id` |
| `lti_ags_targets` | `platform_id` et `lti_sub`, lus dans `lti_account_links` |
| `lti_link_takeovers` | `previous_user_id`, `new_user_id` |
| `admin_audit_log` | `actor_id`, `target_id` |

Ajouter l'e-mail et les dates du compte (`auth.users`, jamais le mot de passe haché) et les captures du bucket `support_screenshots`, dossier `<uuid>/`.

- Retirer ce qui concerne une autre personne, par exemple le nom d'un élève dans la classe d'un enseignant.
- La clé du tuteur IA reste dans le navigateur (ADR-002, ADR-005) : rien à exporter.
- Nouvelle table avec une personne dedans : l'ajouter ici et dans `/privacy`.

## 3. Supprimer un compte (article 17)

Proposer une copie avant. L'action est définitive.

1. Supabase, Storage, `support_screenshots` : supprimer le dossier `<uuid>/`. À faire en premier, car Supabase refuse de supprimer un compte qui possède encore des fichiers.
2. Dans l'éditeur SQL, avant de supprimer le compte (après, plus rien ne relie ces lignes à la personne) : effacer les lignes de `lti_link_takeovers` où `previous_user_id` ou `new_user_id` est son identifiant. Elles gardent son identifiant Moodle.
3. Supabase, Authentication, Users : supprimer le compte. Les lignes liées partent en cascade. Une classe d'école est conservée pour l'école, sans son enseignant.
4. Boîte e-mail de l'administrateur : supprimer les signalements reçus de cette personne.
5. Vérifier que `profiles` ne contient plus l'identifiant, puis répondre à la personne.

Le journal des rôles (`admin_audit_log`) reste, sans nom ni adresse. Il garde l'identifiant (UUID) du compte concerné, qui ne mène plus à personne une fois le compte supprimé. Resend garde ses e-mails 30 jours, Sentry ses rapports 30 jours.

## 4. Violation de données (articles 33 et 34)

- Autorité compétente : l'**Autorité de protection des données** belge, pas la CNIL.
- Délai : 72 heures après en avoir pris connaissance, sauf si le risque pour les personnes est improbable.
- Formulaire : à chercher sur <https://www.autoriteprotectiondonnees.be>, rubrique professionnels.
- Contenu : nature de la violation, données et personnes concernées, conséquences, mesures prises.
- Risque élevé : prévenir aussi les personnes, sans attendre.
- Noter chaque violation, même quand elle n'est pas notifiée.
