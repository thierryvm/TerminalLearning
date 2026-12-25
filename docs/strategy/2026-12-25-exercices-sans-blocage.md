# Des exercices où l'on peut chercher sans être bloqué

> Décision du 25 décembre 2026. Origine : Thierry a fait une leçon du module « Dépanner un poste » et s'est retrouvé bloqué. Règle qui en sort : un débutant ne doit pas rester perdu trop longtemps.

- **Explorer n'est pas se tromper.** `ls`, `cd`, `cat` ou une commande qui ne change rien ne comptent pas comme un essai (`src/app/data/exerciseHelp.ts`). Quatre explorations pèsent quand même un essai : celui qui cherche longtemps est bloqué lui aussi, l'aide doit finir par arriver.
- **L'aide là où l'on tape.** Boutons « Indice » et « Voir la réponse » au-dessus du terminal, en plus de ceux sous la consigne. Sur téléphone, on ne voit qu'un des deux volets.
- **Le terminal se garde** (`src/app/lib/lessonWork.ts`), par leçon et par système, dans le `sessionStorage` : il vit autant que l'onglet. Écarté : le garder dans le compte, qui demanderait une table et ferait voyager des commandes sans besoin. Un autre compte sur le même ordinateur ne voit jamais ce travail.
- **Petits rappels** (`src/app/data/reminders/`). Ils ne sont pas écrits leçon par leçon : la réponse dit ce que l'exercice demande, la théorie dit ce qu'elle explique, la différence est rappelée avec un autre exemple et un lien. Dans une mission, ils sont repliés.
- **Chaque système a ses textes.** `lessonSystemTexts.test.ts` refuse une commande d'un autre système qui n'est pas présentée comme telle.
- **Gardé pour plus tard : les cartes à réviser** (flashcards). Bonne idée pour la répétition, pas demandée pour l'instant. Les rappels couvrent le besoin immédiat.
- **Limites** : l'onglet fermé, le terminal d'une leçon non terminée est perdu. Un exercice réussi se refait avec « Réinitialiser ».
