# Pages légales : ce qui a été décidé, et ce qui reste ouvert

> Contrôle du 26 décembre 2026, demandé par Thierry. Ce n'est pas un avis juridique.

## Ce qui existe maintenant

| Page | Rôle |
|---|---|
| `/privacy` | Politique de confidentialité, complétée : responsable, bases légales, durées, délai de réponse |
| `/mentions-legales` | Éditeur, contact, hébergeur, propriété intellectuelle, signalement |
| `/conditions` | Règles d'usage, âge, responsabilité, écoles, tuteur IA, droit applicable |

L'écran de connexion renvoie aux conditions et à la confidentialité : le compte repose sur ce contrat.

## Contrôle avec Publiable

[Publiable](https://publiable.dev/) compose une politique à partir de sources datées. Comparée à la nôtre, sa sortie a montré :

- pas de nom de responsable, de base légale ni de délai de réponse (RGPD, articles 12 et 13) ;
- « aucune donnée personnelle n'est collectée » sans compte était faux : l'hébergeur reçoit l'adresse IP ;
- Resend est la société Plus Five Five, Inc. ; la liste des hébergeurs de Supabase a changé le 12 octobre 2026 ;
- Vercel et Sentry traitent aussi des données aux États-Unis, ou pour leur propre compte.

Publiable ne couvre ni les mentions légales, ni les conditions, ni les projets avec une IA. Ces parties ont été contrôlées à part. Le lien en bas des pages dit que c'est un outil du même auteur, ni certification ni avis juridique : une formule comme « certifié par » a été écartée, elle serait fausse.

## Textes et sources

- Code de droit économique, [articles I.18 et XII.6](https://etaamb.openjustice.be/fr/loi-du-15-decembre-2013_n2013011667.html) : nom, adresse géographique et e-mail d'un prestataire de « service presté normalement contre rémunération ».
- Code civil, article 5.89 ([commentaire](https://research.dial.uclouvain.be/bitstreams/3d31ea37-67e0-453a-a2ab-dafbb30aefcf/download)) : une clause ne peut pas exclure la faute intentionnelle ni l'atteinte à la vie ou à l'intégrité physique.
- Règlement sur les services numériques, [article 14](https://www.springlex.eu/fr/packages/dsa/dsa-regulation/article-14/) : règles claires, compréhensibles par des mineurs.
- APD, [liste de contrôle des cookies](https://www.autoriteprotectiondonnees.be/publications/checklist-cookies.pdf) : le stockage local compte comme un cookie ; ce qui est strictement nécessaire est exempté.
- [CNIL, capacité des mineurs en ligne](https://cnil.fr/recommandation-1-encadrer-la-capacite-dagir-des-mineurs-en-ligne) : un mineur ne peut en principe pas conclure seul un contrat. C'est la doctrine française, à confirmer en Belgique.
- Durées : [Sentry, 30 jours](https://docs.sentry.io/security-legal-pii/security/data-retention-periods/) sur l'offre gratuite ; [Resend, 30 jours](https://resend.com/security/gdpr) ; [empreinte Vercel, 24 heures](https://vercel.com/docs/analytics/privacy-policy).

## À faire trancher par un juriste

1. **Adresse postale.** Un site gratuit, bénévole, avec des dons, est-il un « service de la société de l'information » ? Si oui, une adresse est obligatoire.
2. **Élèves de 13 à 17 ans.** Le contrat suffit-il comme base légale, ou faut-il l'accord d'un parent ? Le site le demande, sans le vérifier.
3. **Écoles.** Aucun modèle d'accord de sous-traitance (article 28) n'existe encore. Il en faut un avant la première école.
4. **Mesure d'audience.** L'APD demande en principe un consentement pour les cookies de statistiques. Vercel Analytics n'en pose pas : intérêt légitime et bouton de sortie retenus.

## Points connus, à décider

- **Vercel, offre gratuite** : son accord de sous-traitance ne couvre que [Pro et Enterprise](https://vercel.com/legal/dpa). Le texte publié ne prétend pas le contraire, mais ne comble pas ce manque.
- **Sentry** : son accord de sous-traitance s'accepte à part, dans les réglages du compte. À vérifier.
- **Journal des rôles** : aucune durée de conservation n'est fixée.
- **Suppression de compte** : toujours sur demande, faute de bouton.

## À refaire

Relire ces pages dès qu'un fournisseur ou une donnée change, et au moins une fois par an.
