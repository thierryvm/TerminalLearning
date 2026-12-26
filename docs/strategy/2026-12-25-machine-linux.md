# Une vraie machine Linux : guide, essai et pilote

25 décembre 2026. Accord de Thierry pour le guide et un essai hors du site, puis, le soir même, pour ouvrir la page après des tests d'intrusion.

## Décisions

- **Guide d'abord** : `/et-apres` explique comment créer une machine Ubuntu avec Multipass (gratuit, mêmes commandes sur les trois systèmes).
- **SadServers** ajouté aux ressources : de vrais serveurs en panne, en anglais, partie gratuite limitée par jour.
- **Support informatique écarté du pilote** : ce métier vit surtout sous Windows.
- **Jamais d'attestation** sur ces exercices : le contrôle se fait chez l'élève, le serveur ne peut pas le rejouer.
- **Alpine écarté** : il n'a ni `systemctl` ni `apt`, que les leçons enseignent.

## Essai : Debian 12 dans v86

Image : noyau 6.1 `686`, systemd, nginx, nano, sudo, man. Panne : un point-virgule manquant dans la configuration de nginx.
Mesures dans Chromium, sur un serveur local avec débit simulé.

| Mesure | Seuil | Résultat |
| --- | --- | --- |
| Poids au premier lancement | 40 Mo | 19,5 Mo |
| Poids après toute la réparation | aucun | 37 Mo |
| Démarrage, 20 Mb/s, processeur ralenti 4 fois | 20 s | 10,3 s |
| Démarrage, 50 Mb/s, sans ralentissement | 20 s | 4 à 9 s |
| `systemctl`, `journalctl`, `apt` | les vrais | les vrais |
| Panne trouvée, réparée, vérifiée | oui | oui, sur les trois essais |

Isolation vérifiée : page en bac à sable, stockage du site inaccessible, requête vers l'extérieur bloquée par la CSP.

## Ce que l'essai ne dit pas

- **Vrai iPhone non testé** : seul un écran d'iPhone émulé dans Chromium l'a été.
- **Lenteur** : sur processeur ralenti, une commande prend 3 à 19 secondes.
- **Défaut de v86** à la reprise d'un état avec des fichiers fermés (`lib/9p.js`, `set_state`) : corrigé localement pour l'essai.
- **Durée de vie** : v86 est limité au 32 bits, Debian 12 reçoit ses correctifs jusqu'au 30 juin 2028.
- **Licences** : publier l'image oblige à fournir les sources des logiciels GPL.

## Pilote : `/app/machine`

Trois pannes pour l'Admin système : un réglage de nginx cassé, des droits trop fermés, un disque de sauvegarde plein. Fabrication et sécurité : [`machine/README.md`](../../machine/README.md).

- **Une page à part**, pas une leçon : 30 Mo ne se téléchargent qu'après un clic, et l'exercice ne compte ni dans la progression ni dans l'attestation.
- **Le contrôle juge l'état du serveur**, pas les commandes tapées. Il refuse `chmod 777`, nginx lancé en `root` et une ancienne sauvegarde effacée.
- **Les indices nomment l'outil ou l'endroit**, jamais la ligne à taper. Une réparation complète reste derrière un dernier bouton.
- **27 réparations, bonnes et mauvaises**, sont rejouées dans la vraie image à chaque fabrication (`machine/check-outages.mjs`), dont une copie `.bak` oubliée à côté du réglage et de fausses sauvegardes.
- **La page télécharge l'image, pas l'iframe** : une iframe sans origine n'a pas de cache, et chaque relance aurait repris 28 Mo du quota Vercel.
- **256 Mo de mémoire** : avec 128 Mo, `systemctl daemon-reload` échoue.

| Mesure, Chromium | Seuil | Résultat |
| --- | --- | --- |
| Téléchargé au démarrage | 40 Mo | environ 29 Mo |
| Démarrage sans ralentissement | 20 s | environ 4 s |
| Démarrage, processeur ralenti 4 fois | 20 s | 9 à 14 s selon la panne |

**Avenant à la règle du 1er octobre.** Un service qui tourne vraiment restait hors périmètre. Il ne l'est plus dans cette page seulement : le terminal des leçons reste un simulateur, et les outils de métier restent sur des labos externes.

## Tests d'intrusion avant l'ouverture

Demandés par Thierry, menés par des IA qui inventent leurs charges : d'abord en étant `root` dans la machine, puis en supposant l'iframe entièrement compromise.

- **Hors d'atteinte** : compte, cookies, stockage, progression, base de données, tuteur IA (absent de la page). Les requêtes web vers l'extérieur sont bloquées.
- **Corrigé** : `printf '\033[2147483647S'` figeait l'onglet, car xterm obéit au nombre sans le borner : l'écran refuse les nombres plus grands que lui. Une boucle qui affiche sans fin le figeait encore : la machine attend maintenant que l'écran ait dessiné (`printer.ts`). Un cadre qui répète ses messages ne peut plus arrêter une machine saine.
- **Fermé ensuite, à la demande de Thierry** : si l'émulateur lui-même avait cédé, son code aurait pu joindre un serveur et montrer l'adresse IP de l'élève, par WebRTC ou par `<link rel=prerender>`, que la CSP ne couvre pas. L'émulateur tourne maintenant dans un worker, sans page ni WebRTC, l'écran perd WebRTC avant de démarrer, et l'en-tête `Connection-Allowlist` ferme le reste dans Chrome et Edge 152 et suivants. Attaques rejouées dans Chromium 159 : plus aucune sortie.
- **Vu sur l'iPhone simulé** : dans un cadre sans origine, Safari 26 ne reconnaît pas `'self'` et bloquait les fichiers de la machine (corrigé dans la version suivante de WebKit). La CSP de `/vm/` nomme donc aussi `https://terminallearning.dev/vm/`. Changer de domaine demande de changer cette adresse.
- **Vu sur l'aperçu Vercel** : une adresse comme `/%76m/…` rend la page de la machine sans son isolation, avec l'origine du site. Elle refuse donc de démarrer hors de son bac à sable (`lockDown.ts`, `e2e/machine.spec.ts`). La machine elle-même ne démarre pas sur un aperçu protégé : son cadre n'a pas de cookies, et Vercel lui demande de se connecter.
- **Reste, sans effet connu** : il faudrait d'abord que l'écran (xterm, qui n'affiche que du texte) exécute du code étranger, ce qu'aucune attaque n'a obtenu. Ce code pourrait alors prendre le clavier de la page avec `window.focus()`, et, dans un navigateur sans `Connection-Allowlist` (Safari, Firefox, Chrome avant 152), ouvrir une connexion avec un `<link>`, comme `preconnect` dans Safari.
- **Sans conséquence** : un élève peut faire afficher « Réparé ! » à sa propre page ; rien n'est enregistré.
- **Téléchargements** : 40 par adresse et par 10 minutes ([`docs/vercel-firewall.md`](../vercel-firewall.md)). Cela ralentit un abus, sans l'empêcher depuis beaucoup d'adresses à la fois : 28 Mo par premier lancement, 100 Go par mois offerts. En dernier recours, `published` à `false` ferme la page.

Reste à faire : un essai sur un vrai iPhone.
