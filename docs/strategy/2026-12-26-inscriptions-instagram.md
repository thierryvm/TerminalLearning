# Inscriptions venues d'Instagram (26 décembre 2026)

**Demande de Thierry :** savoir si Instagram améliore le trafic et les inscriptions. L'audit du 26 décembre a montré quelques visites de plus, mais rien ne reliait un compte à sa source.

**Choix :** un nombre par semaine (`sign_up_sources`, migration 065), augmenté de 1 quand une inscription suit la page `/reels`. Ni compte, ni adresse IP, ni heure, ni jour : avec quelques inscriptions par semaine, un jour précis pourrait désigner quelqu'un. L'espace admin affiche huit semaines, le nombre total de comptes créés à côté.

**Écarté :**

- Noter la source dans le profil de l'élève : plus précis, mais c'est une donnée personnelle de plus pour une simple statistique.
- Les paramètres d'Instagram dans Vercel (`utm_source`) : lisibles seulement avec une offre payante, et ils comptent des visites, pas des inscriptions.
- Un cookie ou un stockage durable pour compter les retours des jours suivants : il faudrait demander le consentement.

**Comment :** le passage par `/reels` (ou par la leçon d'une astuce) est gardé en mémoire tant que le site reste ouvert dans l'onglet, et jamais écrit dans le navigateur : la page Confidentialité dit que ce qui y est gardé sert le visiteur, et c'est la raison pour laquelle il n'y a pas de bandeau de consentement. Google et GitHub font quitter le site ; seule une inscription lancée depuis la leçon d'une astuce est alors comptée, grâce à l'adresse de cette leçon (`?from=reels`), déjà gardée pour y ramener l'élève. L'appel part sans la session du nouveau compte : les journaux de l'hébergeur ne reçoivent pas l'identifiant de ce compte avec le mot « reels » (ils voient toujours une adresse IP, comme pour toute requête). Rien n'est envoyé depuis une preview, ni quand la mesure d'audience est coupée.

**Limites :**

- C'est une estimation. Quelqu'un qui voit une vidéo et revient un autre jour n'est pas compté, ni une inscription Google ou GitHub lancée ailleurs que depuis la leçon d'une astuce.
- Une inscription par e-mail est comptée à l'envoi du formulaire, avant la confirmation de l'adresse. Refaire la demande avec la même adresse ne compte pas deux fois.
- Une semaine avec un seul compte créé, venu d'Instagram, le désigne quand même au super administrateur.
- Le comptage commence par une semaine complète : jusqu'au premier lundi, le panneau dit « non compté ».
- N'importe qui peut appeler la fonction et gonfler le nombre. Il est indicatif, et l'affichage ne dépasse jamais le nombre de comptes créés dans la semaine.
