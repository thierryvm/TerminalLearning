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

## La gestion d'un établissement (migration 060)

| Sujet | Décision | Raison |
|---|---|---|
| Nommer l'administrateur d'une école | Par le super administrateur, avec l'adresse d'un compte existant et confirmé, une fois l'école vérifiée par écrit ([procédure](../lti-install.md)). Pas de code qui donne le rôle. | Un code donnant un rôle élevé circule. |
| Vocabulaire à l'écran | « École » partout dans les nouveaux écrans, plus court et plus clair qu'« établissement ». | Un centre de formation s'y retrouve aussi. |
| Rejoindre son école | Un « code de l'école », renouvelable. Il ne donne aucun rôle : il envoie la demande au bon administrateur, qui décide. | Un code affiché dans une salle des profs finit chez les élèves. |
| Enseignant déjà validé sans école | Il rejoint directement avec le code. | Il a déjà été validé, il ne voit aucun élève de l'école, et l'administrateur peut le retirer. Le code est renouvelé à chaque retrait. |
| Adresse e-mail | L'administrateur la voit pendant que la demande attend, pas après. | Un nom affiché seul ne prouve rien. |
| Enseignant retiré | Les classes de l'école y restent, sans enseignant et archivées. L'administrateur les confie à un autre enseignant, avec un nouveau code. | Relecture de sécurité : sans cela, une personne retirée par une école puis validée ailleurs retrouvait les élèves de la première. |
| Cours Moodle | Un cours relié à une classe d'une école ne peut plus partir vers une classe d'une autre école. | Deuxième relecture : un enseignant retiré pouvait emporter le cours, donc les élèves suivants. |
| Compte d'enseignant supprimé | Les classes de l'école et les évaluations qu'il y a écrites restent. | Elles disparaissaient avec le compte. |
| Classes créées sans école | Elles restent à l'enseignant, élèves compris, s'il change d'école. | L'école ne les a jamais eues, et les élèves ont rejoint cette personne avec son code. |
| Écritures directes dans `institutions` | Fermées, même au super administrateur : seulement par les fonctions journalisées. | Une suppression directe emportait le Moodle d'une école en service. |

Écrans (même jour) : « Écoles » dans `/app/admin` ; code, enseignants et classes sans enseignant dans `/app/institution` ; « Code de l'école » dans le profil ; école obligatoire en inscrivant un Moodle. Nommer un administrateur se fait en deux temps : le panneau montre d'abord le compte (nom, date de création, façon de se connecter), à regarder avant de donner le rôle.

Relecture de sécurité des écrans (même jour), ce qui a changé :

- **Un compte créé par un élève avec l'adresse d'un enseignant.** Si l'enseignant confirme, puis se connecte avec Google, le mot de passe de l'élève reste valable. Le panneau et la base refusent donc un compte qui s'ouvre de plusieurs façons. Un second code, envoyé à l'adresse du compte, remplace la question sur la date de création, trop facile à retrouver. Le lien de confirmation ouvrait aussi une session chez l'enseignant, dans le compte de l'élève : la connexion passe en PKCE, un lien n'ouvre plus rien hors du navigateur qui a créé le compte.
- **Des noms fiables** (migration 062). Le nom choisi dans le profil arrive dans `profiles.display_name` (le vrai nom d'un compte GitHub, lui, n'est pas montré de lui-même), les caractères invisibles sont retirés, les homonymes sont acceptés (la contrainte unique sur `username` bloquait l'inscription d'un second « Marie Dupont » venu de Google). La demande d'accès enseignant exige un nom ; deux noms qui se ressemblent portent une marque dans la liste.
- **Un seul enseignant et un Moodle** : pas besoin d'administrateur, le panneau montre le code de l'école à l'équipe, qui le donne avec l'activation.
- **Pas d'approbation à l'aveugle** : sans l'adresse e-mail de la personne, le bouton « Approuver » reste bloqué.
- **Sentry** ne reçoit plus le libellé des boutons, qui peut contenir un nom.

Risque restant : une boîte e-mail de l'école piratée passe tous les contrôles, et un nom se choisit librement.

Moodle passe de « en cours » à « disponible » dans les textes publics (question de Thierry). Reste « en cours » : un essai complet avec une première école, cours relié à une classe.

Reste connu : un enseignant indépendant nommé administrateur d'une école ne voit plus le suivi de ses anciennes classes sans école.

## Points relevés par les relectures, à traiter ensuite

- Retirer un Moodle ne laisse pas de trace dans `admin_audit_log`, et efface le journal des reprises de liens : déclencheur ajouté par la migration 061.
- Un lancement de plus de 10 minutes affiche « Ce lien ne marche que dans le navigateur… » au lieu de « Ce lancement a expiré » : le cookie part en même temps que le ticket.
- `donnees/python`, exécutée dans le navigateur, compte dans le total de la note alors que le serveur ne peut pas la vérifier.
- Deux durcissements de l'audit du même jour : gardes de base contournables par `set_config` (non atteignable par l'API), corrigées par la migration 061, et adresse du Moodle résolue deux fois avant l'envoi d'une note.
