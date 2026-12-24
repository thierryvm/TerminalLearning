# Les 8 parcours face aux formations du même métier — 23 décembre 2026

> Question de @thierry : la théorie de chaque parcours suffit-elle pour exercer le métier ?
>
> **Réponse : non, pour aucun des 8.** Les bases du terminal y sont. Il manque d'abord l'écriture de scripts, présente dans presque toutes les formations comparées.

Comparaison faite sur les programmes publiés, lus le 23 décembre 2026, face aux 15 modules et 105 leçons alors en ligne.

## Écarts par parcours

| Parcours | Formations comparées | À enseigner ici | À confier à l'extérieur |
| --- | --- | --- | --- |
| Développeur | [MIT Missing Semester 2026](https://missing.csail.mit.edu/2026), [The Odin Project](https://theodinproject.com/lessons/foundations-command-line-basics) | Conditions, boucles, `sed`, `awk`, éditeurs | Débogage, emballage et livraison du code |
| Admin système et DevOps | [LFCS](https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/), [roadmap.sh Linux](https://roadmap.sh/pdfs/roadmaps/linux.pdf) | Scripts, services, paquets, comptes, `nano` et `vim` | LVM, SELinux, conteneurs |
| Data et sciences | [IBM Data Analyst](https://www.coursera.org/professional-certificates/ibm-data-analyst), [Google Data Analytics](https://www.coursera.org/professional-certificates/google-data-analytics), [Software Carpentry](https://carpentry.library.ucsb.edu/shell-novice/instructor/index.html) | Boucles, scripts, `awk`, CSV | Python avec pandas, SQL, graphiques, tableur |
| Cybersécurité défensive | [TryHackMe SOC Level 1](https://tryhackme.com/path/outline/soclevel1), [HTB, prérequis SOC](https://academy.hackthebox.com/path/preview/soc-analyst-prerequisites) | Scripts, événements Windows par numéro | SIEM, analyse de trafic, Active Directory |
| Hacking éthique | [eJPT](https://ine.com/security/certifications/ejpt-certification) | Scripts, épreuves des niveaux 2 et 3 | Metasploit, pivot, attaque d'applications web |
| Support informatique | [CompTIA A+ 220-1202](https://lecbyo.files.cmp.optimizely.com/download/cefedfb2b8a511ef809306d06d323538), [titre pro Technicien informatique de proximité](https://www.francecompetences.fr/recherche/RNCP/40799) | `sfc`, `chkdsk`, `gpresult`, `robocopy`, `tracert`, `net user` | Active Directory, gestion de tickets, matériel |
| Créatifs et bureautique | [Bibliothèque UNC](https://guides.lib.unc.edu/organizing-media/organize), [Linux Magazine](https://www.linux-magazine.com/Online/Blogs/Productivity-Sauce/Batch-Renaming-Photos-with-Command-Line-Tools) | Renommer en série, sauvegarder | `exiftool`, FFmpeg |
| Débuter ses études en informatique (avant : Enseignants et étudiants) | TP de système de la spécialité NSI (nsijoliotcurie.fr), [Software Carpentry](https://carpentry.library.ucsb.edu/shell-novice/instructor/index.html) | Scripts, création d'un compte | — |

## Ordre des ajouts

1. ~~Module Scripts et renommage en série (lots 6 et 10b).~~ Livré le 23 décembre 2026 : 6 leçons, reliées aux 8 parcours.
2. ~~`sed`, `awk`, puis CSV (lots 3 et 10a).~~ Livré le 23 décembre 2026 : module Données & calculs, 4 leçons, reliées à 6 parcours.
3. ~~Diagnostiquer un poste Windows (lot 10d)~~ : livré le 23 décembre 2026, module « Dépanner un poste », sur les trois systèmes.
4. ~~Système Linux et éditeurs (lots 7 et 5)~~ : livré le 23 décembre 2026, module « Administrer un système ».
5. ~~Essai de Python : une leçon~~ : `donnees/python`, le 23 décembre 2026. Reliée au seul parcours Data.

Les épreuves par métier (lot 8) avancent en parallèle : [`2026-12-23-epreuves-metiers.md`](2026-12-23-epreuves-metiers.md).

## Python pour la data : retenu, mais en petit et plus tard

L'idée a été soumise à une relecture contradictoire.

- **Pour :** un parcours Data sans Python s'arrête avant le métier. Pyodide est un vrai Python, pas une imitation : la règle de fidélité est respectée.
- **Contre :** le parcours n'a pas encore ses scripts, `awk` ni le CSV, et de bons cours gratuits de Python existent déjà.
- **Décision :** des liens vers des cours gratuits dès maintenant. Après les étapes 1 et 2, une leçon d'essai avec la bibliothèque standard (`csv`), chargée au clic. On continue seulement si des élèves s'en servent.

| Écarté | Raison |
| --- | --- |
| pandas dans le navigateur | Environ 18 Mo à télécharger (estimation), contre 5,4 Mo mesurés pour Python seul (Pyodide 314.0.8, Brotli) |
| Vérification de Python par le serveur | Démarrage mesuré à 2,6 et 2,9 s pour un délai total de 3 s |
| Fausse commande `python3` à réponse figée | Elle ment dès que l'élève modifie son script |
| Moteur SQL maison | Un second simulateur à entretenir ; des cours gratuits suffisent |

L'essai demande `'wasm-unsafe-eval'` dans la CSP. @thierry a donné son accord le 23 décembre 2026 ; `security-auditor` reste obligatoire.

Ce qui a été retenu en la construisant :

- **La permission ne touche pas les pages.** Un worker suit la politique de sa propre adresse : seule la règle `/python/` de `vercel.json` porte `'wasm-unsafe-eval'`, et Python n'y joint que ce site.
- **La ligne tourne deux fois.** Le moteur s'arrête au programme, la page le lance, puis la ligne repart avec sa réponse. Tubes, `>` et `&&` marchent donc sans cas particulier.
- **Le programme est en panne exprès.** Lire un message d'erreur sert dès le premier jour ; écrire du Python s'apprend mieux dans les cours déjà cités.
- **Pas de réussite « vérifiée » pour cette leçon** : le serveur n'a pas Python, et la page le dit à l'élève (`browserOnly`).
- **Limites :** `input()` ne reçoit qu'un tube, pas de mode interactif, pas de `pip`, pas d'option `-m`.

## Missions sans commande donnée

Huit modules de base finissaient sur une leçon ordinaire. Chacun a maintenant sa mission : un but, des pistes, jamais la commande.

- **Trois modules n'en reçoivent pas**, parce qu'ils finissent déjà par une synthèse : `personnaliser` (un thème à soi en cinq étapes), `ia-dev` (un flux de travail complet), `securite-offensive` (le rapport d'audit). Une mission de plus répéterait.
- **Aucun nom des missions ne vient d'une leçon du module** : on ne peut pas recopier l'exemple.
- **Le résultat est jugé, pas la commande.** Une erreur sans retour possible (commit d'une collègue écrasé, serveur arrêté) dit ce qui s'est passé et propose de réinitialiser.

## Une vraie machine, plus tard

Idée de Thierry (23 décembre 2026) : pratiquer sur une vraie machine virtuelle. Étudiée, pas encore construite.

| Piste | Avis |
| --- | --- |
| [v86](https://github.com/copy/v86) : un vrai Linux 32 bits dans la page (licence BSD-2) | À essayer, sur une page à part. Mesurer d'abord le poids, le démarrage et l'iPhone |
| [WebVM](https://github.com/leaningtech/webvm) et son moteur CheerpX | Écarté : une organisation, école comprise, doit acheter une licence |
| Une machine louée par élève | Écarté : coût, et des machines ouvertes à tous attirent les abus |
| Un guide pour installer sa propre machine virtuelle | Retenu, sans risque ni coût |

Le terminal actuel garde les exercices corrigés : il est léger, le serveur sait les rejouer, et il couvre aussi macOS et Windows.

## Ce que le site ne remplacera pas

Ni parc de machines réel, ni Active Directory, ni SIEM, ni expérience avec des utilisateurs. La promesse honnête : aborder une certification ou un stage sans être bloqué par le terminal.

## Limites de cette comparaison

Programmes publics seulement, pas le contenu payant des cours. Le programme officiel de NSI n'a pas été lu : la comparaison s'appuie sur un TP de lycée.

## Un parcours, un public (23 décembre 2026)

Remarque de Thierry : « Enseignants et étudiants » se lisait comme un mode d'emploi pour les professeurs.

- Le parcours devient « Débuter ses études en informatique ». Son slug `enseignants-etudiants` ne change pas : les devoirs, les parcours suivis et les résultats d'épreuves y sont rattachés.
- Les enseignants ont leur page, `/guide-enseignant`, qui n'est pas un parcours : elle n'a ni leçon ni épreuve.
- Règle de Thierry pour toute page : l'élève comme l'enseignant doit savoir quoi faire, quand et pourquoi. Le champ `brief` de `careerPaths.ts` le porte pour les huit parcours, et il est obligatoire pour un nouveau. Il dit aussi ce que le parcours n'apprend pas.
