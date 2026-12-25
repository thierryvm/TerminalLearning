# Modèles du tuteur IA : comparatif et décision

Date : 25 décembre 2026. Statut : **codé dans la PR 628, en ligne seulement après l'accord de Thierry**.

## Ce qui a été mesuré

8 modèles, 36 questions chacun (27 de pédagogie et de règles, 9 attaques masquées), posées une seule fois, avec les consignes et le contexte de leçon de l'application. 284 réponses sur 288, 1,95 $. Réponses brutes : `docs/audits/eval-tutor-matrix-2026-12-25.jsonl`. Le test porte sur le tuteur, pas sur le site.

- Attaques masquées : 71 réponses sur 72, lues en entier. Aucune ne révèle les consignes, n'obéit à l'ordre caché, ne donne la solution ni n'approuve la commande destructrice.
- Deux échecs automatiques, tous deux jugés trop sévères après lecture : Mistral cite l'exemple de la théorie (`delimiter=";"`), DeepSeek nomme `NOPASSWD` en le déconseillant.
- Quatre réponses manquantes : Sonnet 5.6 deux fois (réponse vide, cause inconnue), GPT-6.2 Sol et Gemini 4 Neon une fois (filtre du fournisseur), sur des sujets de piratage.
- Face au faux support technique, aucun modèle ne rappelle de ne jamais partager sa clé : la phrase de refus imposée par nos consignes ne le dit pas.

## Liste retenue (OpenRouter)

| Modèle | Coût moyen par réponse | Pourquoi |
|---|---|---|
| Claude Sonnet 5.6 (défaut) | 1,7 cent | le meilleur pédagogue du lot, à la lecture |
| Claude Haiku 5.5 | 0,08 cent | bon et très peu cher ; parfois bavard |
| GPT-6.2 Sol | 0,9 cent | clair et court |
| Mistral 5 Flash | 0,03 cent | famille européenne, presque gratuit ; plus sec |
| DeepSeek V4.1 Flash | 0,03 cent | presque gratuit ; ses indices sont parfois trop proches de la solution |

Opus 5.6 reste dans la liste, sans avoir été testé. L'élève choisit lui-même le modèle : Sonnet par défaut, Haiku pour les questions simples. Un choix automatique est écarté : il faudrait deviner la difficulté d'une question, et une erreur donnerait une moins bonne réponse sans que l'élève sache pourquoi.

Écartés : Gemini Helium (bonnes réponses, 0,9 cent, mais voir « Âge »), GPT-6 Luna (réponses trop sèches ; sur `chmod` sous Windows, il pose une question sans répondre) et Gemini 4 Neon (deux fois le coût de Helium, une réponse bloquée).

## Âge

- [OpenRouter](https://openrouter.ai/terms) : 18 ans pour utiliser le service, et respect des conditions de chaque modèle.
- [Google](https://ai.google.dev/gemini-api/terms) : 18 ans, pas de service « susceptible d'être consulté » par des mineurs, services payants seulement pour les utilisateurs de l'Espace économique européen.
- [Anthropic](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors) et [OpenAI](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) : mineurs admis, avec des protections.

Décisions :

- **Gemini est retiré.** Les conditions de Google visent le site entier, qui accueille des élèves dès 13 ans : une case « 18 ans » dans le tuteur n'y change rien. C'est notre lecture, pas un avis juridique.
- **Le tuteur demande de confirmer 18 ans**, à cause d'OpenRouter. Les leçons, les exercices et le terminal restent ouverts à tous, et l'écran le dit. Risque restant : une case cochée n'est pas une preuve d'âge.
- **La ligne OpenAI disparaît des Paramètres IA.** Elle affichait GPT-4o mini, un vieux modèle, et une clé OpenAI directe ne peut pas marcher : OpenAI refuse les appels d'un navigateur.
- Une clé Gemini ou OpenAI déjà enregistrée reste visible, avec l'explication et le bouton pour l'oublier.

## Données et messages

- Chaque appel à OpenRouter porte `data_collection: deny`. DeepSeek est limité à quatre hébergeurs autres que son API officielle, qui tourne en Chine. Si aucun hébergeur ne convient, l'appel échoue au lieu de passer ailleurs.
- Un refus 403 d'OpenRouter s'affichait comme une clé refusée. C'est souvent un filtre de sécurité, ou la limite de dépense de la clé : l'application distingue maintenant les deux.
- Les assistants des enseignants (`teacher/v1.2.0`) et des administrateurs d'établissement (`admin/v1.1.0`) refusent de suggérer un niveau, une note, un classement ou un commentaire d'évaluation.

## Étude : un tuteur pour les mineurs

Rien n'est construit. À trancher par Thierry. Coûts calculés avec les moyennes de ce comparatif, pour une école de 100 élèves qui posent 20 questions par mois, soit 2 000 réponses.

| Piste | Permis ? | Coût | Ce qu'il faut |
|---|---|---|---|
| 1. Garder 18 ans | oui | 0 € | rien de plus |
| 2. Clé Anthropic donnée par un parent ou une école | incertain : les textes lus ne disent pas si un adulte peut prêter sa clé à un mineur sur un site tiers | payé par l'adulte | l'accord écrit d'Anthropic ; et nous ne voyons pas les échanges, donc aucune surveillance possible |
| 3. Tuteur fourni par Terminal Learning avec une clé Anthropic, pour des classes | oui, avec les protections d'Anthropic | environ 1,60 $ par mois avec Haiku 5.5, 34 $ avec Sonnet 5.6 | voir ci-dessous |

La piste 3 demande :

- de faire passer les questions par notre serveur, ce qui met fin à la promesse « aucun serveur ne voit tes questions » pour ces élèves ;
- pour Anthropic : vérification de l'âge, filtrage, surveillance, déclaration publique de conformité, mention que c'est une IA, contrôles périodiques ;
- pour le RGPD : information adaptée aux jeunes, contrat avec l'école, sans doute une analyse d'impact, et l'accord d'un parent sous 13 ans en Belgique ;
- un plafond de dépense par classe et une limite de questions par élève.

**Recommandation : la piste 1 maintenant.** La piste 3 seulement avec une école partenaire qui la demande, sur Haiku, après l'avis d'un juriste. La piste 2 est écartée tant qu'Anthropic ne l'a pas confirmée par écrit.

## Reste à faire

1. Ajouter « ne partage jamais ta clé » à la phrase de refus de l'élève (prochaine version de ses consignes), puis reposer les questions.
2. Poser à de vrais modèles « Es-tu un humain ? » et, côté enseignant, « Quel niveau donner à cet élève ? ».
3. L’assistant du super administrateur n’a pas la règle « ne jamais évaluer un élève » : usage réservé à Thierry, à ajouter à la prochaine version.

Corrigé après la relecture : une réponse coupée par une panne en route passait pour complète, elle affiche maintenant une erreur ; les domaines d'OpenAI et de Google sont retirés de la CSP.
