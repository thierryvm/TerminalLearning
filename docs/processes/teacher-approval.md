# Processus : valider un enseignant

> Pour l'administrateur d'un établissement (`institution_admin`) et le super administrateur.
> État au 25 décembre 2026. La migration 060 ajoute le code de l'école ; ses écrans suivent.

## Qui décide

| La personne demande… | Qui voit la demande | Où |
|---|---|---|
| avec le code de son école | l'administrateur de cette école, et le super administrateur | `/app/institution` |
| sans code | le super administrateur seul | `/app/institution` |

1. La personne demande l'espace enseignant depuis son profil, avec une note de 10 à 300 caractères. Son rôle devient `pending_teacher` : elle n'a aucun droit de plus.
2. L'administrateur vérifie qu'il s'agit bien d'un collègue. Il voit l'adresse e-mail tant que la demande attend.
3. Il valide (`approve_teacher`) ou refuse (`decline_teacher_request`). Une demande refusée ou retirée quitte l'école.
4. Chaque décision est écrite dans `admin_audit_log`.

Aucun e-mail n'est envoyé : la personne voit la réponse dans son profil.

## Ce qui ne prouve rien

- Un nom affiché : chacun choisit le sien.
- Une adresse de l'école : les élèves en ont souvent une aussi.
- Le code de l'école : il circule. En cas de doute, le renouveler.

La bonne preuve est de demander à la personne, en vrai ou par la messagerie de l'école.

## Retirer un enseignant

`remove_institution_teacher` rend la personne élève, la sort de l'école et renouvelle le code. Les classes de l'école y restent, archivées et sans enseignant ; l'administrateur les confie à un autre enseignant (`assign_institution_class`), avec un nouveau code d'invitation, et c'est lui qui la rouvre.

## Nommer l'administrateur d'une école

Super administrateur seulement, après la preuve écrite décrite dans [`docs/lti-install.md`](../lti-install.md#nommer-ladministrateur-dun-établissement).
