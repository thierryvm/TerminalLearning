# Vitesse du site : audit du 26 décembre 2026

Demande de Thierry : mesurer l'affichage et le chargement sur téléphone et sur ordinateur, puis corriger.

## Méthode

Chromium, dans deux conditions : un téléphone lent (Pixel 7 simulé, réseau de 1,6 Mbit/s avec 150 ms de latence, processeur ralenti 4 fois) et un ordinateur (10 Mbit/s, 40 ms). Le site en ligne a d'abord été mesuré ; le tableau compare ensuite deux versions servies par le même serveur local. Une mesure varie d'environ 10 % d'un essai à l'autre. Ce n'est pas un vrai téléphone.

## Ce qui n'allait pas

1. **Le texte disparaissait.** Une page arrive avec son texte, lisible en 1,6 seconde sur le téléphone lent. L'application la remplaçait par un rond de chargement avant d'être prête : la leçon `pwd` restait vide de 3,2 à 8,6 secondes sur le site en ligne. L'accueil était déjà protégé, pas les autres pages.
2. **Le lecteur était renvoyé en haut de la page** quand l'application prenait la place du texte, y compris sur l'accueil.
3. **Chaque page téléchargeait toutes les leçons** (300 ko compressés), même la confidentialité, pour compter les modules.
4. **Des outils jamais utilisés étaient livrés partout** : l'enregistrement de session et le formulaire d'avis de Sentry, le lecteur Markdown du tuteur.
5. **Une leçon verrouillée s'affichait ouverte un instant**, puis se fermait.
6. **Un bouton pressé trop tôt ne faisait rien** : « Se connecter », cliqué avant que l'application soit prête, était perdu.

## Avant et après

| Téléphone lent | Avant | Après |
|---|---|---|
| Leçon `pwd` : écran vide pendant le chargement | 4,9 s | 0 |
| Commande `grep` : écran vide pendant le chargement | 3,4 s | 0 |
| Tableau de bord affiché | 6,5 s | 3,8 s |
| Code de l'accueil | 822 ko | 339 ko |
| Code du tableau de bord | 919 ko | 469 ko |
| Code de la page de confidentialité | 806 ko | 324 ko |
| Code d'une leçon | 1 124 ko | 1 036 ko |

Une fois la page ouverte, tout répond vite sur ce téléphone lent : 40 ms au plus par lettre tapée, 72 ms pour la touche Entrée, 112 ms pour ouvrir le terminal ou le menu (seuil recommandé : 200 ms).

## Ce qui garde le résultat

- `scripts/vite-curriculum-outline.ts` : le sommaire du cours (`curriculumOutline`) est calculé à la construction. Elle échoue si l'accueil, le tableau de bord ou le menu rechargent les leçons, le moteur du terminal ou un outil inutilisé.
- Une page qui nomme ou compte des leçons importe `data/curriculumOutline`. Seules les pages qui montrent ou vérifient une leçon importent `data/curriculum`.
- Une nouvelle page passe par `lazyPage` dans `routes.ts` : son code est chargé avant de remplacer le texte servi.
- `public/early-click.js` retient le dernier bouton pressé sur la page servie, et `lib/earlyClick.ts` le presse de nouveau dès que l'application répond (5 secondes au plus, et seulement si le lecteur n'a ni défilé plus loin, ni de compte déjà ouvert). Les liens n'en ont pas besoin : ils marchent déjà.
- Si le code d'une page échoue à se charger, même réseau coupé, le texte servi reste à l'écran avec un bouton « Recharger ». Si ce code traîne sans échouer, le texte reste lisible, sans message.
- Pendant une mise en ligne, un fichier de `/assets/` peut répondre 404 quelques secondes, et le navigateur garde cette réponse sept jours : Vercel pose le même en-tête de cache sur un fichier présent et sur un fichier absent, et `vercel.json` ne permet pas de les distinguer. `public/asset-repair.js`, hors de `/assets/` et de l'application, redemande ces fichiers en contournant le cache (quatre essais en 43 secondes), puis recharge la page une fois qu'ils sont tous revenus, ou qu'une version plus récente de la page est en ligne. Tout bouton « Recharger » passe par `reloadWithFreshAssets` (`lib/assetRepair.ts`), sinon il retrouverait le même 404.

## Ce qui reste

- **Une leçon charge encore toutes les leçons du site (138 le 27 décembre).** C'est la seule refonte utile : couper `curriculum.ts` module par module. À faire après la file de PR qui modifie ce fichier.
- **`/story` et `/changelog`** envoient leur texte deux fois (page et code). Peu visitées : à reprendre seulement si leur audience grandit.

- **La liste `/app/reference`** ne garde pas la place du lecteur quand l'application démarre : la page servie et la page de l'application n'ont pas les mêmes blocs. Une fiche de commande, elle, la garde.
- **Recharger une page déjà lue** : si le lecteur remonte pendant le démarrage, il peut être ramené là où il était. Rare, et déjà présent avant ce chantier.

## Écarté

- Répondre aux fichiers absents par une fonction Vercel avec `no-store` : elle éviterait le 404 gardé, mais ouvre une route publique de plus à protéger, et la réparation dans la page suffit.
- Charger Supabase et Sentry plus tard : gain possible d'environ 110 ko, mais la connexion et le suivi des erreurs du démarrage en dépendent.
- Changer d'outil (Next.js) : les pages sont déjà servies avec leur texte ; une migration coûterait cher pour peu de gain.
