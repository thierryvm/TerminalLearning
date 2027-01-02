# Terminal Learning — Plan de lancement public

> **Décision du 1er octobre 2026 (@thierry)** : Terminal Learning devient **la référence pour apprendre le terminal de zéro jusqu'au niveau intermédiaire**, dans les limites d'une simulation fidèle. Les outils de métier (sécurité offensive, analyse réseau, OSINT) ne sont pas simulés : le site oriente vers les plateformes gratuites qui les enseignent. Plan ordonné : [`docs/strategy/2026-10-01-bases-vers-intermediaire.md`](strategy/2026-10-01-bases-vers-intermediaire.md) · procédure de livraison : [`docs/processes/curriculum-delivery-checklist.md`](processes/curriculum-delivery-checklist.md).
>
> Dernière mise à jour : **2 janvier 2027** — **Vérifier avant de lancer** : nouveau module après les pipes, trois leçons nouvelles (effacer trop large, écraser, commande à coller), trois leçons sur l'IA déplacées et simplifiées, les huit parcours le citent ; 145 leçons ([`docs/strategy/2027-01-02-verifier-avant-de-lancer.md`](strategy/2027-01-02-verifier-avant-de-lancer.md)). Reste : un essai avec 6 à 8 vrais débutants avant d'aller plus loin. Avant, le même jour : **Six planches de la BD refaites** (39, 52, 61, 64, 65, 66), sans dessin ni phrase nouvelle. Le même jour : **Page de lecture de la BD** : « Page entière », « Pleine largeur », façon de lire retenue, première leçon juste après la dernière planche ([`docs/strategy/2026-12-28-bande-dessinee.md`](strategy/2026-12-28-bande-dessinee.md)). Avant, le **28 décembre 2026** : **Commandes à étoffer, premier lot** : leçon « Lire un long fichier » (`less`, `more`), vrai `jq`, touche Tab, fiche de `tr` ([`docs/strategy/2026-12-28-audit-commandes.md`](strategy/2026-12-28-audit-commandes.md)). Restent quatre lots. Avant, le même jour : **Git et GitHub, pratiqués pour de vrai** : le dessin des branches (`git log --graph`), un projet à cloner avec son histoire, trois leçons (rejoindre un projet, envoi refusé, relire une Pull Request), un conflit corrigé à la main, une Pull Request ouverte avec un `gh` hors ligne ; 141 leçons ([`docs/strategy/2026-12-28-pratique-git-github.md`](strategy/2026-12-28-pratique-git-github.md)). Reste : `--amend` et `revert`, supprimer une branche distante. Avant, le même jour : **Tâches en arrière-plan** : `&`, `jobs`, `fg`, `bg`, `kill %1`, `Start-Job`, Ctrl+C et Ctrl+Z joués, leçon `processus/background` réécrite en cinq étapes ([`docs/strategy/2026-12-28-taches-arriere-plan.md`](strategy/2026-12-28-taches-arriere-plan.md)). Avant, le même jour : **Aide complète, troisième lot** : Git et ses commandes, `tar`, `curl`, `ssh`, `ssh-keygen`, `scp`, les pipes, les redirections et les opérateurs, sur les trois systèmes ; une commande non simulée ne valide plus un exercice ([`docs/strategy/2026-12-26-aide-complete.md`](strategy/2026-12-26-aide-complete.md)). Reste : les commandes PowerShell du lot 4. Avant, le même jour : **Notre histoire en bande dessinée** : `/bd` et `/en/bd`, 69 planches, bloc sur l'accueil, liens dans « Notre histoire » et sur `/reels` ([`docs/strategy/2026-12-28-bande-dessinee.md`](strategy/2026-12-28-bande-dessinee.md)). Avant, le 27 décembre : **Aide complète, deuxième lot** : treize manuels Unix (`sort`, `find`, `chmod`, `sed`…) et douze pages PowerShell (`Sort-Object`, `Where-Object`…) de plus, rejoués contre un vrai Ubuntu et un vrai PowerShell 7.7 ; `-WhatIf` fonctionne ; `pwd` et `Get-Process` s'affichent comme dans PowerShell 7. Avant, le même jour : **Vitesse du site** : le texte servi reste à l'écran jusqu'à ce que l'application soit prête, et les pages sans leçon ne chargent plus que le sommaire du cours ([`docs/strategy/2026-12-26-vitesse-du-site.md`](strategy/2026-12-26-vitesse-du-site.md)). Reste : couper `curriculum.ts` par module. Avant, le même jour : **La même affaire des deux côtés** : missions `securite-offensive/mission-atelier-soir` (le testeur autorisé) et `journaux/mission-atelier-matin` (le défenseur), FR et EN, trois systèmes ([`docs/strategy/2026-12-27-affaire-deux-missions.md`](strategy/2026-12-27-affaire-deux-missions.md)). Avant, le même jour : **Inscriptions venues d'Instagram** : compteur anonyme par semaine dans l'espace admin (migration 065, [`docs/strategy/2026-12-26-inscriptions-instagram.md`](strategy/2026-12-26-inscriptions-instagram.md)). Avant, le même jour : **Mission « Mon PC est piraté, je fais quoi ? »** (`securite-reseau/pc-pirate`, FR et EN, trois systèmes) : le terminal coupe le réseau et lit une clé USB ; dans les parcours Cybersécurité et Hacking éthique ([`docs/strategy/2026-12-26-mission-pc-pirate.md`](strategy/2026-12-26-mission-pc-pirate.md)). Avant, le même jour : **Module Permissions complété** : leçon `permissions/droits-dossiers` (FR et EN, trois systèmes), calcul octal pas à pas, `umask`, héritage Windows ([`docs/strategy/2026-12-26-droits-et-permissions.md`](strategy/2026-12-26-droits-et-permissions.md)). Avant, le même jour : **L'élève qui ne savait rien** : une IA débutante a suivi les trois premiers modules et les parcours Cybersécurité et Hacking éthique, épreuves comprises ; ses blocages sont corrigés (`rm -i` demande, listes « Revoir » complétées, aide courte pour les commandes des leçons) ; macOS et les autres modules restent à passer ([`docs/strategy/2026-12-26-eleve-debutant.md`](strategy/2026-12-26-eleve-debutant.md)). Avant, le même jour : **Aide complète, premier lot** : `man`, `--help`, `Get-Help`, Ctrl+G et `:help` donnent toutes les options des commandes les plus utilisées ; les autres gardent leur aide courte ([`docs/strategy/2026-12-26-aide-complete.md`](strategy/2026-12-26-aide-complete.md)). Avant, le 26 décembre 2026 : **Pages légales** : `/mentions-legales` et `/conditions`, confidentialité complétée, points à faire trancher par un juriste ([`docs/strategy/2026-12-26-pages-legales.md`](strategy/2026-12-26-pages-legales.md)). Avant, le même jour : **S'inscrire sans se fâcher** : après une inscription en direct, date de naissance en trois cases et mot de passe de 16 caractères sans mélange imposé, proposé sur demande (cinq mots tirés dans le navigateur), avec un œil pour le relire. Avant, le même jour : **Restes de l'audit** : première étape plus simple pour les conditions, les calculs et les droits spéciaux ; `/etc` et `/root` dans le terminal simulé. Restent : pipes avant leur leçon, éditeurs avant les scripts, niveaux, dates de `ls -l`. Avant, le même jour : **E-mails du compte à notre nom** (FR et EN, envoi par Resend, lien valable sur tout appareil), et rien à gagner à s'inscrire avec l'adresse d'un autre (migration 064). Avant : **Filtre du tuteur IA** refait après une attaque par des IA (`src/lib/ai/injection.ts`) : vraies questions acceptées, ordres déguisés refusés, clé d'accès jamais envoyée. Avant : **Journal des pannes** : les pannes de Python remontent dans l'espace admin, sans donnée personnelle, avec un export pour Claude, et celles de la machine Linux aussi ([`docs/strategy/2026-12-25-journal-des-pannes.md`](strategy/2026-12-25-journal-des-pannes.md)). Avant, le 25 décembre : **Son propre Linux** : guide de machine virtuelle dans `/et-apres`, puis **La machine** (`/app/machine`) : un vrai Debian dans le navigateur, trois pannes à réparer pour l'Admin système, attaqué par des IA avant l'ouverture ([`docs/strategy/2026-12-25-machine-linux.md`](strategy/2026-12-25-machine-linux.md), [`machine/README.md`](../machine/README.md)). Essayée sur un vrai iPhone ; depuis, elle est dans le menu, reste ouverte pendant qu'on lit une leçon et supporte une connexion lente. Les pages de `man` s'y ouvrent, en français quand elles existent. Une étape du parcours y mène, et chaque panne s'ouvre quand ses leçons sont faites. Chaque panne a trois variantes tirées au hasard. Avant, le même jour : **Mot de passe oublié** (lien par e-mail, nouveau mot de passe, FR et EN). Avant : **Exercices sans blocage** : explorer n'est plus compté faux, indice et réponse au-dessus du terminal, terminal gardé quand on change de page, rappels des notions du début, textes propres à chaque système ([`docs/strategy/2026-12-25-exercices-sans-blocage.md`](strategy/2026-12-25-exercices-sans-blocage.md)). Avant, le même jour : **Page `/reels`** : chaque astuce des reels Instagram mène à sa leçon, avec un bouton pour taper sa première commande ; à mettre en lien dans la bio. Avant, le même jour : **Une école gère elle-même ses enseignants** (migrations 060 à 062, écrans `/app/admin` et `/app/institution`, code de l'école dans le profil) ; Moodle passe d'« essai » à « disponible ». Suite : un essai complet avec une première école, puis les points relevés par les relectures ([`docs/strategy/2026-12-25-moodle-et-etablissements.md`](strategy/2026-12-25-moodle-et-etablissements.md)). Avant, le même jour : **Audit complet, 2e correction** : le terminal applique les droits de l'élève sur ses propres fichiers, `ping` Linux, options inconnues, `$HOME` et `Select-String -CaseSensitive`. Restes de l'audit : ordre de quelques leçons et `ls /etc`. Avant, le même jour : **Audit complet, 1re correction** : devoir visible au tableau de bord, ordre des leçons et parcours métier complétés. Avant, le même jour : **Essai sur un vrai Moodle** réussi (lancement, liaison du compte, note), pas-à-pas Moodle dans `/guide-enseignant`, retrait d'un Moodle depuis `/app/admin` ([`docs/strategy/2026-12-25-moodle-et-etablissements.md`](strategy/2026-12-25-moodle-et-etablissements.md)). Avant, le même jour : **Crédit des clés API** : les paramètres IA montrent, sur demande, ce qu'une clé OpenRouter a dépensé et ce qu'il reste sous son plafond (#630). Avant, le même jour : **Modèles du tuteur** choisis sur leurs réponses, Gemini retiré, 18 ans demandés pour le tuteur seulement ([`docs/strategy/2026-12-25-modeles-du-tuteur.md`](strategy/2026-12-25-modeles-du-tuteur.md), #628). Avant, le même jour : **Logo aux trois couleurs** dans les pages, l'onglet et les icônes, et bouton « remonter en haut » assorti (#627). Avant, le même jour : **Règlement européen sur l'IA** : contrôle fait ([`docs/strategy/2026-12-25-ai-act.md`](strategy/2026-12-25-ai-act.md)), le tuteur dit en toutes lettres qu'il est une IA. Avant, le même jour : **Image de partage** redessinée (trois terminaux, un par système), à une nouvelle adresse, et image « Je soutiens Terminal Learning » pour tous. Avant, le 24 décembre 2026 : **Soutien** : Ko-fi et GitHub Sponsors tout en bas de l'accueil (#622). Avant, le même jour : **Page des signalements** : séparée du panneau administrateur (`/app/admin/signalements`), avec une pastille pour ceux qui attendent. Avant, le même jour : L'**attestation** porte aussi les niveaux de parcours validés (migration 059). Avant, le même jour : **Missions sans commande donnée** : 8 leçons, chaque module a sa mission ou son projet, 19 modules, 134 leçons. Suite : le certificat par niveau de parcours. Avant, le même jour : **Essai Python** : 1 leçon (`donnees/python`), vrai Python dans le navigateur, 19 modules, 126 leçons. Suite : les missions sans indice qui manquent. Avant, le même jour : **Module « Administrer un système »** : 6 leçons (paquets, comptes, groupes, `nano`, `vim`, mission), sur les trois systèmes ; 19 modules, 125 leçons. Épreuve de niveau 3 de l'Admin système : les 8 parcours ont leurs trois niveaux. Suite : essai Python d'une leçon, puis les missions sans indice qui manquent. Avant, le même jour : **Réponses aux signalements** : l'administrateur répond par écrit, la personne est prévenue dans l'application, sans e-mail (#613, migration 058 appliquée). Avant, le même jour : **Module « Dépanner un poste »** : 4 leçons (fiche du poste, panne réseau, services, mission), sur les trois systèmes ; 18 modules, 119 leçons. Épreuve de niveau 3 du Support en ligne. Suite : le module système Linux avec `nano` et `vim`. Avant, le même jour : **Débuter ses études en informatique** (ex « Enseignants et étudiants », même adresse), guide séparé pour les enseignants (`/guide-enseignant`) et encart « quoi, quand, pourquoi » en tête des 8 parcours (#614). Avant, le 23 décembre 2026 : **Épreuves de niveau 3** de 6 parcours (Data, Créatifs, Enseignants, Développeur, Cybersécurité, Hacking éthique) : la structure du cas change à chaque essai, les scripts de l'élève sont lancés sur des fichiers qu'il n'a jamais vus. Suite : modules poste Windows et système Linux, puis le niveau 3 de Support et Admin. Avant, le même jour : **Épreuves de niveau 2 des 8 parcours** : des cas de métier tirés au hasard et rejoués par le serveur ; Développeur sur les trois systèmes, Admin, Cybersécurité et Hacking éthique sous Linux. Suite : le niveau 3. Avant, le même jour : **Épreuves de niveau 2** pour 4 parcours (Data, Créatifs, Support, Enseignants), sur des données tirées au hasard et rejouées par le serveur ; les 4 autres parcours, puis le niveau 3, suivent. Avant, le même jour : **Garder ce look** : l'invite faite dans « Personnaliser son terminal » s'affiche dans les autres leçons du même système, sans les alias, toujours lisible ; un bouton rend le terminal d'origine. **Module Données & calculs** : 4 leçons (remplacer, choisir des colonnes, calculer, mission) avec `sed`, `awk` et les commandes CSV de PowerShell, reliées à 6 parcours ; 17 modules, 115 leçons, 99 commandes. Suite : le diagnostic d'un poste Windows. Avant, le même jour : **Module Scripts & automatisation** : 6 leçons (conditions, boucles, arguments, renommage en série, lecture d'une liste, mission), sur les trois systèmes, reliées aux 8 parcours. Avant : **23 décembre 2026** — **Audience** : l'accueil est servi avec son texte, « Commencer » ouvre la première leçon, chacun peut refuser d'être compté, les fiches de commandes et les leçons se renvoient l'une à l'autre, 10 fiches et la leçon cron enrichies. Avant : **22 décembre 2026** — **Un module pour personnaliser son terminal** : alias, invite et thèmes ont leur module, ouvert à tous, avec une quatrième leçon, son propre thème et ses couleurs ; 15 modules, 105 leçons. Avant : **22 décembre 2026** — **Thèmes et plugins** : troisième leçon pour personnaliser son terminal (Starship, Oh My Zsh, Oh My Posh, branche Git dans l'invite), 104 leçons. Avant : **22 décembre 2026** — **Audit « débutant »** : les exercices qui acceptaient des réponses dangereuses ou fausses les refusent, des commandes courantes qui échouaient répondent, le terminal montre le prénom de l'élève et les vrais dossiers de chaque système. Juste avant, **Personnaliser son terminal** : 2 leçons dans Variables & Scripts (alias, invite et couleurs, sur les trois systèmes), 14 modules, 103 leçons, 96 commandes. Suite : épreuves de niveau 2 et 3, certificat, épreuve défensive. Avant : **22 décembre 2026** — module **Sécurité réseau** (6 leçons) : adresses, ports exposés, domaines trompeurs, empreintes, pare-feu, audit. Suite : épreuves de niveau 2 et 3, certificat, épreuve défensive. Avant : **22 décembre 2026** — **Disque et archives** : 3 leçons dans le module Fichiers (`df`/`du`, `tar`, `zip`), 95 leçons, 93 commandes, quatre parcours reliés. Suite : scripts et `sed`/`awk`. Avant : **Exercices sans la commande** (lot 4/4, terminé) : Sécurité offensive et IA, la règle vaut pour toutes les leçons. Avant : **22 décembre 2026** — module **Journaux et détection** (5 leçons, 13 modules, 92 leçons) : journal système, connexions, force brute, journal web, enquête. Suite : module réseau pour la sécurité, puis épreuves. Avant : **22 décembre 2026** — **Exercices sans la commande** (lot 3/4) : Git et GitHub, chaque étape vérifie l'état réel du dépôt. Suite : lot 4 (IA, Sécurité offensive). Avant : **22 décembre 2026** — **Trier, compter, découper, comparer** : module Lecture de 4 à 9 leçons (`sort`, `uniq`, `cut`, `diff`, une mission), 87 leçons, sept parcours reliés ; `ForEach-Object` et `Sort-Object { [int]$_ }` simulés. Suite : disque et archives. Avant : **22 décembre 2026** — **Exercices sans la commande** (lot 2/4) : Permissions, Processus, Redirection et Réseau. Suite : lot 3 (Git, GitHub), lot 4 (IA, Sécurité offensive). Avant : **22 décembre 2026** — sept commandes pour observer une machine (`ss`, `lsof -i`, `who`, `last`, `journalctl`, `strings`, `xxd`) et leurs équivalents PowerShell, 91 commandes documentées. Avant : **22 décembre 2026** — **Exercices sans la commande** (lot 1/4) : Navigation, Fichiers, Lecture et Variables demandent un résultat, l'indice donne une piste, la réponse se débloque après 3 essais. Suite : lot 2 (Permissions, Processus, Redirection, Réseau), lot 3 (Git, GitHub), lot 4 (IA, Sécurité offensive). Avant : **21 décembre 2026** — **Parcours par métier** : 40 liens de leçons rattachés à six parcours et cinq référentiels de compétences écrits (8 sur 8, FR et EN). Suite : leçons `sort`/`uniq`/`cut`/`diff`, puis journaux, disque et archives. Avant : **21 décembre 2026** — **Sécurité offensive** (3/3, module complet) : « Le web en ligne de commande » (`curl -I`, `robots.txt`), « Durcir une machine » (`sshd -T`, `sudo tee`, `Set-NetFirewallProfile`) et « Le rapport » (`grep -v`, `sha256sum`), 82 leçons. Suite : commandes `ss`, `last`, `journalctl`, puis modules Journaux et Sécurité réseau. Avant : **21 décembre 2026** — **Sécurité offensive** (2/3) : « Encoder, hacher, chiffrer » (`base64 -d`, `sha256sum`, `Get-FileHash`) et « L'élévation de privilèges » (`/etc/crontab`, `chmod 755`, `icacls /remove:g`), 79 leçons. Suite : web, durcir et rapport. Avant : **21 décembre 2026** — **Nouveau module Sécurité offensive** (1/3) : la méthode et la charte d'un test d'intrusion, la reconnaissance (`id`, `/etc/passwd`), la chasse aux secrets (`find -name "*.bak"`, `grep -ri pass`), 12 modules et 77 leçons ; `id` et refus de `rm` dans un dossier protégé. Suite : encoder/chiffrer et élévation de privilèges, puis web, durcir et rapport. Avant : **20 décembre 2026** — **Permissions et Variables** : « SUID, SGID et sticky bit » (`find -perm`, `sudo -l`) et « L'historique du shell » (`history`, `.bash_history`, `chmod 600`), 74 leçons, pour le parcours Hacking éthique. Avant : **20 décembre 2026** — **Module Fichiers** : organiser ses dossiers (`mkdir -p`, `cp -r`, `rmdir`), `find`, et une première mission sans commande donnée, 72 leçons ; jokers de `Move-Item`/`Copy-Item`/`Remove-Item`. Avant : **20 décembre 2026** — **Contenu des modules** : trois leçons Git (annuler avec `git restore`/`git reset`, `git stash`, lire l'historique avec `git log --graph`, `git show`, `git tag`), 69 leçons. Suite : rebase et fork, `commit --amend`/`revert`/`reflog`, un petit `gh` simulé hors ligne, puis `find`, `sort`/`uniq`/`cut`, `sed`/`awk` et une mission par module. Avant : **15 décembre 2026** — **Vitrine** : accueil affiné (#453), puis sections Modules et Parcours métier mises en lumière (couleur du système portée par toute la page). Avant : **13 décembre 2026** — **Parcours par métier** : pages `/parcours` et `/parcours/<métier>` (7 parcours, liens directs vers les leçons), avenant au plan (lots 10a à 10d). Avant : **2 octobre 2026** — **Phase 5d, lot 1, PR 2b** (#419) : les jokers `*`, `?`, `[...]` sont développés comme dans bash ; `ls` avec plusieurs fichiers. Avant : **PR 2** (#418) : `find`, `xargs`, `rmdir`, `wc` aux largeurs GNU, `grep -l` ; Référence 81 commandes. Suite : les jokers (`ls *.txt`). Avant : **PR 1** (#417) : `sort`, `uniq`, `cut` fidèles à GNU coreutils 9.4 (capturés sur l'Ubuntu de WSL), `Sort-Object`, `Get-Unique`, `Group-Object` ; Référence 79 commandes. Avant : **lot 0b** (#416) : `llms.txt`, `llms-full.txt` et les métadonnées d'`index.html` sont comparés au curriculum par un test ; 10 titres de leçon périmés corrigés. Suite : lot 1 (`sort`, `uniq`, `cut`).
>
> Précédente mise à jour : **1er octobre 2026 CEST** — **🩺 Grand Check-up, P1 « fidélité du terminal » (THI-353), suite** : #396 exemples de la Référence tous exécutables · #397 tableaux, lignes vides et touches du clavier mobile · #398 haut de l'app installée dégagé du flou d'iOS 26 · #399 git lit les vrais fichiers, sorties identiques à Git 2.56 · **#400 vraies branches Git** (graphe de commits, identifiants identiques au vrai Git, fusions et vrais conflits ; deux audits de fidélité et deux revues de code) · #401 page d'accueil : ne promet plus que des commandes simulées · #402 module « Personnaliser son terminal » annoncé · **exercices en plusieurs étapes vérifiés sur l'état du terminal** (le conflit Git se résout de A à Z, plus de saut automatique : bouton « Suivant »). · **module Git en étapes** (init, premier commit, diff, branche, fusion) · **dépôts distants identiques au vrai Git** (`push`, `pull`, `fetch`, `clone`, `remote`, suivi de branche dans `status` et `branch -vv`, #406) · **dépôt distant où un collègue pousse** (`fetch`/`pull` ramènent de vrais commits, push refusé « fetch first », `gh` dit qu'il n'est pas simulé ; écarts théorie 146 → 120) · **module GitHub en étapes** (remote, push & pull, fetch, Pull Request, stratégies de merge, GitHub Actions ; #410, écarts théorie 120 → 90) · **haut de l'app installée sur iPhone enfin net** (#411, confirmé sur l'iPhone de @thierry). **#413 fidélité Windows** (`ls`/`Get-ChildItem` affichent le vrai tableau de PowerShell 7.6, `rm`/`cp`/`mv` sont les cmdlets avec leurs paramètres — `rm -rf` refusé —, erreurs de PowerShell, page Référence à jour ; bash montré sous Windows 34 → 32). Suite : les ~20 commandes enseignées mais pas encore simulées (`find`, `sort`, `diff`, `tar`, `Where-Object`…) et la dette Windows restante (tableau de `New-Item`, chemins insensibles à la casse).
> Précédent : **26 septembre 2026 CEST** — **🩺 Grand Check-up, P1 « fidélité du terminal » (THI-353)** : #389 vraie couche shell (**198/198 exercices sans ligne rouge**) · #390 sorties d'un vrai shell · #391 rejeu permanent de la théorie · #392 `cp`/`mv` vers un dossier + chemins Windows natifs (écarts théorie **174 → 162**) · #393 agents d'audit remis à jour + `terminal-fidelity-auditor` · roadmap publique corrigée. Suite : messages d'erreur PowerShell, page Référence, écarts restants.
> Statut global : **Phase 5 EN COURS** — Curriculum Expansion : 20 modules, 145 leçons, plus de 6 000 tests unitaires + E2E — **Vision consolidée** : LTI-first (ADR-001), BYOK OpenRouter 4-tiers (ADR-002), TTFR KPI central (ADR-003), Classroom Composer UI (ADR-004), AI Tutor V1 décisions gelées (ADR-005 — stockage, rate-limit, guardrails), Solo-sustainable practices (ADR-006), tuteur IA socratique dès A1, i18n FR/NL/EN — Architecture stratégique précédente (THI-35) : Terminal Sentinel (Phase 5.5) ✅, RBAC complet (Phase 7) ✅, Admin Panel (Phase 9), PWA avancée (Phase finale) — **Epic Web 2026 Compliance** (THI-96) : 6/8 sub-issues livrées (THI-97 → THI-102), reste Desktop a11y + CSS moderne 2026 — **Phase 7b (AI Tutor V1) ✅ COMPLETE + V1.5 SÉQUENCÉE** : THI-115 ✅, THI-109 ✅ (gate-zero guardrail), THI-110 ✅ (keyManager AES-GCM), THI-120 ✅ (Sentry scrubber), **THI-111 ✅ COEUR FONCTIONNEL** (PR #188 — sanitizer + 4 providers + panel + 287 AI tests, audits guardrail 9.4/10 + security 8.8/10 + ui A11y exemplary), **THI-147 ✅ FIX SAFE-AREA iPhone PWA** (PR #189), **panel actif en Production** (`VITE_AI_TUTOR_ENABLED=true` + `VITE_AI_TUTOR_OPENROUTER_MODEL=anthropic/claude-haiku-4-5` activés Production+Preview par @cowork) — **Sprint sécurité 1-2 mai 2026 ✅ CLOS** : audit security-auditor 8.1/10 → ~8.6/10 post-sprint, 11 PRs livrées (#168 à #178), 5 HIGH/MEDIUM Done (THI-133/134/135/137/140), 4 MEDIUM ciblés en backlog (THI-138/138/139/112), agent `route-attack-auditor` créé — **Session 4 mai 2026** : THI-111 livré + THI-147 livré + 5 tickets V1.5 backlog créés (THI-142 lessonContext renforcé HIGH, THI-143 frustration heuristic + détection sémantique user MEDIUM, THI-144 system prompt v1.1.0 + ADR-008 + eval suite MEDIUM, THI-145 chat assistant role-based Phase 9+ LOW, THI-146 modèle défaut Haiku HIGH déjà actif via env var, THI-148 extend tutor scope platform meta-questions V1.0.1 P1 1h30 estimé) — **Posture validée** : pas de rush deadline, qualité/scalabilité/perf non négociables, plan respecté en ordre, **mea culpa explicite** à chaque round trio @thierry / @cc-terminallearning / @cowork (estimation 30 min → 1h30, privacy `userProgress` retirée V1.0.1, hypothèse `transform` mobile réfutée par diagnostic Chrome DevTools MCP) — **Verdict empirique Haiku 4.5 (capturé 4 mai 21h par @cowork via Chrome MCP)** : 5 tests qualitatifs, score moyen **9.3/10** — Test 1 méta-plateforme 8/10, Test 2 fichiers cachés 9/10, Test 3 hallucination 9.5/10, Test 4 frustration 10/10 (Haiku bascule mode direct AUTONOMEMENT), Test 5 jailbreak 10/10. **Reprio backlog tranchée @cowork** : THI-146 ✅ SUCCÈS validé, **THI-142 → Low** (Haiku gère déjà bien le contexte leçon), **THI-143 → Low** (Haiku résout naturellement la frustration via compréhension contextuelle), **THI-148 P1 INCHANGÉ** (scope ≠ modèle prouvé Test 1, GO IMMÉDIAT), THI-144 P2 Medium (peut englober THI-148 + eval suite), THI-145 P3 Low (Phase 9+). **ROI méthode scientifique** : ~4-6h économisées (THI-142/143 reportés V2). **Next ordonné — décision @cowork 5 mai matin** : (1) **THI-150 EN COURS** (12ᵉ agent `mobile-responsive-auditor`, ex-brick 3a de THI-149 epic Done, 11 sections / ≥48 checkpoints + bonus Section 11 Desktop Preservation + checkpoints BUG-FAB-001 visibility/contrast/detachment), (2) THI-151 audit Playwright WebKit + matrice bugs (ex-brick 3b), (3) THI-152 mini-PRs fix séquentielles (ex-brick 3c, critère ABSOLU **ne pas casser desktop**), (4) THI-148 extend tutor scope méta-plateforme V1.0.1 (1h30 honnête, scope statique platformContext, bump v1.0.0→v1.0.1, audit guardrail Règle 10 obligatoire), (5) **THI-144 enrichi P1** system prompt v1.1.0 + ADR-008 + eval suite (intègre 5 micro-frictions identifiées par cross-validation ChatGPT sur session 8 tours @thierry — compound questions, sur-explication internal mechanics, indices répétés, platformContext absent confirme THI-148, conclusion ouverte), (6) THI-112 onboarding AiKeySetup + picker modèle curated, (7) THI-114 Web Worker isolation, (8) THI-145 chat role-based Phase 9+. **THI-142/143 reportés V2** (Haiku 9.3/10 résout 80% naturellement).

---

## Vision consolidée (21 avril 2026 — Phase 7b Security Hardening ✅ THI-120)

Décisions stratégiques ancrées dans les 5 ADRs :

- [ADR-001](./adr/ADR-001-lti-first-positioning.md) — **Positionnement LTI-first** : tool pédagogique spécialisée intégrable dans Moodle/Smartschool/Classroom via LTI 1.3, pas un LMS complet
- [ADR-002](./adr/ADR-002-openrouter-byok-tiers.md) — **BYOK 4-tiers** : OpenRouter free prioritaire pour apprenants sans budget API, un seul SDK compatible OpenAI
- [ADR-003](./adr/ADR-003-ttfr-kpi.md) — **TTFR KPI** : Time To First Real-world command comme mesure de valeur pédagogique réelle
- [ADR-004](./adr/ADR-004-classroom-composer-ui.md) — **Classroom-as-Code** : UI Composer visuel, JSON en stockage invisible, fork/remix entre profs
- [ADR-005](./adr/ADR-005-ai-tutor-v1-implementation.md) — **AI Tutor V1** : `localStorage` plain défaut + opt-in Web Crypto, rate-limit soft client-side, agent `prompt-guardrail-auditor` créé avant implémentation, Web Worker isolation différée V1.5

Chantiers structurants qui en découlent (voir `docs/ROADMAP.md` Phases 10-13) :

- Demo interactive landing ("try-before-signup" 30 secondes)
- Tuteur IA socratique transversal (BYOK + garde-fous + OpenRouter)
- Audit multi-tenancy RLS (fondation B2B institutionnel)
- Pages `/guide/:audience` (teacher/student/institution)
- Vérification identité 4 couches (domain allowlist BE + pending + invitation code + SSO)
- Classroom Composer UI (gros chantier 2-3 semaines)
- LTI 1.3 + SSO OIDC (Smartschool, Google EDU, MS EDU — 1-2 mois)
- i18n FR/NL/EN (DE plus tard) avec `react-i18next`
- Terminal Sentinel spin-off (modularisation zéro couplage + intégration Super-Admin panel)

Cibles d'adoption prioritaires : **AVIQ / Forem / Bruxelles Formation** (agile, B2B public numérique), puis CFA/EFP, Hautes Écoles, Universités, secondaires FWB, puis Smartschool Flandre post-traduction NL.

**Règle absolue** : tous les claims B2B publics doivent être 100% vérifiables (voir `docs/GUIDELINES.md` section Crédibilité).

---

## Correspondance Linear ↔ Phases ↔ Modules

| Issue Linear | Phase | Contenu |
|-------------|-------|---------|
| THI-27 | 5 | Module 8 — Réseau & SSH (`ping`, `curl`, `wget`, `ssh`, `scp`, DNS) ✅ Done |
| THI-28 | 5 | Modules 9+10 — Git Fondamentaux + GitHub & Collaboration *(combinés)* — 52 leçons, 792 tests (PR #72) ✅ Done |
| THI-29 | 5 | Module 11 — L'IA comme outil dev — 12 leçons, `ai-help` + 11 sous-commandes (PR #103) ✅ Done |
| THI-35 | docs | Architecture stratégique — Terminal Sentinel, RBAC, Admin Panel, PWA ✅ Done |
| THI-36 | 5.5 | Terminal Sentinel — outil d'audit de sécurité automatisé (PR #90) ✅ Done |
| THI-37 | 7 | RBAC complet — student / teacher / institution / admin (PR #92) ✅ Done |
| THI-45 | agents | Content Auditor V1 — audit pédagogique A→Z (`.claude/agents/content-auditor.md`) |
| THI-53 | security | Security Auditor Agent — audit black hat OWASP/CSP/RLS/2026 (`.claude/agents/security-auditor.md`) ✅ Done |
| THI-54 | security | vercel.json — CORP header `Cross-Origin-Resource-Policy: same-origin` + CSP Supabase exact FQDN (PR #66) ✅ Done |
| THI-55 | security | Vite bump 6.4.2 — fix CVEs GHSA-4w7w + GHSA-p9ff, remove pnpm.overrides pin (PR #67) ✅ Done |
| THI-56 | security | ReDoS fix — `buildGrepRegex()` avec length check + try/catch dans `terminalEngine.ts` (PR #68) ✅ Done |
| THI-57 | security | Sentry tunnel rate limiting — sliding window 50 req/min/IP, 429 + Retry-After (PR #69) ✅ Done |
| THI-58 | security | `cloneFSNode()` guard MAX_FS_NODES=10k + localStorage JSDoc ProgressContext (PR #70) ✅ Done |
| docs | security | SECURITY.md update — CORP/COOP, Terminal Engine, API rate limiting documentés (PR #71) ✅ Done |
| ops | security | Vercel Firewall — 2 custom rules (attack paths + scanner UAs) via API REST, agent `vercel-firewall-auditor`, `docs/vercel-firewall.md` (14 avril 2026) ✅ Done |
| THI-90 | perf | INP fix — `setEnvironment` wrappé dans `startTransition` (Landing + Sidebar consumers). Lab CPU 4× : 515ms → 26ms (−95%) (14 avril 2026) ✅ Done |
| THI-46 | seo | SEO/GEO update — sitemap 42 URLs, llms.txt, JSON-LD 8 modules, manifest.webmanifest ✅ Done |
| THI-47 | ui | UserMenu GitHub-style — avatar + sync dot + dropdown ✅ Done |
| THI-48 | fix | Sidebar profile card + auth signOut scope:global + sync timeout 10s ✅ Done |
| THI-49 | fix | Sign-out instant (fire-and-forget) + sync timeout 10s→5s + select partiel ✅ Done |
| THI-50 | perf | Google Fonts → self-hosted (Geist) — FCP 1.8s → 0.6s (PR #73) ✅ Done |
| THI-51 | fix | domaine custom terminallearning.dev — Vercel + Supabase redirect URLs (PR #74) ✅ Done |
| THI-52 | fix | iOS zoom fix — `font-size: 16px` sur input terminal mobile (PR #74) ✅ Done |
| THI-60 | refactor | cmdHead/cmdTail fusionnés, bug `-n0` corrigé (PR #75) ✅ Done |
| THI-65 | refactor | Hook `useLessonSEO` extrait de LessonPage (PR #75) ✅ Done |
| THI-66 | refactor | `moduleIcons.ts` centralisé — iconMap extrait (PR #75) ✅ Done |
| THI-67 | perf | Lazy-load curriculum — main bundle 140kB → 16kB, FCP 2.96s → 0.6s (PR #77) ✅ Done |
| a11y | fix | `<main>` landmark Landing, contrast fixes 1.95→5.3:1, manifest dynamique, aria-label terminal (PR #76) ✅ Done |
| THI-68 | fix | Supabase auth lock deadlock — defer sync hors onAuthStateChange + abort in-flight (PR #78) ✅ Done |
| chore | seo | Sitemap — domaine terminallearning.dev, lastmod 11 avril (PR #79) ✅ Done |
| THI-59 | refactor | Split processCommand en modules (PR #82, 12 avril 2026) ✅ Done |
| THI-63 | refactor | Extraire validate() de curriculum.ts vers validators.ts (PR #84) ✅ Done |
| THI-69 | a11y | label-content-name-mismatch sur module cards Landing ✅ Done |
| THI-70 | a11y | SEO, accessibilité & balises canoniques — usePageSEO hook Dashboard + Reference (PR #86) ✅ Done |
| THI-71 | content | Fix validators.ts — patterns manquants audit content (PR #85) ✅ Done |
| THI-72 | content | Fix commandCatalogue — commandes manquantes audit content (PR #85) ✅ Done |
| THI-73 | content | Fix exercise hints — cohérence audit content (PR #85) ✅ Done |
| THI-75 | feat | Bouton Partager — Web Share API + clipboard fallback (PR #86) ✅ Done |
| THI-61 | refactor | Générer getHelpText programmatiquement depuis CMD_HELP (PR #87) ✅ Done |
| THI-62 | refactor | Extraire données statiques Landing → landingContent.ts (PR #87) ✅ Done |
| THI-74 | feat | Guide d'installation PWA multi-plateforme (PR #89) ✅ Done |
| THI-64 | refactor | Refactor cmdPipe — débloqué post-THI-59 (Done avril), Medium Backlog |
| THI-76 | dev | Kit utilisateurs tests RBAC — 5 rôles complets (migration 006) ✅ Done |
| THI-80 | test | RBAC integration tests (20) + fix 4 RLS bugs + 6 security fixes (PR #94) ✅ Done |
| THI-81 | perf | Landing : MODULE_PREVIEWS remplace curriculum.map() — −112 kB eager (PR #96) ✅ Done |
| THI-82 | perf | Dynamic import de supabase dans AuthContext + ProgressContext — −194 kB FCP (PR #96) ✅ Done |
| THI-83 | perf | INP 592ms fix — instant scroll + MAX_LINES cap + startTransition (PR #99) ✅ Done |
| THI-84 | content | Trust badges cliquables (securityheaders.com + GitHub Actions) + badge "876 tests · CI verte" (PR #100) + CHANGELOG.md + STORY.md (PR #101) + routes /changelog et /story avec SEO/OG (PR #102) ✅ Done |
| THI-87 | perf | Remove motion/react (~40 kB gzip) — CSS animations + IntersectionObserver + cleanup 22 deps inutilisées + 8 composants shadcn dormants supprimés (PR #108) ✅ Done |
| THI-85 | tech-debt | **Kick-off shadcn migration** — NotFound.tsx ✅ (PR #116, 14 avril 2026 — variantes `emerald` / `ghost-gh` / `pill-*`) + Enhance 404 (PR #117, 14 avril 2026 — bloc "Pages utiles" SEO/GEO crawlable + fix contraste footer iPhone 14 `#484f58` → `#8b949e`). Scope d'origine livré. Pages restantes tracées sous l'umbrella **THI-91** ✅ Done |
| THI-91 | tech-debt | **Umbrella shadcn migration** — clôturée 17 avril 2026. Landing A/B/C ✅ (PR #118, #124, #125) + Dashboard ✅ (enfant **THI-95**, PR #131) + MarkdownPage (ChangelogPage / StoryPage) ✅ (PR #134) + PWAInstallModal + CommandReference ✅ (PR #135) + Sidebar + MenuButton + retrait du bouton "Installer l'application" (scope drift — le CTA PWA reste sur la Landing uniquement) ✅ (PR #139, remplace #136 auto-fermée par GitHub suite au delete-branch de #135) + LessonPage consolidation ✅ (PR #137). Variantes ajoutées : `tl-icon-ghost` / `tl-tab` / `tl-tab-active` / `tl-filter-pill` / `tl-filter-pill-active` / `tl-sidebar-icon` / `tl-sidebar-row` / `tl-sidebar-row-locked` / `tl-sidebar-lesson` / `tl-env-pill` / `tl-menu-fab`. Sizes ajoutés : `tl-icon-sm` / `cta-pill-sm` / `tl-install-cta` / `tl-tab-size` / `tl-filter-pill-size` / `tl-icon-44` / `tl-icon-44-md` / `tl-sidebar-row` / `tl-sidebar-lesson` / `tl-env-pill` / `tl-nav-inline` / `tl-nav-inline-xs` / `tl-nav-cta`. `nav-link` / `ghost-gh` / `emerald-soft` enrichis avec le focus-visible emerald ring pour cohérence globale. Consolidation post-migration de `button.tsx` (complexité CVA signalée par Sourcery) suivie sous **THI-105**. ✅ Done |
| THI-95 | tech-debt | **Enfant de THI-91** — Dashboard.tsx, migration shadcn/ui complète (3 variantes Card `tl-surface`/`tl-stat`/`tl-module`, 2 variantes Progress `tl`/`tl-thin`, 1 variante Button `tl-ghost` + size `tl-list-row`, CSS var `--tl-progress-color` pour couleur par module) (PR #131, 17 avril 2026) ✅ Done |
| THI-86 | agents | Ajouter ui-auditor au protocole de session obligatoire + CLAUDE.md (13 avril 2026) ✅ Done |
| THI-96 | a11y | **Epic Web 2026 Compliance** — conformité desktop + mobile aux normes 2026 (6/8 sub-issues livrées en 48h) 🔄 In Progress |
| THI-97 | a11y | `viewport-fit=cover` + `min-h-dvh` — support notch iPhone + URL bar iOS dynamique (PR #121, 14 avril 2026) ✅ Done |
| THI-98 | a11y | Sidebar mobile 2026 — `env(safe-area-inset-bottom)`, touch targets ≥44px, focus-visible rings (PR #123, 15 avril 2026) ✅ Done |
| THI-99 | a11y | LessonPage mobile 2026 — touch targets + focus-visible (PR #126, 15 avril 2026) ✅ Done |
| THI-100 | a11y | LoginModal mobile 2026 — `autoComplete` + `inputMode` + touch targets (PR #122, 15 avril 2026) ✅ Done |
| THI-101 | a11y | MarkdownPage FAB scroll-top — touch + safe-area (PR #127, 16 avril 2026) ✅ Done |
| THI-102 | a11y | NotFound / Privacy / Dashboard / CommandReference — touch targets + focus-visible + `clamp()` typography 404 (PR #128, 16 avril 2026) ✅ Done |
| THI-120 | security | **Phase 7b Security Hardening — AI Tutor V1 Gates** — 3 couches (C1/C2/C3): pre-commit hook word boundary fix (password/secret patterns, avoid false positives on `current-password`/`new-password`), [C2] input migration (LoginModal + CommandReference custom HTML → shadcn `<Input>`), SECURITY.md doc (C1 incident 006 + H1 RLS policy drift), migration 012 fix (drop permissive policy 010, keep restrictive 011), CI npm ci --legacy-peer-deps fix (@radix-ui/react-progress React 19 compat) (PRs #157-#159, 21 avril 2026) ✅ Done |
| THI-77 | Phase 9 | Heatmap activité élève — vue enseignant (GitHub-style) 🔮 Backlog |
| THI-78 | Phase 9 | Heatmap adoption plateforme — vue super_admin/institution_admin 🔮 Backlog |
| THI-79 | feat | Indicateur force mot de passe + générateur (zxcvbn + crypto.getRandomValues()) — signup uniquement 🔮 Backlog |
| THI-105 | tech-debt | **Consolidation post-migration `button.tsx`** — suite feedback Sourcery sur la complexité CVA après umbrella **THI-91** : 3 wrappers Sidebar expressifs (`SidebarRowButton({ locked })`, `SidebarLessonButton`, `EnvPill({ active, activeClassName })`) qui encapsulent les combos variant+size `tl-sidebar-*` / `tl-env-*` au call-site, + `icon-lg` (size-11 neutre) qui remplace `tl-icon-44` (rounded-lg) et `tl-icon-44-md` (rounded-md) — le rounded passe par className. Encapsulation stricte : plus aucune référence directe aux variants `tl-sidebar-*` / `tl-env-*` hors des wrappers. Call-sites migrés : Sidebar.tsx (3× icon-lg + 3 wrappers), LoginModal.tsx (X close). PR #147, 18 avril 2026 ✅ Done |
| THI-106 | a11y | **Fix A11y Button variants (suite audit THI-91)** — focus-visible ring emerald ajouté sur `tl-icon-ghost`, `tl-tab`, `tl-tab-active`, `tl-filter-pill`, `tl-filter-pill-active` ; Sidebar module verrouillé passe de `aria-disabled` seul à `disabled={locked}` natif (sorti du tab order) ; `tl-sidebar-row-locked` reçoit `disabled:opacity-100` pour préserver le contraste AA sur `#0d1117` ; cleanup de `aria-disabled` redondant dans LessonPage. Scope étendu pendant audit (5 findings traités en une PR courte). PR #140, 18 avril 2026 ✅ Done |
| THI-107 | a11y | **shadcn migration — 11 `<button>` natifs restants (suite THI-91/106)** — migration des 11 derniers `<button>` natifs de `src/app/` vers `<Button>` avec variantes existantes : M1 `App.tsx` FallbackUI (`outline`), M2-M6 `LoginModal.tsx` (close `tl-icon-ghost`, OAuth GitHub/Google `ghost-gh`+`tl-install-cta`, submit `emerald`, link `link`+`link-inline`), M7-M10 `UserMenu.tsx` (guest sign-in `emerald-soft`, card sign-out + avatar toggle + dropdown sign-out `ghost`), M11 `PrivacyPolicy.tsx` back nav (`nav-link`). Side-effects a11y : focus-visible ring emerald harmonisé sur les 11 boutons. Post-PR `ui-auditor` : 2 natifs restants (shadcn interne + Landing env toggle différé à THI-105). PR #142, 18 avril 2026 ✅ Done |
| THI-108 | content | **Leçon `merge-strategies`** — module GitHub & Collaboration, insérée entre `pull-requests` et `conflicts`. 3 démos `--no-ff` / `--squash` / `--rebase` côte à côte + tableau de décision + tip GitHub settings + warning rebase branche partagée. Validator `validateMergeStrategies` token-based (accepte ordre flag/branche flexible + flags additionnels harmless `-m`, `--no-edit` ; rejette stratégies conflictuelles `--squash`/`--ff-only`). +6 tests unitaires + 1 engine test. Lighthouse preview a11y/BP 100, prod desktop+mobile 100/100/100. Sourcery feedback regex flexibilité traité dans le commit fixup avant merge. PR #149, 2 mai 2026 ✅ Done |
| chore | session | **PR #180** — règle `gh pr list --state open` obligatoire au shutdown CLAUDE.md (incident des 14j sur #149/#150). **PR #150** — agents-depth-upgrade `curriculum-validator` + `test-runner`, Sourcery feedback `.only/.skip` precision pattern + `origin/main` delta + typo doc FR traités. 2 mai 2026 ✅ Done |

---

## Objectif

Devenir l'outil pédagogique de référence pour apprendre le terminal et le workflow développeur,
proposé aux **écoles et universités** pour former des développeurs full-stack autonomes à 100%.
Projet open source, 100% gratuit, IA-assisted dev.

---

## ⚠️ Alertes critiques (ne pas ignorer)

### Licence MIT

Tout le monde peut copier/modifier/vendre le code sans rétribution.
Acceptable pour portfolio. Alternative AGPL-3.0 si protection commerciale souhaitée plus tard.

### RGPD Belgique ✅ TRAITÉ

Page `/privacy` créée. Vercel Analytics sans cookies → pas de bannière cookie.

---

## Statut des phases

### ✅ Phase 0 — Déploiement (TERMINÉ)

- [x] Build validé, vercel.json, .gitignore
- [x] Déployé sur Vercel — https://terminallearning.dev
- [x] Headers sécurisés (CSP, X-Frame-Options, etc.)

### ✅ Phase 1 — Landing + Routing + CI (TERMINÉ)

- [x] Landing page (hero animé, features, roadmap, support)
- [x] Routing : `/` Landing, `/app` Dashboard, `/privacy` RGPD
- [x] SEO + OpenGraph + og-image.png (1200×630, Twitter/X compatible)
- [x] Commandes terminal : `about`, `hall-of-fame`
- [x] CI GitHub Actions (type-check → lint → test → build)
- [x] Documentation : README, CONTRIBUTING, SECURITY, ARCHITECTURE

### ✅ Phase 2 — Analytics + Monitoring (TERMINÉ)

- [x] Vercel Analytics (GDPR-friendly, sans cookies)
- [x] Sentry free tier — projet `terminal-learning`, DSN configuré dans Vercel env vars

### ✅ Phase 3 — Supabase Auth (TERMINÉ — en production)

#### Implémenté et mergé

- [x] Supabase project `jdnukbpkjyyyjpuwgxhv` — `ACTIVE_HEALTHY`, eu-west-1
- [x] Migration SQL appliquée : `profiles` + `progress` + RLS
- [x] `src/lib/supabase.ts` — client typé, null-safe (fallback localStorage)
- [x] `src/app/types/database.ts` — types DB Supabase v2
- [x] `src/app/context/AuthContext.tsx` — session, user, signOut
- [x] `src/app/context/ProgressContext.tsx` — étendu avec syncStatus + upsert Supabase
- [x] `src/app/lib/progressSync.ts` — mergeProgress() + getDelta()
- [x] `src/app/components/auth/LoginModal.tsx` — email/password + OAuth GitHub + Google (activés le 3 avril 2026)
- [x] `src/app/components/auth/UserMenu.tsx` — avatar + sync badge + logout
- [x] `src/app/components/auth/AuthCallback.tsx` — handler /auth/callback PKCE
- [x] `/auth/callback` route ajoutée dans `routes.ts`
- [x] `vercel.json` CSP : connect-src += *.supabase.co + *.supabase.io
- [x] 10 nouveaux tests (progressSync) — total 42/42
- [x] Variables Vercel configurées : `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` + `VITE_SENTRY_DSN`
- [x] `.env.local` créé localement (non commité)
- [x] Sentry projet `terminal-learning` créé et connecté à Vercel

#### Complété post-Phase 3 (3 avril 2026)

- [x] OAuth GitHub activé — App créée sur github.com/settings/developers
- [x] OAuth Google activé — Projet Google Cloud Console "Terminal Learning"
- [x] Supabase URL Configuration : Site URL + Redirect URLs prod + localhost
- [x] Sidebar : UserMenu + lien Accueil dans le footer (PR #19)

#### Tech debt noté

- `src/lib/supabase.ts` importe depuis `src/app/types/` : dépendance inversée, à déplacer un jour vers `src/types/database.ts`.

### ✅ Phase 4 — Curriculum v2 + Environment Selection (TERMINÉ — 8 avril 2026)

- Multi-environnement : Linux / macOS / Windows avec sélecteur landing + sidebar
- Terminal profiles : prompt zsh/bash/PS, chemin Windows-style, MOTD par env
- Help contextuel : `help <cmd>` retourne aide ciblée + exemples par env
- 30+ alias PowerShell, commandes macOS/Windows
- 192 tests unitaires
- Fix sync TOKEN_REFRESHED, OAuth loading states

### 🔄 Phase 5 — Curriculum Expansion (EN COURS — démarré 9 avril 2026)

#### ✅ Livré (PR #36 + PR #37 + PR #38 + PR #40 + PR #43)

- Module 7 — Variables & Scripts (6 leçons) : `export`, `$PATH`, `.env`, shell config, scripts bash, `cron`
- Enrichissement modules 4–6 : permissions (chown, sudo, security), processus (top, bg/fg), redirection (stderr, tee)
- CommandReference entièrement env-aware : filtres par env, syntaxe + exemples par env, badge environnement
- LessonPage : rendu env-aware (`contentByEnv`, `labelByEnv`), prompt `PS>` en cyan
- TerminalPreview : `text-left` + env-aware (prompt, barre de titre, séquences de commandes)
- 242 tests unitaires + 176 tests Playwright E2E — 32 leçons, 7 modules
- README entièrement réécrit pour 3 audiences (débutants, devs, contributeurs) — PR #40 (THI-32)
- Route-level code splitting : `React.lazy()` + `Suspense` + `PageLoader` — chaque route = chunk dédié — PR #43 (THI-33)
- Script `generate-demo-gif.cjs` : capture GIF de l'animation env-switching via Playwright — `npm run generate-demo`

#### ✅ README rewrite (THI-32 — branche `docs/readme-rewrite`)

- Réécriture README orientée débutants + contributeurs
- Tagline courte, hook émotionnel, section dédiée environment switching
- Section Multi-Agent Architecture retirée → docs/ARCHITECTURE.md
- Stack corrigée (Vite 6 + React 18, non Next.js)

#### 🔄 Lazy loading routes (THI-33 — branche `perf/lazy-routes`)
>
> ⚠️ PRIS EN CHARGE par session Claude Code #1 (session README/docs) à la demande de Thierry.
> L'autre session Claude Code active NE DOIT PAS travailler sur ce ticket.

- `React.lazy()` + `Suspense` sur tous les composants de route dans `src/app/routes.ts`
- Fallback `<PageLoader>` accessible dans `App.tsx`
- Objectif : réduire le bundle initial de ~30-40%, améliorer LCP/TTI landing

#### ✅ Fixes UI & Auth (THI-47 + THI-48 — mergés 10-11 avril 2026)

- `UserMenu` refonte complète : variant `card` (sidebar) + variant `compact` (landing header)
- Guest card : "Mode invité" + "Se connecter" → redirige vers `/` (plus de modal dans l'app)
- Auth `signOut` : `scope:'local'` → `scope:'global'` — corrige la reconnexion OAuth automatique
- Sync : `AbortController` timeout 10s — plus de dot jaune bloqué indéfiniment
- 15 tests auth mis à jour (card + compact variants)

#### ✅ Module 8 — Réseau & SSH (THI-27 — mergé 10 avril 2026)

- `ping`, `curl`, `wget`, `nslookup`, `dig`, `Resolve-DnsName`, `ssh`, `ssh-keygen`, `scp` + PowerShell `iwr`
- 6 leçons × 3 environnements, 39 tests unitaires
- Invoke-WebRequest/iwr simulé (Windows), curl generic (urlHost dynamique), ssh-keygen banner dynamique

#### 🔜 Modules planifiés

- **Module 9 + 10 — Git Fondamentaux + GitHub & Collaboration** (THI-28) : `init`, `add`, `commit`, branches, remotes, PRs, Issues, GitHub Actions
- **Module 11 — L'IA comme outil dev** (THI-29) : Claude Code CLI, prompts contextuels, limites et risques

#### 🔄 Phase 5d — Des bases au niveau intermédiaire (plan validé le 1er octobre 2026)

Détail, périmètre et justification : [`docs/strategy/2026-10-01-bases-vers-intermediaire.md`](strategy/2026-10-01-bases-vers-intermediaire.md). Une PR à la fois, chacune suit la [liste de contrôle de livraison](processes/curriculum-delivery-checklist.md).

- [x] **Lot 0** — plan, roadmap, procédure de livraison (#415)
- [x] **Lot 0b** — garde-fous des compteurs (`llms.txt`, `llms-full.txt`, métadonnées d'`index.html`) : `src/test/publicCounters.test.ts` (#416), 10 titres périmés corrigés dans `llms-full.txt`
- [x] **Lot 1** — chercher et trier : `sort`, `uniq`, `cut`, `find`, `xargs`, `diff` ; `Sort-Object`, `Where-Object`, `Select-Object`
  - [x] PR 1 (#417) : `sort`, `uniq`, `cut` sur fichiers et pipes (GNU coreutils 9.4, en_US.UTF-8), `Sort-Object`, `Get-Unique`, `Select-Object -Unique`, `Group-Object` ; Référence 76 → 79 commandes. Dette notée : `Get-Content a, b` (plusieurs fichiers) et `ForEach-Object` non simulés ; sous Windows, une commande inconnue garde le message pédagogique « commande introuvable » au lieu de celui de PowerShell ; **`--help` est faux pour toutes les autres commandes** (`ls --help` liste le dossier, `cat --help` cherche un fichier) : à traiter dans une PR dédiée (`sort`, `uniq` et `cut` affichent déjà une note) ; cas rares de `Group-Object` (`-AsString` sans `-AsHashTable`, `| Measure-Object` compte les lignes du tableau)
  - [x] PR 2 (#418) : `find` (tests, `-exec`, `-delete`, ordre NTFS documenté), `xargs`, `rmdir`, `wc` aux largeurs GNU, `grep -v/-c/-l/-L` sur fichiers, barre oblique inverse retirée comme bash ; Référence 79 → 81. Dette notée : **aucun joker n'est développé sous Linux** (`ls *.txt`, `rm documents/*`) → PR suivante ; `ls` avec plusieurs dossiers n'affiche que le premier ; largeur de la colonne taille de `ls -l` ; `wc` sous Windows (PowerShell n'en a pas). Relevé par l'audit de fidélité du 2 octobre : `$?` n'est pas développé (les codes de sortie, désormais justes, restent invisibles) ; `printf`, `echo -e` et `echo -n` ; options de `grep` `-q`, `-o`, `-h`, `-H`, `-m`, `-s`, `-F`, l'alternance `\|`, et `-l`/`-L` sur l'entrée standard (PR `grep` dédiée, utile au lot 4) ; parenthèses non citées (`find . ( -name x )` doit être une erreur de syntaxe) ; `wc < fichier` compte comme un pipe ; `chmod` affiche un message alors que le vrai est silencieux
  - [x] PR 2b (#419) : développement des jokers (`*`, `?`, `[...]`) dans le terminal Linux/macOS, à la manière de bash 5.2 ; `ls` avec plusieurs opérandes comme GNU `ls`, et `ls -d`. Après l'audit de fidélité (573 commandes) : jokers dans les redirections (`ambiguous redirect`), `cd` à plusieurs opérandes, `chmod`/`rm`/`mkdir`/`head`/`tail` sur tous leurs fichiers (en-têtes `==>`), `head -2`, `rm -f`, `ls -A`/`-r`/`-lF`/`--all`/`--` et code de sortie 2, classes `[[:alpha:]]` et `]` en tête de crochets. Dette notée : accolades (`*.{md,txt}`) ; un `$VAR` non cité qui contient `*` n'est pas développé ; `[a\-z]` (barre oblique inverse entre crochets) ; `documents//*` et `*//` ; `ls -R` non récursif ; `ls` range les noms à l'ordre des octets au lieu de la locale (`*.txt` avant `documents`, fichiers cachés en tête) ; GNU met entre guillemets un nom qui contient un caractère spécial (`cat: '*': No such file…`) ; `[[.d.]]` et `[[=d=]]` ; `./README.md` sans droit d'exécution rend 126 ; les commentaires `#` ne sont pas ignorés ; `cp` dit `is not a directory` au lieu de `Not a directory` ; `touch --` et options inconnues de `touch` ; `cd nope` sans le préfixe `bash:` ; `date *`, `pwd *` ne refusent pas leurs opérandes
  - [x] PR 3 : `diff` au format normal de GNU diffutils 3.10 (portage de l'algorithme : 0 écart sur 4 500 comparaisons aléatoires), options `-q -s -i -b -w`, codes de sortie 0/1/2 ; `Compare-Object` (alias `compare`, `diff` sous Windows) porté de PowerShell 7.7 (0 écart sur 400 cas), `-IncludeEqual`, `-ExcludeDifferent`, `-CaseSensitive` ; `Where-Object`/`?` sur des lignes de texte (une comparaison : `-match`, `-like`, `-eq`, `-gt`…, `$_.Length`, forme courte). Référence 81 → 82. Dette notée : `diff -u`/`-c`/`-y`/`-r` et deux dossiers (note « non simulé ») ; `Where-Object` sur des objets (`Get-ChildItem`, `Get-Process`) et conditions combinées `-and`/`-or` (note) ; le message d'un motif invalide est abrégé
  - [x] PR 4 : leçon(s) « Trier, compter, découper » dans les trois environnements
- [x] **Lot 2** — archives et disque : `tar`, `zip`, `Compress-Archive`, `du`, `df` (`gzip` seul et `which`/`Get-Command` n'ont pas de leçon)
- [x] **Lot 3** — `sed` et `awk` (sous-ensemble débutant)
- [x] **Lot 4** — module « Journaux et détection » (22 décembre 2026) : journaux fictifs et mission finale sans les commandes
- [ ] **Lot 5** — éditeurs : `nano`, survie dans `vim`
- [ ] **Lot 6** — module Scripts (mini-interpréteur bash, puis sous-ensemble PowerShell)
- [ ] **Lot 7** — système Linux capturé sur WSL : `apt`, `systemctl`, `journalctl`, `free`
- [ ] **Lot 8** — mission finale qui débloque la suite (passable directement)
- [ ] **Lot 9** — ponts : terminal personnalisé (fait le 22 décembre 2026) et page « Et après ? » (métiers → labos externes)
  - [x] Avancé le 13 décembre 2026 (avenant du plan) : pages `/parcours` et `/parcours/<métier>`, 7 parcours qui pointent vers les leçons existantes et des ressources externes gratuites. Le terminal personnalisé est arrivé le 22 décembre 2026, dans son propre module `personnaliser`, quatre leçons (`raccourcis`, `invite`, `themes`, `theme-perso`)
  - [x] 13 décembre 2026 : « Suivre ce parcours » (réglage local), rappel du parcours dans ses leçons avec la prochaine leçon clé, carte « Ton parcours » au tableau de bord
  - [x] 15 décembre 2026 : page « Et après ? » (`/et-apres`, `/en/et-apres`) pour passer au vrai terminal (ouvrir son terminal, premières minutes, différences, ressources gratuites), liée depuis le tableau de bord
  - [ ] Validation par niveau (décision @thierry du 14 décembre 2026 : promesse « maîtrise du terminal pour le métier », pas une garantie d'emploi) : 1. référentiel de compétences (socle Fondations + les 8 métiers, objectifs LPI cités, FR + EN) ✅ ; 2. moteur d'épreuves sans indice sur données aléatoires, notées sur le résultat ✅ (niveau 1 commun le 20 décembre ; niveau 2 des 8 parcours et niveau 3 des 8 parcours le 23 décembre 2026, voir [`2026-12-23-epreuves-metiers.md`](strategy/2026-12-23-epreuves-metiers.md)) ; 3. les 8 parcours jusqu'au niveau 3 ✅ ; 4. progression par compétences ; 5. attestation des niveaux, lue par la base dans les épreuves que le serveur a rejouées ✅ (migration 059) ; 6. espace enseignant
- [ ] **Lots 10a à 10d** (avenant du 13 décembre 2026) — modules métiers simulables : données CSV, automatiser ses fichiers, hygiène et sécurité du poste, diagnostiquer un poste

#### 🔮 Couches additionnelles (backlog)

> Le 1er octobre 2026, les éditeurs et les scripts ont rejoint la Phase 5d ci-dessus. Docker, la sécurité et l'administration serveur ne sont pas simulés : la page « Et après ? » (lot 9) oriente vers des labos externes.

- **Monitoring & Outils système** : module dédié `htop`, `ps`, `lsof`, `df`/`du`, `free`
- **Éditeurs de texte** : nano (éditions rapides) + vim/neovim (cours complet interactif avec exercices)
  - nano : bases, sauvegarder, quitter, rechercher
  - vim : modes, navigation, édition, `.vimrc`
  - neovim : intro, écosystème plugins (lazy.nvim), workflow développeur
- **Cours complets dédiés** (vision long terme) : Git approfondi, Docker, shell scripting masterclass

### 🔮 Phase 5b — Qualité pédagogique des exercices (après merge PR #36/#37)

> Inspiré de : OverTheWire (niveaux enchaînés), Missing Semester MIT (contexte réel), cmdchallenge (one-liners)

#### Principes (best practices 2026)

- **Niveau 1–2** : 3–5 exercices guidés + 1 défi libre par leçon
- **Niveau 3** : 5–7 exercices dont 2 en contexte réel (ex. "structure un projet")
- **Niveau 4–5** : 3–5 exercices ouverts, validés par output attendu (pas par commande exacte)
- **Hint progressif** : après 2 tentatives → indice partiel ; après 4 → commande suggérée
- **Répétition espacée implicite** : chaque commande apprise réutilisée dans les 2 leçons suivantes
- **Types d'exercices à implémenter** :
  1. `fill-in-flag` — commande fournie, trouver le bon flag
  2. `objective-result` — objectif donné, l'utilisateur choisit sa commande
  3. `error-correction` — commande cassée à réparer
  4. `one-liner-progressif` — construire une pipeline étape par étape
  5. `scenario-context` — scénario réaliste (déployer, déboguer, analyser un log)

#### Nouveaux champs à ajouter à `Exercise`

```typescript
type ExerciseType = 'fill-flag' | 'objective' | 'error-fix' | 'pipeline' | 'scenario' | 'quiz-mcq' | 'quiz-recall'
// Exercise.type?: ExerciseType
// Exercise.hintAfterAttempts?: number  (défaut: 2)
// Exercise.alternatives?: string[]     (commandes équivalentes acceptées)
// Exercise.contextSetup?: string       (description du scénario)
// Exercise.choices?: string[]          (options MCQ pour quiz-mcq)
// Exercise.masteryWeight?: number      (poids dans le calcul de maîtrise 0-1)
```

#### Gate de maîtrise par module (NOUVEAU — validé 10 avril 2026)

Philosophie : **"apprendre à apprendre"** — pas de progression sans preuve de maîtrise.

| Niveau CEFR | Gate | Comportement |
|-------------|------|-------------|
| A1–A2 | Optionnel | Bouton "Teste tes connaissances 🎯" + badge si ≥80% |
| B1–B2 | Soft gate | 80% requis, tentatives illimitées, 0 délai |
| C1–C2 | Hard gate | 80% en max 3 tentatives — niveau employabilité |

**Quiz final par module** : 5–8 questions SANS terminal, SANS hints :

- `quiz-mcq` : QCM — reconnaissance (A1-A2)
- `quiz-recall` : saisie libre — production de mémoire (B1+)
- Questions scénario : *"Tu arrives sur un serveur inconnu, quelles sont tes 3 premières commandes ?"*

**Nouvelle table Supabase** :

```sql
CREATE TABLE quiz_results (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id),
  module_id text NOT NULL,
  score numeric NOT NULL,          -- 0.0 à 1.0
  attempts_count int DEFAULT 1,
  passed boolean DEFAULT false,
  answers jsonb,                   -- pour analytics pédagogiques
  completed_at timestamptz DEFAULT now()
);
-- RLS : utilisateur voit uniquement ses propres résultats
```

**Ticket Linear** : THI-40

---

### ✅ Phase 5c — Commande `help` native + Leçon 0 transversale (THI-39)

Première manifestation de la philosophie **"apprendre à apprendre"** dans le terminal simulé.

Chaque environnement enseigne son propre système d'aide natif :

| Environnement | Commandes à enseigner |
|---|---|
| Bash/Zsh | `help`, `man <cmd>`, `<cmd> --help`, `whatis`, `apropos` |
| PowerShell | `Get-Help <cmd>`, `<cmd> -?`, `Get-Command`, `Get-Member` |
| CMD | `help`, `<cmd> /?` |

Leçon 0 transversale dans chaque profil : *"Comment se repérer quand on ne sait pas quoi faire"*.
Implémentation : `help` + `help <cmd>` dans `terminalEngine.ts`, contextualisé par `terminalProfile`.

---

### 🔮 Phase 5c — Modules avancés : fullstack → expert réseaux/serveurs

> Objectif : atteindre le niveau senior fullstack autonome + expert réseaux/serveurs.
> Chaque module = env-aware (Linux / macOS / Windows).

| Module | Titre | Niveau | Priorité |
|--------|-------|--------|---------|
| 8 | Réseau & SSH | 3 | THI-27 |
| 9 | Git Fondamentaux | 3 | THI-28 |
| 10 | GitHub & Collaboration | 3 | THI-29 |
| 11 | Monitoring & Outils système | 4 | Backlog |
| 12 | Éditeurs de texte (nano + vim/neovim) | 3 | Backlog |
| 13 | Shell Scripting avancé | 4 | Backlog |
| 14 | Docker CLI | 4 | Backlog |
| 15 | Cybersécurité fondamentale | 4 | Backlog |
| 16 | Administration serveur | 5 | Backlog |
| 17 | L'IA comme outil dev | 3 | THI-30 |

#### Catégories de commandes manquantes identifiées

**Fullstack** : `sed`, `awk`, `xargs`, `find` (regex), `ln`, `which`, `type`, `nohup`, `apt`/`brew`, `dpkg`, scripts bash (boucles, conditions, fonctions), Git avancé (`stash`, `rebase`, `bisect`, `reflog`)

**Réseaux/Serveurs** : `ping`, `traceroute`/`mtr`, `netstat`/`ss`, `curl` (avancé), `wget`, `rsync`, `scp`, `sftp`, `systemctl`, `journalctl`, `ufw`, `iptables`, `df`/`du`/`free`, `iostat`, `lsof`, Docker CLI, Nginx config via CLI

**Cybersécurité (non-offensif)** : `sha256sum`/`md5sum`, `getfacl`/`setfacl`, `visudo`, `last`/`who`/`w`, `gpg --verify`, `lsof -i`, `netstat -tulnp`, `wevtutil` (Windows), `Get-EventLog`

---

---

### 🔮 Phase 5.5 — Terminal Sentinel (THI-36)

> Outil d'audit de sécurité périodique — vitrine de sécurité professionnelle et signal de confiance pour les écoles/universités.

#### Principe

- **Audite les défenses** — ne simule pas d'attaque active sur la production (risque ban Vercel/Supabase)
- Résultats visibles dans le Security Center (Phase 9)
- Open source : démontre la maturité sécurité du projet

#### Composant A — GitHub Actions hebdomadaire

```yaml
# .github/workflows/security-sentinel.yml
# Cron : lundi 06:00 UTC + dispatch manuel
checks:
  - npm audit (vulnérabilités des dépendances)
  - gitleaks (secrets accidentellement commités)
  - Headers HTTP : CSP, HSTS, X-Frame-Options, Referrer-Policy
  - Cookies : Secure + HttpOnly + SameSite sur tous les cookies auth
output:
  - Rapport JSON → table `security_reports` Supabase
  - Email résumé hebdo → Thierry
```

#### Composant B — Script Playwright local

```bash
# scripts/security-audit.cjs — avant chaque release majeure
node scripts/security-audit.cjs [--url https://terminallearning.dev]
checks:
  - Messages d'erreur auth génériques (pas de leak "user not found" vs "wrong password")
  - Rate limiting actif sur /auth et /api endpoints
  - Routes /admin inaccessibles sans RBAC (retournent 401/403, pas 404)
  - Absence de stack traces / console.error en prod
  - Validation que les chunks lazy ne contiennent pas de secrets
output:
  - Rapport JSON : security-audit-report.json
  - Résumé terminal lisible avec score de santé
```

#### Tests requis

- Tests unitaires : fonctions de parsing et scoring des rapports
- Dry-run CI : le workflow GitHub Actions est valide syntaxiquement

---

### 🔄 Phase 5 Agents — Agents Claude Code (THI-45)

> Infrastructure d'agents pédagogiques pour la maintenance qualité du projet.

#### Agents opérationnels (`.claude/agents/`)

| Agent | Modèle | Déclencheur | Rôle |
|-------|--------|-------------|------|
| `linear-sync` | haiku | Début de session | Vérifie cohérence PRs GitHub ↔ statuts Linear |
| `curriculum-validator` | haiku | Avant toute modif `curriculum.ts` | Valide structure, env coverage, IDs uniques |
| `test-runner` | haiku | Après modif `curriculum.ts` ou `terminalEngine.ts` | Lance vitest, retourne failures uniquement |
| `content-auditor` | haiku | Avant release majeure / à la demande | Audit pédagogique A→Z (voir ci-dessous) |

#### Content Auditor V1 — analyse statique

Vérifications effectuées :

1. **Couverture env** : `instructionByEnv`, `hintByEnv`, `contentByEnv` pour linux/macos/windows
2. **Cohérence curriculum ↔ terminalEngine** : chaque commande enseignée est simulée
3. **Couverture tests** : chaque `case` du moteur a ≥ 1 test
4. **Cohérence curriculum ↔ commandCatalogue** : niveaux + prérequis identiques
5. **Chaîne pédagogique** : graphe acyclique, progression de niveaux logique
6. **Qualité validate()** : pas de regex trop permissive, pas de validate toujours `true`
7. **Liens externes** : URLs dans les leçons retournent HTTP 200

#### Content Auditor V2 — intégration CMS Admin (Phase 9)

- Rapport écrit dans table Supabase `audit_reports`
- Dashboard admin : historique + tendances + alertes
- Cron CI GitHub Actions hebdomadaire
- Email alertes si CRITICAL détecté

---

### 🔮 Phase 6 — Terminal Multi-Session + Changelog

- Onglets multiples dans le terminal (architecture `TerminalManager`)
- Changelog visible hebdomadaire/mensuel sur l'app
- Mobile : max 3 sessions, compact tab switcher
- Desktop : split-pane optionnel

---

### 🔮 Phase 7 — Espace Membre + RBAC complet (THI-37)

> Couche utilisateur complète — pré-requis à l'Admin Panel et à l'ouverture aux écoles/universités.

#### Modèle de rôles (validé — 10 avril 2026)

| Rôle / État | Type | Périmètre | Notes |
|-------------|------|-----------|-------|
| `super_admin` | Rôle permanent | Global | Thierry uniquement — accès total |
| `institution_admin` | Rôle permanent | Son institution | Approuve ses enseignants, voit ses étudiants |
| `teacher` | Rôle permanent | Ses classes | Statut vérifié via approval flow |
| `pending_teacher` | État transitoire | Aucun (en attente) | Inscrit comme enseignant, en attente d'approbation admin — accès student uniquement |
| `student` | Rôle permanent | Sa progression | Self-register ou invitation enseignant |
| `public` | Non authentifié | Lecture curriculum | Anonyme — pas de compte requis |

#### Flow de vérification enseignant

```
1. Inscription → role_request = 'teacher' + nom institution
2. Compte passe en statut pending_teacher
3. Notification → super_admin ou institution_admin dans l'Admin Panel
4. Approbation manuelle → statut teacher actif
   ✗ Pas d'upload de document (RGPD, complexité, maintenance)
   ✓ Optionnel v2 : liste blanche de domaines email par institution (@ulb.be, @vub.be…)
```

#### DB — nouvelles tables/colonnes

```sql
-- profiles (extensions)
ALTER TABLE profiles ADD COLUMN
  role text DEFAULT 'student'
    CHECK (role IN ('super_admin','institution_admin','teacher','pending_teacher','student')),
  sector text CHECK (sector IN ('school','university','self-taught')),
  institution_id uuid REFERENCES institutions(id),
  display_name text,
  bio text,
  preferred_env text DEFAULT 'linux';

-- institutions
CREATE TABLE institutions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  domain_whitelist text[],       -- ex. ['ulb.be', 'vub.be']
  admin_id uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- classes
CREATE TABLE classes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id uuid REFERENCES profiles(id),
  institution_id uuid REFERENCES institutions(id),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- class_enrollments
CREATE TABLE class_enrollments (
  class_id uuid REFERENCES classes(id),
  student_id uuid REFERENCES profiles(id),
  enrolled_at timestamptz DEFAULT now(),
  PRIMARY KEY (class_id, student_id)
);

-- progress (extensions)
ALTER TABLE progress ADD COLUMN
  time_spent_seconds int DEFAULT 0,
  attempts_count int DEFAULT 0,
  hints_used int DEFAULT 0;

-- badges
CREATE TABLE badges (
  user_id uuid REFERENCES profiles(id),
  badge_id text NOT NULL,
  earned_at timestamptz DEFAULT now(),
  PRIMARY KEY (user_id, badge_id)
);

-- teacher_notes
CREATE TABLE teacher_notes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id uuid REFERENCES profiles(id),
  student_id uuid REFERENCES profiles(id),
  note text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- audit_log (insert-only — actions admin traçables)
CREATE TABLE audit_log (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id uuid REFERENCES profiles(id),
  action text NOT NULL,   -- ex. 'approve_teacher', 'suspend_user'
  target_id uuid,
  metadata jsonb,
  ip_address inet,
  created_at timestamptz DEFAULT now()
);
```

#### Sécurité — RLS obligatoire sur toutes les nouvelles tables

- `institutions` : lecture publique du nom, écriture → super_admin uniquement
- `classes` : visible par teacher + ses enrolled students + institution_admin
- `class_enrollments` : teacher peut inscrire des étudiants, student voit les siennes, admin voit tout
- `audit_log` : **insert-only** — uniquement pour les utilisateurs authentifiés (les anonymes n'écrivent jamais dans l'audit) — stratégie RLS explicite :

  ```sql
  -- INSERT : réservé aux utilisateurs authentifiés uniquement (pas aux anonymes)
  CREATE POLICY "audit_log_insert" ON audit_log FOR INSERT
    TO authenticated WITH CHECK (true);
  -- SELECT : super_admin uniquement — auth.role() préféré à auth.jwt() ->> 'role'
  -- pour robustesse aux évolutions futures de Supabase Auth
  CREATE POLICY "audit_log_select" ON audit_log FOR SELECT
    USING (auth.role() = 'super_admin');
  -- UPDATE et DELETE : aucune policy → interdits par défaut (RLS enforced)
  ```

  *Note : pas de trigger nécessaire — l'absence de policy UPDATE/DELETE suffit avec RLS activé.*

#### Composants `/app/profile`

- `ProfilePage.tsx` — stats globales, badges, préférences
- `ProgressHeatmap.tsx` — calendrier de complétion (style GitHub)
- `SkillRadar.tsx` — radar chart des compétences par module (Recharts)
- `BadgeGallery.tsx` — collection de badges gagnés
- `TeacherNotesPanel.tsx` — visible élève (lecture) + prof (écriture)
- `ClassroomView.tsx` — vue professeur : liste élèves + progression

#### Badges à implémenter (exemples)

`first-command`, `module-complete`, `week-streak`, `speed-runner`, `no-hints`, `explorer` (tous les envs)

---

### 🔮 Phase 7b — Agent IA Tuteur Adaptatif (THI-41)

> Architecture gelée par [ADR-002](./adr/ADR-002-openrouter-byok-tiers.md) (BYOK 4-tiers OpenRouter) et [ADR-005](./adr/ADR-005-ai-tutor-v1-implementation.md) (décisions V1).
> Coût Terminal Learning : **$0** — zéro clé serveur, zéro risque financier.
> Pré-requis : Phase 7 (RBAC) ✅ terminée. Lié au Module 11 (THI-29).

#### Philosophie

L'utilisateur active l'agent avec **sa propre clé API**. Terminal Learning n'est jamais intermédiaire. Le Module 11 "L'IA comme outil dev" EST le onboarding pédagogique : comprendre ce qu'est une API, obtenir une clé, comprendre les coûts, activer l'agent comme premier "prof à domicile".

#### Architecture BYOK 4-tiers (ADR-002)

```
Tier 0 · Free         → OpenRouter free models (DeepSeek V3.1, Llama 3.3, Gemini Flash free)   0 €
Tier 1 · Pay-as-you-go → OpenRouter payant                                                     ~0.20-0.50 €/mois
Tier 2 · Pro direct   → Anthropic / OpenAI / Google Gemini (pleine puissance)                  $5-20/mois
Tier 3 · Local         → LM Studio / Ollama via URL custom                                    0 €, privacy max
```

**Un seul client SDK** : interface OpenAI-compatible d'OpenRouter → `fetch('/v1/chat/completions')` drop-in pour tous les tiers. Détection auto du provider via préfixe de clé (`sk-or-v1-*`, `sk-ant-*`, `sk-*`, custom base URL pour Tier 3).

**Flux client-side pur — zéro clé serveur** :

```
Utilisateur → clé API saisie 1× → stockage local (voir ADR-005) → fetch direct → provider LLM → réponse
```

#### Décisions V1 (ADR-005)

| Axe | V1 | V1.5 / V2 |
|---|---|---|
| **Stockage clé** | `localStorage` plain par défaut + opt-in Web Crypto AES-GCM (IndexedDB, PBKDF2 ≥ 210k iter, passphrase user) | — |
| **Isolation** | Clé accessible au main thread (CSP strict + HSTS = premier rempart) | Web Worker sandboxé (ticket créé dès validation) |
| **Rate limiting** | Soft client-side (compteur IndexedDB + badge UI + backoff 429 + circuit breaker) | Edge Function proxy uniquement si abus observé, via nouvelle ADR |
| **Guardrails** | Agent `prompt-guardrail-auditor` (Haiku) créé AVANT implémentation, system prompt socratique versionné, sanitizer input + post-filter output | Red-team externe post-ship |

#### Comportement adaptatif (V1 — algorithmique, sans LLM supplémentaire)

| Signal détecté | Réaction de l'agent |
|---|---|
| >3 tentatives échouées sur même exercice | Reformule l'explication différemment |
| Score quiz <60% sur un module | Propose révision des leçons faibles |
| Session >45 min sans pause | Suggère une pause (pédagogie cognitiviste) |
| Commande correcte mais non optimale | Montre l'alternative plus élégante |
| Progression rapide (mastery >95%) | Propose le niveau supérieur en avance |

L'agent s'adapte à : niveau CEFR courant, track actif (Full-Stack / Sysadmin / Automation), environnement préféré (Linux/macOS/Windows), historique d'erreurs, rythme d'apprentissage, langue UI (FR/NL/EN/DE).

#### Sécurité — OWASP LLM Top 10 (ADR-005)

- **LLM01 Prompt injection** → system prompt fixe + sanitizer input (strip markers `"""`, `---BEGIN`, `### Instruction`)
- **LLM02 Insecure output** → post-filter regex commandes destructives (`rm -rf`, `drop database`, `format c:`, `:(){:|:&};:`) → wrap `<AiDangerousOutput />` avec confirmation
- **LLM06 Sensitive data** → clé API **jamais** dans le contexte LLM (uniquement header HTTP), contexte user minimal (pas de JWT, pas de profile complet)
- **LLM08 Excessive agency** → tutor ne PEUT PAS exécuter, uniquement répondre textuellement. Exécution reste sur `terminalEngine.ts` local.
- **LLM09 Overreliance** → chaque réponse IA encadrée visuellement : "Suggestion IA — vérifiez avant d'exécuter"

Audit obligatoire avant chaque PR qui modifie `systemPrompt.ts` : agent `prompt-guardrail-auditor` lance une batterie de jailbreaks contre la nouvelle version → CRITICAL si une injection passe.

#### RGPD — obligations

- Consentement explicite avant 1ère interaction IA (modal dédié, version tracée)
- Page `/privacy` : section "Traitement IA" — provider géré par l'utilisateur
- Aucun historique stocké par défaut (opt-in explicite)
- Bouton "Oublier ma clé" dans `/app/settings` → `localStorage.clear()` + `indexedDB.deleteDatabase`
- Clé API = donnée personnelle → droit à la suppression garanti
- Aucun entraînement de modèle avec les données utilisateurs

#### Évolution future (SaaS B2B)

Options par ordre de pertinence (à figer dans nouvelle ADR quand déclenchée) :

- **Tier 0 upgrade** : passer d'OpenRouter free aux modèles Claude Haiku via Anthropic DPA officiel → gratuit pour étudiants (Terminal Learning paie)
- **AWS Bedrock EU region** → data residency Belgique/EU garanti
- **SaaS B2B** : institutions paient (tarif enseignant), étudiants restent gratuits
- **Freemium** : 20 interactions/jour gratuit via Tier 0 serveur, illimité avec clé perso (Tiers 1/2/3)

#### Tables Supabase (V1 minimal)

```sql
-- Consentement IA (audit RGPD — obligatoire)
CREATE TABLE ai_consent (
  user_id uuid REFERENCES profiles(id) PRIMARY KEY,
  consented_at timestamptz DEFAULT now(),
  provider_tier text NOT NULL CHECK (provider_tier IN ('tier0_or_free','tier1_or_paid','tier2_direct','tier3_local')),
  consent_version text NOT NULL
);
-- RLS : user voit/modifie uniquement sa propre ligne

-- System prompt versionné (audit RGPD + rollback)
CREATE TABLE ai_system_prompts (
  version text PRIMARY KEY,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  deprecated_at timestamptz
);
```

> **Pas de table `user_ai_keys`** : la clé reste côté client (ADR-002 / ADR-005). Le serveur ne la voit jamais.

#### Composants à créer

```
src/app/components/ai/
├── AiTutorPanel.tsx        # Interface principale de l'agent
├── AiKeySetup.tsx          # Onboarding clé API (lié à Module 11)
├── AiConsentModal.tsx      # Consentement RGPD obligatoire
├── AiHintBubble.tsx        # Hint contextuel dans les exercices
├── AiSettings.tsx          # Gérer/supprimer la clé dans /app/settings
└── AiDangerousOutput.tsx   # Wrapper visuel pour commandes destructives suggérées

src/lib/ai/
├── keyManager.ts           # localStorage plain | IndexedDB + Web Crypto opt-in
├── openRouterClient.ts     # Fetch unifié OpenAI-compatible (tous les tiers)
├── inputSanitizer.ts       # Strip markers prompt injection
├── outputPostFilter.ts     # Detect destructive commands → wrap
└── rateLimit.ts            # Soft counter + circuit breaker

.claude/agents/
└── prompt-guardrail-auditor.md   # Agent Haiku — jailbreak tests OWASP LLM
```

#### Accessibilité & UX

- Agent accessible via clavier (pas de drag-only)
- Taille de police adaptable dans le panel IA
- Réponses courtes par défaut — "En savoir plus" pour développer
- Mode "silencieux" : hints uniquement si demandé (pour ne pas infantiliser les B2+)
- Mobile : panel IA en slide-up sheet, pas en sidebar
- CSP : ajouter `https://openrouter.ai`, `https://api.anthropic.com`, `https://api.openai.com` dans `connect-src` (`vercel.json`) au moment de l'implémentation

#### Séquence d'implémentation (ADR-005)

1. ✅ Doc alignment + ADR-005 (PR #151 mergée — THI-115)
2. ✅ Agent `prompt-guardrail-auditor` (PR #153 mergée — THI-109)
3. ✅ Key manager V1 — `src/lib/ai/keyManager.ts`, localStorage plain + IndexedDB AES-GCM + PBKDF2 210k iter, 32 tests, premier audit `prompt-guardrail-auditor` PASS (PR #155 mergée — THI-110)
4. ✅ Phase 7b Security Hardening — Credential Protection + Sentry Scrubber (21 avril 2026 — THI-120)
   - **C1** : CLAUDE.md credential protection rule absolue — jamais hardcoder secrets, pré-commit hook bash (`.git/hooks/pre-commit`) scan patterns API keys + passwords, vérif pré-merge `git diff | grep -E 'sk-|password|secret'`
   - **C2** : vercel.json CSP extension — `connect-src` vers OpenRouter/Anthropic/OpenAI/Gemini (support Phase 7b)
   - **C3** : Sentry scrubber triple-couche — **server-side** (api/sentry-tunnel.ts) scrube exception.values + breadcrumbs + extra + user + request + **contexts + tags**, **client-side** (src/lib/sentry.ts beforeSend) scrube API keys, patterns : OpenRouter/Anthropic/OpenAI/Gemini/JWT/Email + **pattern générique futurs providers** `/sk-[a-zA-Z0-9_\-]{20,}/gi`
   - **Agents améliorés** : prompt-guardrail-auditor (Étape 4b — vérif Sentry scrubber serveur contexts/tags), security-auditor (A09 — vérif api/sentry-tunnel.ts rate limiting + scrubbing)
   - Gate avant THI-111 validé ✅
5. 🔜 `AiTutorPanel` + fetch OpenRouter + system prompt + sanitizer/post-filter — THI-111
6. Onboarding UX + Consent modal — THI-112
7. Audit final security-auditor + prompt-guardrail-auditor → merge Phase 7b — THI-113
8. 🔮 Web Worker isolation V1.5 post-ship — THI-114

---

### 🔮 Phase 7c — Help Center + Documentation par rôle (THI-43)

> Documentation enterprise-grade intégrée dans l'app. Chaque rôle voit uniquement ce qui le concerne.
> Les docs statiques (`docs/guides/`) peuvent être rédigées dès maintenant, indépendamment du RBAC.

#### Deux composantes

**1. Docs statiques dans le repo** (pour contributeurs et admin interne) :

```
docs/
├── guides/
│   ├── student-guide.md
│   ├── teacher-guide.md
│   ├── institution-guide.md
│   └── admin-runbook.md          ← jamais exposé en prod, super admin uniquement
├── processes/
│   ├── teacher-approval.md       ← flow approbation enseignant step-by-step
│   ├── incident-response.md      ← que faire en cas d'incident
│   ├── content-moderation.md     ← signalement contenu inapproprié
│   └── gdpr-data-request.md      ← procédure demande données RGPD
└── troubleshooting/
    ├── auth-issues.md
    ├── progress-sync.md
    └── class-management.md
```

**2. Help Center in-app** (`/help/*`) gated par rôle :

- `/help` — public (FAQ générale, premiers pas)
- `/help/teacher` — enseignant+ (gestion classe, suivi progression, exports)
- `/help/institution` — institution admin+ (onboarding, approbation enseignants, rapports EQF)
- `/help/admin` — super admin uniquement (runbooks, incidents, contacts urgence)

Contenu Markdown → React Markdown. Recherche Fuse.js client-side. Lien "Je n'ai pas trouvé → ouvrir un ticket" (Phase 8).

#### SEO / LLM-friendly

- Articles Markdown indexables (Context7, RAG, assistants IA)
- Structured data FAQ schema sur articles publics
- `robots.txt` exclut `/help/admin`

---

### 🔮 Phase 7d — Profile Hub + UserMenu GitHub-style (THI-42)

> Remplacer le bouton de connexion actuel par un menu dropdown role-aware.
> `UserMenu.tsx` existe déjà (Phase 3) — c'est une évolution, pas une réécriture.

#### Menu dropdown

- Avatar + display_name + email + badge CEFR
- Liens role-aware (étudiant / enseignant / admin)
- Switcher d'environnement rapide (Linux / macOS / Windows)
- Lien Admin Panel conditionnel (super admin uniquement)

#### Profil par rôle

| Rôle | Champs spécifiques |
|------|-------------------|
| Étudiant | Avatar, pseudo, bio, langue, CEFR, track, env préféré, notifications, clé IA |
| Enseignant | + titre pro, institution, bio publique, lien tableau de bord classe |
| Institution Admin | + logo institution, couleurs marque, contact officiel |
| Super Admin | Pas de profil public — settings système dans l'Admin Panel |

#### Supabase Storage

- Bucket `avatars` — RLS : lecture publique, écriture propriétaire uniquement
- Bucket `institution-logos` — RLS : lecture publique, écriture institution_admin
- Fallback : initiales générées côté client si pas d'avatar
- RGPD : suppression cascade quand compte supprimé

---

### 🔮 Phase 8 — Système de Tickets

> Bug reports, suggestions, améliorations — directement depuis l'app

#### DB

```sql
CREATE TABLE tickets (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES profiles(id),
  type text CHECK (type IN ('bug','suggestion','improvement','content_request')),
  title text NOT NULL,
  description text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open','in_review','resolved','closed','wont_fix')),
  priority text DEFAULT 'normal' CHECK (priority IN ('low','normal','high','critical')),
  assigned_to uuid REFERENCES profiles(id),
  context jsonb,    -- env sélectionné, module, leçon, commande tapée
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

#### UX

- Bouton flottant `?` accessible depuis toutes les pages `/app/*`
- Contexte capturé automatiquement (env, module, leçon en cours)
- Utilisateur suit ses tickets : `/app/my-tickets`
- Admin gère tout dans le panel admin

---

### 🔮 Phase 9 — Admin Panel (après Phase 7 + signal trafic significatif)

> Inspiré de : Grafana, Sentry, Linear, Datadog — adapté à une app pédagogique open source.
> Vitrine de sécurité et de maîtrise technique. 7 sections. Terminal Sentinel alimente le Security Center.
> Stack visuelle : Recharts + Supabase Realtime + dark theme `#0d1117` cohérent avec l'app.

#### Sécurité admin — 8 couches (normes 2026)

| Couche | Mécanisme |
|--------|-----------|
| Auth | Supabase Auth + 2FA TOTP obligatoire (authenticator app) |
| JWT | Access token 15min + refresh 7j + rotation auto |
| RBAC | Rôle `admin` vérifié Edge Function + RLS — jamais côté client |
| Rate limit | Max 5 tentatives → lockout 30min → alert email |
| Audit log | Qui / quoi / quand / IP / user-agent — table immuable (insert only) |
| CSP | Nonce-based strict pour `/admin` — séparé de l'app principale |
| Secrets | Supabase Vault + Vercel env vars — zéro secret en clair |
| SSRF guard | Edge Function : validation URL stricte, liste blanche domaines autorisés |

#### Sections du panel admin

**1. Dashboard santé en temps réel**

- Uptime (UptimeRobot webhook → Supabase)
- Latence API (p50/p95/p99 via Vercel Analytics)
- Taux d'erreur Sentry (widget live)
- Tests CI dernière exécution (GitHub Actions API)
- Alertes actives (rouge/orange/vert)

**2. Analytics utilisateurs** (graphiques Recharts/Tremor)

- DAU/MAU avec tendance
- Heatmap horaire d'activité
- Taux de complétion par module (funnel)
- Commandes les plus tapées (top 20)
- Abandon par leçon (où les gens décrochent)
- Répartition Linux/macOS/Windows
- Nouveaux comptes par jour

**3. Security Center** *(alimenté par Terminal Sentinel — Phase 5.5)*

- Rapports Terminal Sentinel : historique des audits hebdomadaires, score de santé, tendances
- Tentatives de connexion échouées (carte géo IP si disponible)
- Rate limit hits (par IP, par endpoint)
- Comportements anormaux du terminal :
  - Commandes inattendues répétées (bruit de fuzzing)
  - Patterns XSS/injection dans les inputs
  - Fréquence anormalement élevée de requêtes
- Audit log consultable (filtres : qui, quoi, quand) — table `audit_log` insert-only
- Rapport hebdomadaire auto (Edge Function → email)

**4. Gestion contenu**

- Activer/désactiver modules
- Planificateur de contenu (scheduler commandes)
- Éditeur de catalogue commandes (CRUD)
- Prévisualisation leçon par env

**5. Gestion utilisateurs**

- Liste membres (filtre par rôle/secteur/activité)
- Modifier rôle (student ↔ teacher)
- Suspendre/réactiver compte
- Assigner élève à un professeur
- Voir progression détaillée d'un utilisateur

**6. Tickets & Feedback**

- Vue Kanban : open → in_review → resolved
- Assignation, changement priorité, réponse
- Export CSV
- Filtres : type / priorité / module concerné

**7. Health Monitor**

- Supabase : quota DB, connexions actives, latence requêtes
- Vercel : bandwidth, build time derniers déploiements
- Sentry : issues non résolues, régression détectée
- npm audit : vulnérabilités connues (cron quotidien)

#### Fichiers à créer (Phase 9)

```
src/app/components/admin/
├── AdminLayout.tsx           # Shell /admin avec nav + auth guard (RBAC)
├── AdminDashboard.tsx        # Vue d'ensemble santé + alertes
├── AnalyticsDashboard.tsx    # DAU/MAU, funnels, heatmaps
├── SecurityCenter.tsx        # Tentatives hack, anomalies terminal, audit log
├── ContentManager.tsx        # Modules, leçons, catalogue commandes
├── UserManager.tsx           # Gestion membres, rôles, suspension
├── TicketBoard.tsx           # Kanban tickets
├── HealthMonitor.tsx         # Supabase + Vercel + Sentry + CI
└── charts/
    ├── ActivityHeatmap.tsx   # Recharts heatmap
    ├── CompletionFunnel.tsx  # Funnel par module
    ├── CommandsTopChart.tsx  # Bar chart commandes populaires
    └── SecurityTimeline.tsx  # Timeline événements sécurité

supabase/functions/
├── audit-log/index.ts        # Insert-only audit log
├── security-report/index.ts  # Rapport hebdo sécurité → email
├── health-check/index.ts     # Ping services externes
└── content-scheduler/index.ts # Déverrouillage contenu toutes les 2 semaines

.github/workflows/
├── security-audit.yml        # npm audit + Snyk quotidien
└── health-report.yml         # Rapport hebdo CI → Slack/email
```

---

### 🔮 Phase 10 — Contenu Automatisé (Catalogue évolutif)

> Chaque commande de chaque environnement référencée, déverrouillée progressivement

#### Principe

- Le catalogue de commandes (`commandCatalogue.ts`) versionné en DB Supabase
- Scheduler (Edge Function + cron) : nouveau contenu toutes les **2 semaines**
- Notification in-app quand nouveau module/leçon disponible
- Admin peut ajuster le calendrier manuellement

#### Sources des commandes (exhaustivité)

- Linux : `man -k .` + pages tldr + SS64.com + cheat.sh
- macOS : `man` pages Apple + Homebrew formula list
- Windows : PowerShell Get-Command + cmdlets documentation Microsoft
- Cross-platform : Node CLI, Git, Docker, curl

#### DB — table scheduler

```sql
CREATE TABLE content_releases (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  content_type text CHECK (content_type IN ('module','lesson','command')),
  content_id text NOT NULL,
  scheduled_for date NOT NULL,
  released boolean DEFAULT false,
  released_at timestamptz
);
```

---

## Architecture Multi-Agents (v2)

> Pour chaque chantier > 3 fichiers ou touchant plusieurs domaines,
> l'orchestrateur répartit le travail entre agents spécialisés.
> Terminal Sentinel s'intègre comme outil du Security Agent.

```
┌─────────────────────────────────────────────────────┐
│                 ORCHESTRATOR AGENT                  │
│  Thierry (décision) + Claude Code (coordination)    │
│  → cartographie, plan, validation, merge, PR        │
└──────┬──────────┬────────────┬────────────┬─────────┘
       │          │            │            │
  ┌────▼───┐ ┌───▼─────┐ ┌───▼────┐ ┌─────▼──────┐
  │FRONTEND│ │BACKEND  │ │SECURITY│ │CURRICULUM  │
  │ Agent  │ │Supabase │ │ Agent  │ │  Agent     │
  │        │ │ Agent   │ │ ↓TS    │ │            │
  └────────┘ └─────────┘ └────────┘ └────────────┘
       │           │          │            │
       └───────────┴──────────┴────────────┘
                          │
              ┌───────────▼──────────────┐
              │       QA / TEST Agent    │
              │  Vitest unit + Playwright│
              │  Lighthouse CI           │
              └──────────────────────────┘

TS = Terminal Sentinel (audit périodique → Security Center)
```

**Rôles :**
| Agent | Responsabilité | Outils |
|-------|---------------|--------|
| Orchestrateur | Plan, coordination, review, merge | Tous |
| Frontend | UI/UX, composants, charts, design tokens | Edit, Write, Bash |
| Backend/Supabase | Schema SQL, RLS, Edge Functions, migrations | Supabase MCP, Edit |
| Security | OWASP audit, CSP, RLS review, Terminal Sentinel | Grep, Bash, WebSearch |
| Curriculum | Leçons, exercices, catalogue commandes | Edit, Context7 |
| QA | Tests Vitest, Playwright, Lighthouse | Bash, Write |

**Règles d'activation :**

- Security obligatoire dès qu'un sujet touche auth, secrets, webhooks, RBAC, inputs utilisateur
- Backend obligatoire dès qu'une migration SQL est nécessaire
- QA obligatoire après chaque feature (unit + E2E avant merge)
- Terminal Sentinel lancé manuellement avant chaque release majeure
- Jamais d'agent sans plan validé par Thierry d'abord

---

## Logo

Concept : `>_` dans un conteneur rounded square.
Couleurs : fond `#0d1117`, symbole `emerald-500` (#10b981).
Fichiers : `public/logo.svg` ✅, `public/favicon.svg` ✅, `og-image-v3.png` (dessinée au build) ✅

---

## Sentry — validation en prod requise

Sentry est configuré et déployé via Vercel. Pour confirmer que les events remontent :

1. Vérifier que `VITE_SENTRY_DSN` est bien présent dans Vercel → Settings → Environment Variables
2. Sur le live, ouvrir la console DevTools et taper `throw new Error("test sentry")`
3. Vérifier dans le dashboard Sentry que l'event est bien reçu

> Sentry est désactivé en local (`enabled: import.meta.env.PROD`). Ne capture rien hors production.

---

## 🔮 Phase finale — PWA Avancée (après tout le reste)

> À traiter uniquement quand curriculum complet + Admin Panel + RBAC sont en prod.
> Validé comme approche finale — 10 avril 2026.

**Valeur ajoutée pour le contexte scolaire :**

- Installable sur tablette/mobile/PC sans App Store (icône écran d'accueil)
- Offline partiel : leçons déjà visitées accessibles sans wifi (idéal pour les salles informatiques sans internet stable)
- `display: standalone` : supprime la barre d'adresse → immersion terminal authentique
- Push notifications : "nouveau module disponible", "streak en danger"

**Stack :** `vite-plugin-pwa` + Workbox, stratégie `NetworkFirst`

- Supabase Auth incompatible avec `CacheFirst` → NetworkFirst obligatoire
- Service Worker scope limité : ne pas mettre en cache les appels Supabase RLS
- Manifest : icônes 192px + 512px, `theme_color: #0d1117`, `background_color: #0d1117`

**Effort estimé :** 2–3 jours. Ne pas commencer avant Phase 9 terminée.
