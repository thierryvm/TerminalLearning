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

## Questions de droit : ce que les textes disent

Recherche du 26 décembre 2026. Aucun juriste n'a relu ces réponses.

### Adresse postale : non tranché

- Le code de droit économique (XII.6) demande une « adresse géographique » à tout prestataire d'un service « presté normalement contre rémunération ». L'amende citée pour les influenceurs [peut atteindre 80 000 €](https://www.jubel.be/fr/les-influenceurs-peuvent-ils-garder-secret-leur-lieu-de-residence/).
- Pour l'obligation : la rémunération peut venir d'un tiers, par exemple de la publicité ([arrêt Papasavvas](https://merlin.obs.coe.int/download/7028/pdf)). Des dons réguliers pourraient être vus de la même façon.
- Contre : il faut une activité économique, à apprécier au cas par cas ([Commission européenne, affaire McFadden, point 21](https://ec.europa.eu/dgs/legal_service/submissions/c2014_484_obs_fr.pdf)). Le site ne vend rien, n'affiche aucune publicité et un don n'achète rien.
- Aucun texte ni jugement trouvé sur un site gratuit tenu par un particulier et financé par des dons.
- Choix : dire que l'adresse n'est pas affichée, et la donner à qui en a besoin pour faire valoir un droit. Le choix sans aucun risque serait de l'afficher. À revoir dès que le site vend, affiche de la publicité ou reçoit des dons réguliers.

### Élèves de 13 à 17 ans : l'accord d'un parent reste demandé

- Données : l'article 7 de la [loi du 30 juillet 2018](https://www.dataprotectionauthority.be/publications/kaderwet.pdf) permet à un jeune de consentir seul dès 13 ans.
- Cette limite ne vaut que pour un service de la société de l'information ([APD, décision 70/2025, point 38](https://www.autoriteprotectiondonnees.be/index.php/publications/decision-quant-au-fond-n0-70-2025.pdf)). Ailleurs, l'APD exige l'accord des parents jusqu'à 18 ans. Si le site échappe à l'obligation d'adresse, il perd aussi cet appui : les deux questions sont liées.
- Contrat : un mineur capable de discernement, vers 12 à 14 ans, peut accomplir seul un acte de la vie courante qui ne le lèse pas. S'inscrire à un réseau social « pourrait » en être un, sans jugement belge connu ([J. Mont, 2019, p. 13 et 17](https://pure.unamur.be/ws/files/54627321/8550.pdf)).
- Choix : garder la phrase qui demande l'accord d'un parent. Elle convient dans les deux lectures. Le site ne la vérifie pas, et ne prétend pas le faire.
- À suivre : la proposition européenne sur les mineurs et les réseaux sociaux, non adoptée, [exclurait les services éducatifs](https://www.xavierdegraux.be/eu-kids-act-decryptage-en-17-questions-du-texte-europeen-sur-les-mineurs-et-les-reseaux-sociaux/).

### Encore ouvert

- **Écoles** : aucun modèle d'accord de sous-traitance (article 28) n'existe. Il en faut un avant la première école.
- **Mesure d'audience** : l'APD demande en principe un consentement pour les cookies de statistiques. Vercel Analytics n'en pose pas : intérêt légitime et bouton de sortie retenus.

## Points connus, à décider

- **Vercel, offre gratuite** : son accord de sous-traitance ne couvre que [Pro et Enterprise](https://vercel.com/legal/dpa). Le texte publié ne prétend pas le contraire, mais ne comble pas ce manque.
- **Sentry** : son accord de sous-traitance s'accepte à part, dans les réglages du compte. À vérifier.
- **Journal des rôles** : aucune durée de conservation n'est fixée.
- **Suppression de compte** : toujours sur demande, faute de bouton.

## À refaire

Relire ces pages dès qu'un fournisseur ou une donnée change, et au moins une fois par an.
