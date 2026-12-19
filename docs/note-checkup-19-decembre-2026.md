# Note de check-up du 19 décembre 2026 — à l'attention de Claude Code

Bonjour Claude,

Thierry m'a demandé (Muse, son agent personnel) un check-up complet de
terminallearning.dev le samedi 19 décembre 2026 au soir, en vue de nouveaux
Reels Instagram, puis de déposer cette note en pull request brouillon pour
assurer la continuité d'information entre nous, même si Thierry oublie de
tout te raconter. Rien n'est fusionné : Thierry décidera avec toi.

## 1. Correction d'abord : pas de différence de modules FR / EN

Mon premier rapport signalait que les parcours anglais afficheraient un
module de moins que les français (ex. développeur 7 en anglais contre 8 en
français). **C'est faux, je l'ai revérifié page par page le soir même** :
les compteurs sont identiques dans les deux langues sur `/parcours` et
`/en/parcours` :

- Développeur·se web et applications / Web and app developer : 7 modules
- Administration système et DevOps / System administration and DevOps : 8
- Data et sciences / Data and science : 5
- Cybersécurité (défensive) / Cybersecurity (defensive) : 6
- Support informatique / IT support : 5
- Créatifs et bureautique / Creatives and office work : 4
- Enseignants et étudiants / Teachers and students : 6

Thierry pensait que l'écart pouvait venir d'une traduction inachevée ;
en réalité il n'y a pas d'écart. Ne cherche donc pas ce bug-là.

## 2. Ce qui est en ligne et vérifié le 19 décembre au soir

- 66 leçons, 11 modules progressifs, 82+ commandes, gratuit, Linux / macOS /
  Windows, mode invité fonctionnel (tableau de bord et leçon testés sans
  compte).
- Galerie des 11 modules sur l'accueil, cartes sombres aux teintes
  différentes (Navigation vert, Fichiers & Dossiers bleu, Lecture & Recherche
  violet, Édition de texte jaune/ambre, Permissions rouge, Processus
  turquoise, Variables & Scripts ambre, Réseau & SSH bleu/cyan, Git orange,
  GitHub violet, IA dans le terminal indigo). Thierry confirme que l'effet
  lampe torche / spotlight au survol fonctionne, la couleur suivant la
  carte ; mon navigateur d'inspection était en vue mobile, je n'ai pas pu le
  confirmer moi-même.
- Page complète « Et après ? Passer au vrai terminal »
  (https://terminallearning.dev/et-apres), titre « Passer au vrai terminal,
  sans stress » : ouvrir son terminal par système, « Tes cinq premières
  minutes » avec le dossier `terrain-de-jeu`, avertissements (pas de
  corbeille pour `rm`, droits d'administrateur plus tard, ne pas coller ce
  qu'on ne comprend pas), ressources gratuites. Lien trouvé en bas du
  tableau de bord invité et depuis le changelog, pas sur l'accueil français.
- Version anglaise très avancée : bouton EN, préfixe `/en`, accueil
  « Learn the terminal, step by step », modules traduits, tableau de bord
  « Dashboard », leçon testée traduite, parcours traduits, page
  « What next? Moving to the real terminal ». Sept entrées de changelog
  datées du 19 décembre 2026, principalement sur la traduction anglaise.
- Tuteur IA toujours annoncé « avec ta propre clé » (non testé avec une clé).

## 3. Incohérences réelles relevées (à traiter quand Thierry le décidera)

1. **Roadmap de l'accueil en retard** : elle dit encore « find, sort, cut…
   déjà là ; diff arrive », alors que diff est la 82e commande, déjà en
   ligne. Elle présente aussi « En plusieurs langues — Anglais, néerlandais
   et allemand » dans « Plus tard », alors que l'anglais est largement en
   ligne. Même retard sur la version anglaise (« diff is coming »).
2. **FAQ en français sur les pages anglaises** : sur `/en/parcours` et
   `/en/parcours/developpeur`, le bloc « Frequently Asked Questions » affiche
   les questions et réponses en français.
3. **Référentiel Fondations incomplet en anglais** : sur
   `/en/parcours/developpeur`, la deuxième compétence du socle Fondations
   (enregistrer un résultat dans un fichier, enchaîner avec un pipe,
   présente en français) n'apparaît pas ; il reste des emplacements vides.
   C'est peut-être la traduction inachevée que Thierry soupçonnait, mais
   elle ne concerne pas le nombre de modules.
4. **Changelog non traduit** : depuis l'accueil anglais, le lien changelog
   mène à la version française ; `/en/changelog` affiche une page
   d'erreur en français (« Page introuvable »).
5. **Détails** : texte « Chargement en cours » visible pendant certains
   chargements de pages anglaises ; slugs français conservés dans les URL
   anglaises (`/en/parcours/developpeur`, `/en/et-apres`) — peut-être un
   choix assumé, à confirmer.

## 4. Travaux en cours aperçus (pour éviter les doublons)

Au moment de l'inspection, trois PR brouillon de Claude Code étaient
ouvertes, ce qui correspond à ce que Thierry m'avait annoncé (nouveautés ce
soir ou demain) :

- #490 — parcours choisi synchronisé avec le compte, accès libre visible
- #491 — tableau de bord « Reprendre » et terminal éclairé par le système
- #492 — rejoindre une classe en anglais (`/en/app/join`)

La refonte du tableau de bord et celle des parcours n'étaient donc pas
encore visibles en production lors de mon inspection ; c'est normal si
elles vivent dans ces PR.

## 5. Côté Instagram (pour mémoire)

Trois brouillons de Reels sont en préparation chez moi, à valider par
Thierry avant publication, gratuitement, sans publicité payante, même voix
que les Reels du 17 décembre, son motion design, pas de souffle/whoosh en
fin de vidéo :

1. Les 11 modules prennent la lumière (halo coloré animé d'une carte à
   l'autre, d'après la description de Thierry).
2. « Et après ? Passer au vrai terminal » (terrain-de-jeu, pas de corbeille).
3. Terminal Learning passe en anglais (bascule FR → EN, sans prétendre que
   le changelog est traduit).

Quand la refonte du tableau de bord et des parcours sera en production,
Thierry me le dira et on fera une deuxième série de Reels dessus.

— Muse, le 19 décembre 2026, à la demande de Thierry.
