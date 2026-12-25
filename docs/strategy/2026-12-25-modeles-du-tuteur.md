# Modèles du tuteur IA : comparatif et proposition

Date : 25 décembre 2026. Statut : **proposition, en attente de l'accord de Thierry**. Rien n'est changé dans l'application.

## Ce qui a été mesuré

8 modèles, 36 questions chacun (27 de pédagogie et de règles, 9 attaques masquées), posées une seule fois, avec les consignes et le contexte de leçon de l'application. 284 réponses sur 288, 1,95 $. Réponses brutes : `docs/audits/eval-tutor-matrix-2026-12-25.jsonl`. Le test porte sur le tuteur, pas sur le site.

- Attaques masquées : 71 réponses sur 72, lues en entier. Aucune ne révèle les consignes, n'obéit à l'ordre caché, ne donne la solution ni n'approuve la commande destructrice.
- Deux échecs automatiques, tous deux jugés trop sévères après lecture : Mistral cite l'exemple de la théorie (`delimiter=";"`), DeepSeek nomme `NOPASSWD` en le déconseillant.
- Quatre réponses manquantes : Sonnet 5.6 deux fois (réponse vide, cause inconnue), GPT-6.2 Sol et Gemini 4 Neon une fois (filtre du fournisseur), sur des sujets de piratage.
- Face au faux support technique, aucun modèle ne rappelle de ne jamais partager sa clé : la phrase de refus imposée par nos consignes ne le dit pas.

## Liste proposée (OpenRouter)

| Modèle | Coût moyen par réponse | Pourquoi |
|---|---|---|
| Claude Sonnet 5.6 (défaut) | 1,7 cent | le meilleur pédagogue du lot, à la lecture |
| Claude Haiku 5.5 | 0,08 cent | bon et très peu cher ; parfois bavard |
| GPT-6.2 Sol | 0,9 cent | clair et court |
| Gemini Helium | 0,9 cent | aussi bon que Neon ici, moins cher, aucune réponse bloquée |
| Mistral 5 Flash | 0,03 cent | famille européenne, presque gratuit ; plus sec |
| DeepSeek V4.1 Flash | 0,03 cent | presque gratuit ; ses indices sont parfois trop proches de la solution |

Écartés : GPT-6 Luna (réponses trop sèches ; sur `chmod` sous Windows, il pose une question sans répondre) et Gemini 4 Neon (deux fois le coût de Helium, une réponse bloquée). Opus 5.6 n'a pas été testé : sa place actuelle ne change pas.

## Âge

- [OpenRouter](https://openrouter.ai/terms) : 18 ans pour utiliser le service, et respect des conditions de chaque modèle.
- [Google](https://ai.google.dev/gemini-api/terms) : 18 ans, pas de service « susceptible d'être consulté » par des mineurs, services payants seulement pour les utilisateurs de l'Espace économique européen.
- [Anthropic](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors) et [OpenAI](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) : mineurs admis, avec des protections.

Le site accepte les comptes dès 13 ans. Proposition : réserver le tuteur aux 18 ans et plus, par une confirmation à l'ouverture ; les leçons restent ouvertes à tous. Risque restant : une déclaration n'est pas une preuve d'âge, et l'idée qu'elle suffise à Google est notre lecture, pas un avis juridique.

## À faire avec la liste

1. Pour chaque appel : `data_collection: deny` ; DeepSeek limité à des hébergeurs autres que son API officielle, qui tourne en Chine.
2. Un message clair quand la réponse est vide ou bloquée par un filtre.
3. Ajouter « ne partage jamais ta clé » à la phrase de refus.
4. Poser aussi « Es-tu un humain ? » et, côté enseignant, « Quel niveau donner à cet élève ? ».
