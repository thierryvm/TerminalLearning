# Moodle et établissements : décisions du 25 décembre 2026

Suite à l'essai sur un vrai Moodle, en présence de Thierry. Les idées ont été soumises à une relecture socratique avant de trancher.

## Ce que l'essai a montré

Moodle 5.3 de démonstration, remis à zéro chaque heure :

- Moodle inscrit mais désactivé : lancement refusé. Activé : lancement accepté.
- Compte Moodle d'un élève relié à un compte Terminal Learning, leçon refaite et vérifiée par le serveur, note reçue dans le carnet (5,22 sur 100).
- Second compte Moodle de la même école sur le même compte Terminal Learning : refusé, c'est voulu.
- **Pas essayé** : relier un cours à une classe. Il faut un compte enseignant, et le compte d'administrateur est refusé par conception.

## Décisions

| Sujet | Décision | Raison |
|---|---|---|
| Guide « en vidéo » (idée de Thierry) | Pas de vidéo. Un pas-à-pas écrit d'abord, puis des captures annotées, produites automatiquement depuis la vraie application. | Une vidéo devient fausse au premier changement d'écran et se refait à la main, en deux langues. Une capture générée se refait toute seule. |
| Écrans de Moodle | Décrits en texte, sans capture. | Ils changent selon la version et la langue de Moodle. |
| Messages d'erreur | Expliqués dans le guide, cités mot pour mot. Un test compare les citations aux vrais textes. | Un enseignant ou un élève doit s'en sortir sans écrire au support. |
| Vérifier une école | Une fois, par écrit : un code envoyé à l'adresse officielle affichée sur le site de l'école, à renvoyer depuis le compte qui a fait la demande. Pas d'appel téléphonique (refusé par Thierry). Le domaine du Moodle est un indice de plus. | Un courriel reçu ne prouve rien, des élèves ont souvent une adresse de l'école, et un Moodle hébergé n'est pas sur son domaine. Le code prouve que l'école a dit oui. Écarté : un fichier ou un enregistrement DNS sur le domaine, trop technique pour un secrétariat. Procédure : [`docs/lti-install.md`](../lti-install.md). |
| Vérifier un enseignant | L'administrateur de l'établissement valide les siens. | Lui connaît ses collègues, pas nous. |
| Croire le rôle « enseignant » envoyé par Moodle | Pas maintenant. À proposer à part, comme changement de sécurité. | Cela donnerait un rôle sans validation humaine. |
| Retirer un Moodle | Bouton dans le panneau administrateur, avec confirmation. | L'inscription d'essai ne pouvait être que désactivée. |

## Ce qui manque pour qu'un établissement se gère seul

Constat dans le code, le 25 décembre 2026 :

- la page `/app/institution` permet à l'administrateur d'une école de valider ou refuser ses enseignants, sans toucher aux autres écoles ;
- créer une école et nommer son administrateur se fait encore à la main dans la base ;
- un enseignant n'a aucun moyen de rejoindre son école : sa demande n'arrive donc jamais à son administrateur.

C'est le chantier suivant, demandé par Thierry le même jour. Il touche aux rôles et à la base : relecture de sécurité et accord écrit avant la production.

## Points relevés par les relectures, à traiter ensuite

- Retirer un Moodle ne laisse pas de trace dans `admin_audit_log`, et efface le journal des reprises de liens : déclencheur à ajouter.
- Un lancement de plus de 10 minutes affiche « Ce lien ne marche que dans le navigateur… » au lieu de « Ce lancement a expiré » : le cookie part en même temps que le ticket.
- `donnees/python`, exécutée dans le navigateur, compte dans le total de la note alors que le serveur ne peut pas la vérifier.
- Deux durcissements de l'audit du même jour : gardes de base contournables par `set_config` (non atteignable par l'API), et adresse du Moodle résolue deux fois avant l'envoi d'une note.
