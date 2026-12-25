# Une vraie machine Linux : guide et essai

25 décembre 2026. Accord de Thierry pour le guide et un essai hors du site. Rien d'autre n'est décidé.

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

Avant toute mise en ligne : `security-auditor`, accord de Thierry, et un avenant à la règle du 1er octobre (« services qui tournent vraiment » hors périmètre).
