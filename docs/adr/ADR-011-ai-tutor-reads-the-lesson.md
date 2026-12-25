# ADR-011 — Le tuteur IA lit la leçon, et ne résout jamais l'exercice

**Date** : 21 décembre 2026
**Statut** : Accepté
**Décideurs** : Thierry (demande : design à refaire, connaissances à jour) et Claude, à qui les choix techniques sont délégués.

## Contexte

Le tuteur ne recevait que le titre de la leçon. Il refusait le « code offensif » alors que le module Sécurité offensive existe, et son mode direct pouvait donner la commande de l'exercice, que les nouveaux exercices demandent justement de trouver seul. Le panneau floutait toute la page : impossible de lire la leçon en posant une question.

## Décision

1. **Contexte** : `lessonContext.ts` envoie la théorie et l'énoncé, dans l'environnement et la langue de l'élève. Liste blanche : ni indice, ni message de réussite, ni essais de l'élève. `platformContext.ts` ajoute les titres des leçons et les limites du simulateur, vérifiées contre le moteur par un test. Les deux ne partent qu'avec la dernière question, pas avec l'historique.
2. **Prompt `tutor/v1.2.0`** : jamais la commande complète de l'exercice, ni la solution d'une épreuve, ni un drapeau, dans les deux modes. Les notions de sécurité des leçons sont expliquées, sur la cible fictive seulement.
3. **Consentement v2** : il annonce l'envoi du texte de la leçon. L'accord précédent est redemandé.
4. **Modèles** : Sonnet 5.6 par défaut, Haiku 5.5 (économique), Opus 5.6 ; Gemini 3.8 Flash remplace 3.6. Un choix enregistré suit sa famille. *(Remplacé le 25 décembre 2026 : voir [`2026-12-25-modeles-du-tuteur.md`](../strategy/2026-12-25-modeles-du-tuteur.md).)*
5. **Panneau** : modal plein écran sur téléphone seulement. Ailleurs la page reste lisible et utilisable ; à partir de 1536 px, elle se resserre pour lui faire une colonne.

## Suite : prompt `tutor/v1.3.0` (24 décembre 2026)

Python, les éditeurs plein écran et la plupart des missions (aucune commande donnée) sont arrivés après la v1.2.0. Contrôle sur les 134 leçons, en français et en anglais, pour les trois systèmes : le tuteur reçoit bien chaque théorie et chaque énoncé, sans coupure. Ses consignes, elles, avaient trois trous :

- Python et les éditeurs (nano, vim, edit) n'étaient cités nulle part, il pouvait donc refuser d'en parler. Ils sont maintenant dans son périmètre.
- Seule « la commande complète » était interdite. La ligne corrigée d'un programme ou d'un réglage, et la suite de touches qui résout l'étape dans un éditeur, le sont aussi, même morceau par morceau. Enregistrer ou quitter un éditeur s'explique librement. L'interdiction des attaques prêtes à l'emploi nomme aussi les scripts et les programmes.
- Dans une mission, il nomme la commande en dernier recours, après le but et la notion à relire.

Les cibles fictives sont toutes les adresses en `.example` des leçons, pas seulement `boulangerie.example`.

## Risques résiduels

- Un prompt n'est pas une barrière technique : un élève obstiné peut obtenir une commande d'un modèle. Les réussites qui comptent (épreuves) sont vérifiées par le serveur, pas par le tuteur.
- L'énoncé d'une leçon peut encore contenir sa commande, tant que tous les exercices ne sont pas revus.
