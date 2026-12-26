# Troubleshooting — Problèmes d'authentification

## Étudiant ne peut pas se connecter

| Symptôme | Cause probable | Solution |
|----------|---------------|----------|
| « Adresse ou mot de passe incorrect » | Mot de passe oublié, ou mauvaise méthode de connexion | « Mot de passe oublié ? », ou le bouton GitHub/Google si le compte vient de là |
| Boucle de redirection OAuth | Cookie tiers bloqué | Activer les cookies tiers OU utiliser email/password |
| "Compte suspendu" | Suspension admin | Contacter le super admin |
| Email de vérification non reçu | Spam / délai | Vérifier spam ; « Mot de passe oublié ? » envoie un nouveau lien |
| Token expiré | Session >7 jours | Se reconnecter normalement |

## Enseignant — accès classe refusé après approbation

1. Vérifier que le statut est bien `teacher` (pas `pending_teacher`) dans Supabase Dashboard
2. Si `pending_teacher` : approbation non encore traitée → voir `docs/processes/teacher-approval.md`
3. Si `teacher` mais accès refusé : vérifier les RLS policies sur la table `classes`
4. Forcer un refresh de session : déconnexion + reconnexion

## Callback OAuth échoue (/auth/callback)

- Vérifier que l'URL de redirection est dans la liste Supabase Auth → URL Configuration
- URLs autorisées : `https://terminallearning.dev/auth/callback` + `http://localhost:5173/auth/callback`
- Uniquement des adresses exactes, jamais de `*` : un lien envoyé vers un domaine qui n'est pas à nous donnerait le compte. Pour essayer une preview, ajouter son adresse complète, puis la retirer

## Reset de mot de passe ne fonctionne pas

Parcours : « Mot de passe oublié ? » dans la fenêtre de connexion → e-mail → `/auth/callback` → nouveau mot de passe.

| Symptôme | Cause | Solution |
|----------|-------|----------|
| « Ce lien n'est plus valable » (`otp_expired`) | Lien expiré, déjà utilisé, ou remplacé par un plus récent | Redemander un lien ; pour un nouveau compte, essayer d'abord de se connecter |
| Un lien refusé moins d'une heure après la demande, ou seulement sur un autre appareil | Les modèles d'e-mails de Supabase sont revenus à `{{ .ConfirmationURL }}` | Recoller ceux de `supabase/email-templates/` |
| Rien ne s'affiche comme erreur, mais aucun e-mail | Compte inexistant, lien déjà envoyé il y a moins d'une minute, ou envoi en panne : l'écran répond toujours la même chose, exprès | Vérifier l'adresse et les courriers indésirables, puis Supabase → Authentication → Logs |
| Le lien ouvre l'accueil au lieu de la page | Page rechargée avant l'envoi du mot de passe : le jeton ne reste qu'en mémoire | Recliquer sur le lien de l'e-mail |
| Adresse confirmée, mais aucun mot de passe ne marche | Page fermée avant d'enregistrer : le premier mot de passe s'efface quand l'adresse est confirmée (migration 064). Pareil si le compte est confirmé à la main depuis Supabase | « Mot de passe oublié ? » |
| « Te voilà de retour », sans champ de mot de passe | Compte GitHub ou Google, sans mot de passe | Utiliser le bouton GitHub ou Google |
| Aucun e-mail pour personne | Envoi en panne, ou limite atteinte (100 e-mails par jour chez Resend, limite horaire chez Supabase) | Supabase → Authentication → Logs, puis Resend → Emails, puis réglages SMTP |

Textes des e-mails et réglages d'envoi : [`supabase/email-templates/README.md`](../../supabase/email-templates/README.md). Le lien qui confirme un nouveau compte ouvre la même page `/auth/callback`.
