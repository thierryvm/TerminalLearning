# La même affaire, des deux côtés : le testeur, puis le défenseur

> Décision du 27 décembre 2026. Origine : Thierry, le 26 décembre, « les 2 parcours dans les 2 sens, ce serait vraiment génial ça ».

## L'idée

Le soir, l'élève teste une petite entreprise avec son accord. Le matin, il passe de l'autre côté : dans les traces de la nuit, tout ne vient pas du testeur. Le lien entre les deux missions est une empreinte SHA-256 : notée le soir comme preuve, elle désigne le matin la sauvegarde saine.

L'affaire : l'Atelier Verdier, sept personnes, un serveur de fichiers. Un script que tout le monde peut modifier, `photos`, est lancé chaque soir à 23:30 avec tous les droits. À 03:12, un compte oublié (`stagiaire`) y ajoute une ligne qui copierait les fiches de paie parmi les photos du site.

| | Mission 1, le testeur | Mission 2, le défenseur |
|---|---|---|
| Leçon | `securite-offensive/mission-atelier-soir` | `journaux/mission-atelier-matin` |
| Étapes | cadre, porte, preuve, alerte | trier, garder, restaurer, fermer, dire |
| Règle d'or | ne rien modifier chez le client | garder la preuve avant de réparer |

Les deux se jouent dans n'importe quel ordre : la seconde rappelle l'affaire en deux phrases et fournit le carnet du testeur.

## Examiné et écarté

Le scénario a été soumis à une relecture critique avant d'écrire une ligne de code.

- **Le fichier témoin déposé chez le client** : un testeur dont le mandat dit « lecture » n'écrit rien. L'empreinte prouve autant.
- **L'heure à noter avec `date`** : l'horloge du terminal est la vraie, elle contredirait l'histoire.
- **« Quelqu'un d'autre est venu » comme coup de théâtre** : `journaux/journal-web` et le niveau 3 du Hacking éthique le font déjà. L'exercice est de le prouver, pas de le découvrir.
- **Suivre l'attaque dans les journaux de chaque système** : trois journaux différents, donc trois missions. Un seul export texte suffit, le même partout.
- **« Prévenir le CCB sous 24 heures »** : une entreprise de sept personnes n'est a priori pas soumise à NIS2. La leçon parle de la plainte, et des 72 heures du RGPD si des données personnelles sont en danger.
- **Citer les articles du Code pénal belge** : un nouveau code est entré en vigueur en 2026, la référence vieillirait mal.

## Choix de contenu

- Les fichiers de l'affaire (mandat, planning, carnet, journal) utilisent peu de mots, les mêmes en français et en anglais : `READ`, `WRITE`, `RUN`, `COPY`. Le terminal ne traduit jamais le contenu d'un fichier.
- La ligne ajoutée au script est visible et sans effet : le terminal ne lance pas ces scripts.
- Le script modifié n'a pas encore tourné. Sinon, restaurer un fichier ne suffirait pas : il faudrait isoler la machine et la réinstaller, et la leçon le dit.
- Dans le carnet, la dernière ligne compte : une erreur se corrige en dessous, comme sur le papier. Personne n'a besoin de tout recommencer.

## Trouvé en route, corrigé

- `cp` et `Copy-Item` sur un fichier existant lui donnaient un nouveau propriétaire et de nouveaux droits. Vérifié avec GNU cp : ils restent.
- `icacls dossier\*` affichait des chemins à la façon de Linux, et ne savait pas changer plusieurs fichiers.
- `cp -r` par-dessus un dossier existant changeait aussi les droits de ce qui s'y trouvait, écrasait un fichier en lecture seule, et copiait un dossier fermé avec son contenu.

## Après la relecture et l'essai par un débutant

Un relecteur neuf et un élève qui ne connaît rien (Linux et Windows) ont rejoué les deux missions. Les deux ont été réussies sans la réponse. Corrigé ensuite :

- **Un « simple compte » qui pouvait tout faire** : `sudo` acceptait tout, et la faille n'avait plus de sens. Le testeur a maintenant un compte ordinaire sur les trois systèmes (`standardAccount`). Le défenseur, lui, est administrateur.
- **Deux scripts ouverts à tous, et rien pour choisir** : la consigne nomme `planning.txt`. Sous Linux et macOS, le système donne la même réponse là où la leçon précédente apprend à la chercher.
- **Des réponses justes refusées** (« lecture seule », « réserver à root », une erreur corrigée deux fois) **et des fausses acceptées** (« ne changez rien », une mesure oubliée).
- **« Jeter la sauvegarde de 06:00 »** : c'est une preuve. On la garde à part.
- **Bloquer le compte à la fin** : en vrai, on le fait d'abord. La leçon le dit.

Laissé tel quel : `ls -l` affiche la même date pour tous les fichiers, le terminal ne garde pas l'heure des modifications.
