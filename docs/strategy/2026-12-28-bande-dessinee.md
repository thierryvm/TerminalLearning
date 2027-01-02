# Notre histoire en bande dessinée (28 décembre 2026)

**Demande de Thierry :** mettre la BD en ligne, la montrer et la faire connaître. Maquette de lecture validée le 28 décembre.

**Choix :**

- Une page par langue, `/bd` et `/en/bd`, avec le même lecteur et un fichier de textes par langue (`comic.fr.json`, `comic.en.json`), chargé seulement sur sa page.
- Ordinateur : une planche à la fois. Téléphone : case par case, le dessin puis le vrai texte dessous. Une planche entière y serait illisible.
- Le texte est du texte : lu par les moteurs de recherche et les lecteurs d'écran, avec une description pour chaque dessin.
- Bloc sur l'accueil juste au-dessus des dons, lien en haut de « Notre histoire » et sur `/reels`, où mène le lien de la bio Instagram. Rien dans la navigation des leçons : la BD ne doit pas détourner un élève de son cours.
- Images en WebP servies par le site, sans service tiers. Un jour de cache, puis revalidation : une planche corrigée garde son adresse.
- La planche où l'on s'arrête est gardée dans le navigateur seulement (dit dans la page Confidentialité).

**Écarté pour l'instant :**

- Un bouton « Télécharger le PDF » : environ 26 Mo par langue. À ajouter depuis une version publiée sur GitHub si des lecteurs ou des enseignants le demandent.
- Un compteur de lecture ou un compte pour reprendre sur un autre appareil : une donnée de plus pour peu de service.

**À savoir :**

- Les deux langues ont les mêmes cases, dans le même ordre : `src/test/comic.test.tsx` compare les deux livres et vérifie chaque fichier d'image.
- Les images sont créées avec une IA (Gemini), et c'est écrit au pied des planches et de la page.
- Les images ajoutent environ 37 Mo au dépôt. Ne pas les republier en bloc pour une seule planche corrigée.

## Six planches refaites (2 janvier 2027)

Le même audit notait les dialogues 5 sur 10 et le rythme 5,5. Vérifié : une seule bulle en 69 planches, et Thierry presque absent des dessins quand Claude raconte. Thierry a accepté de remplacer les planches 39, 52, 61, 64, 65 et 66.

- Aucun dessin nouveau, aucune phrase nouvelle : des phrases déjà là passent en bulle ou en grande case. À la planche 39, la liste des dix commits devient leurs dix heures et une seule ligne lisible.
- « Une note dans un vrai carnet » passe de la planche 64 à la 61, avec le pont vers Moodle.
- Les dessins recadrés portent un nouveau nom (`c64-2b.webp`) : un texte neuf ne se retrouve jamais sous un dessin gardé en cache.

**Écarté :** les répliques et la dernière planche proposées par l'audit, jamais dites par Thierry, et une édition courte en 39 planches.
