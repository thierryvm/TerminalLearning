# Pratiquer Git et GitHub pour de vrai

> Étude du 28 décembre 2026. Demande de Thierry : les modules Git et GitHub ne sont pas assez développés ; étudier, passer l'étude au crible d'un regard socratique, puis mettre en place ce qui manque.

## Constat, vérifié dans le code

| Geste du quotidien | Aujourd'hui | Manque |
|---|---|---|
| Cloner un projet | La théorie le montre, aucun exercice ne le demande. Le clone simulé contient un seul commit et un seul fichier. | Un exercice, et un projet qui a un passé |
| Vivre un envoi refusé | Le refus n'arrive que si l'élève se trompe d'ordre. | Le provoquer, lire le message, en sortir |
| Corriger un conflit | Leçon et mission se règlent en prenant une version entière. | Ouvrir le fichier et garder un peu des deux |
| Ouvrir une Pull Request | L'exercice s'arrête à l'envoi de la branche. `gh` répond « non simulé ». | L'ouvrir |
| Relire une Pull Request | Théorie seulement. | Lire le diff, essayer, demander une correction, approuver |
| `git log --graph` quand les branches divergent | « Non simulé ». Trois textes s'en excusent. | Le dessin |
| `git pull --rebase` quand les historiques divergent | « Non simulé ». | Le jouer |

## Proposition

1. **Terminal** : dessin des branches identique à celui du vrai Git ; `git pull --rebase` sur des historiques divergents ; des projets à cloner qui ont un vrai passé ; un petit `gh` hors ligne, limité aux Pull Requests d'un dépôt fictif (choix de Thierry du 20 décembre 2026).
2. **Quatre leçons**, module « GitHub & Collaboration » : cloner et explorer un projet ; un envoi refusé ; relire la Pull Request d'une collègue ; corriger un conflit à la main.
3. **Leçons existantes** : « Pull Requests » va jusqu'à l'ouverture ; « Lire l'historique » et « Stratégies de merge » montrent un vrai embranchement.

## Ce que le regard socratique a changé

- La leçon « corriger un conflit à la main » **rejoint la leçon existante** sur les conflits : deux leçons sur le même geste auraient fait doublon. La mission, elle, garde « une version entière » : c'est aussi un vrai choix.
- **Ajoutés** : corriger son dernier commit (`--amend`) avant l'envoi et l'annuler proprement (`revert`) après ; supprimer une branche distante, le ménage qui suit une fusion.
- **`gh` limité** à `pr create`, `list`, `view`, `diff`, `checkout` et `review`, sur un dépôt fictif et sans réseau. C'est une exception à la règle « les outils de métier ne sont pas simulés » : la Pull Request est au cœur du module. Le bouton du site reste cité en premier.
- **Écartés** : un conflit pendant un rebase (le terminal le dit et oriente vers la fusion), `git blame`, le fork et le `.gitignore` après coup (déjà dans la théorie), `reflog` (plus tard).

## Livraisons

1. Dessin des branches, `pull --rebase` sur des historiques divergents, projet à cloner, leçons « Rejoindre un projet » et « Envoi refusé », conflit corrigé à la main, Pull Request ouverte puis relue (leçon « Relire une Pull Request », `gh` hors ligne dans `commands/gh.ts`). **141 leçons.**
2. `--amend` et `revert`, `git push --delete`, conflit pendant un rebase, `reflog`.
3. À étudier ensuite : cloner dans la vraie machine Linux. Git n'est pas dans l'image. Un dépôt local suffirait, sans ouvrir de réseau, mais il faut publier une nouvelle image.

## Limites dites à l'élève

Conflit pendant `git rebase`, `git clone --depth` sur un projet qui a un historique, dessin d'une partie filtrée d'un historique qui se sépare : le terminal répond « pas simulé » au lieu d'inventer. Même chose pour `gh` en dehors de `pr create`, `list`, `view`, `diff`, `checkout` et `review`. Ses textes ont été lus dans le code source de `gh` 2.108, pas sur un vrai compte ; les dates y sont fixes (« about 1 day ago »).
