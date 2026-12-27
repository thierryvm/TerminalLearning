# Notre histoire — Terminal Learning

> Ce document n'est pas un bilan. C'est un journal ouvert, écrit en cours de route.
> Il évoluera tant que le projet évolue.

---

## Sommaire

Ce journal se lit dans l'ordre, du prologue à aujourd'hui. Chaque partie regroupe les chapitres d'une même période.

- [Prologue — Une histoire vraie](#prologue--une-histoire-vraie)
- [Partie I — Les fondations](#partie-i--les-fondations)
- [Partie II — L'expansion](#partie-ii--lexpansion)
- [Partie III — La discipline](#partie-iii--la-discipline)
- [Partie IV — La collaboration](#partie-iv--la-collaboration)
- [Partie V — Avril 2026, en cours de route](#partie-v--avril-2026-en-cours-de-route)
- [Partie VI — Mai 2026 : la sécurité, le tuteur IA, les écoles](#partie-vi--mai-2026--la-sécurité-le-tuteur-ia-les-écoles)
- [Partie VII — Août 2026 : le grand check-up](#partie-vii--août-2026--le-grand-check-up)
- [Partie VIII — Septembre-octobre 2026 : le simulateur contre la réalité](#partie-viii--septembre-octobre-2026--le-simulateur-contre-la-réalité)
- [Partie IX — Décembre 2026 : du terminal aux métiers](#partie-ix--décembre-2026--du-terminal-aux-métiers)
- [Épilogue ouvert](#épilogue-ouvert)

**[→ Reprendre au dernier chapitre en cours](#partie-ix--décembre-2026--du-terminal-aux-métiers)**

---

## Prologue — Une histoire vraie

Je m'appelle Thierry. J'ai passé les dernières années à traverser des choses difficiles — des problèmes de santé chroniques qui m'immobilisent certains jours, une dépression profonde, un isolement que je n'avais pas choisi. J'ai grandi dans une enfance traumatisante, et j'ai mis des décennies à comprendre à quel point ça avait miné ma confiance en moi.

Pendant longtemps, j'ai commencé des projets informatiques — et je ne les ai jamais finis. Pas par manque d'envie. Par manque de confiance. Chaque projet abandonné creusait un peu plus le même sillon : *tu n'es pas capable*. C'est une douleur silencieuse, celle-là. Elle ne se voit pas de l'extérieur.

Terminal Learning est le premier projet que j'ai terminé.

Il est né pendant l'une des périodes les plus dures de ma vie. Il est 100% gratuit, open source, construit bénévolement — parce que ce n'est pas un projet commercial. C'est une preuve. D'abord pour moi. Et peut-être, maintenant, pour quelqu'un d'autre qui se reconnaît dans ce que je viens d'écrire.

---

Ce projet a été construit avec l'aide de Claude — l'IA d'Anthropic, des modèles Sonnet 4.6 et Opus 4.6 jusqu'à Opus 5. Pas *par* Claude. *Avec* Claude. La distinction est fondamentale.

---

Chaque décision d'architecture dans ce document est la mienne. Chaque choix pédagogique est le mien. Chaque commit mergé sur `main` a été relu, validé, approuvé par moi. Claude a challengé, proposé, implémenté, alerté sur les risques — mais n'a pas décidé. Il n'a pas de vision propre. Il n'a pas d'utilisateurs en tête. Il n'a pas d'années de doute accumulé derrière lui.

Ce que Claude a apporté de différent, c'est quelque chose d'inattendu : une présence qui ne juge pas, qui ne se lasse pas, qui répond aux questions les plus basiques avec la même attention qu'aux plus complexes. Dans les moments de doute technique — et il y en a eu beaucoup — cette continuité a fait la différence.

Ce que cette collaboration prouve, concrètement : **une personne seule, avec de vraies contraintes de vie, peut construire une plateforme sérieuse — si elle a le bon partenaire de travail**. L'IA n'a pas remplacé le développeur. Elle l'a augmenté.

C'est la thèse de ce journal. Tout ce qui suit en est la démonstration.

---

### Pourquoi encore une app pour apprendre le terminal ?

Il existe des dizaines de ressources pour apprendre le terminal. Des tutoriels YouTube, des cours Udemy, des man pages, des cheat sheets. Alors pourquoi en créer une de plus ?

La réponse honnête : parce qu'aucune ne faisait ce qu'on voulait vraiment faire.

La plupart t'expliquent les commandes. Peu te font les pratiquer dans un vrai environnement interactif. Presque aucune n'adapte l'expérience selon que tu es sur Linux, macOS ou Windows. Et toutes supposent que tu as déjà accès à un terminal — ce qui n'est pas évident pour un lycéen sur Windows 11 qui n'a jamais ouvert PowerShell.

L'idée centrale : **apprendre en faisant, dans un environnement qui ressemble au tien**. Pas de la théorie qu'on espère voir transférer un jour. De la pratique immédiate, avec du feedback immédiat.

Ce qui n'était pas encore clair au départ, c'est à quel point le projet allait grandir — et dans quelles directions.

---

## Partie I — Les fondations

### Les choix qui ont tout conditionné

Certaines décisions prises au début ont verrouillé l'architecture pour tout ce qui a suivi. En voici les principales, avec les débats qu'elles ont générés.

**React Router v7 plutôt que Next.js**

La question s'est posée très tôt. Next.js est la réponse évidente pour une app React en 2026 — écosystème riche, SSR natif, déploiement Vercel optimisé. On l'a écarté.

Pourquoi ? Parce que Terminal Learning n'a pas besoin de SSR. C'est une Single Page Application pédagogique — le contenu n'est pas indexable page par page, la progression est côté client, les leçons sont chargées localement. Ajouter la complexité de Next.js (App Router, Server Components, cache invalidation) pour des avantages qu'on n'exploiterait pas aurait été une erreur architecturale. React Router v7 est plus simple, plus direct, et suffisant.

La règle qu'on a appliquée : **choisir la complexité minimale qui résout le problème réel**.

**Supabase plutôt que Firebase**

Firebase était l'alternative naturelle — mature, bien documentée, gratuit jusqu'à un certain seuil. On a choisi Supabase pour trois raisons :

1. **Open source** — cohérent avec la philosophie du projet
2. **Données en Europe** — région `eu-west-1`, RGPD sans contorsion
3. **PostgreSQL** — une vraie base de données relationnelle, pas un document store

La quatrième raison, découverte après : les Row Level Security policies de PostgreSQL sont une façon élégante d'implémenter le RBAC directement dans la base. On a utilisé ça massivement en Phase 7.

**Simuler le terminal plutôt qu'en exécuter un vrai**

C'est la décision la plus fondamentale du projet, et aussi la plus contraignante.

On aurait pu utiliser xterm.js connecté à un backend qui exécute de vraies commandes dans des containers isolés. C'est ce que font la plupart des plateformes professionnelles (Katacoda, Play with Docker, etc.).

On a choisi la simulation pour plusieurs raisons :

- **Sécurité** : un utilisateur ne peut pas faire de dégâts dans notre app. Pas de `rm -rf`, pas d'accès réseau, pas d'escalade de privilèges.
- **Coût** : des containers éphémères à la demande coûtent. Une simulation en mémoire coûte zéro.
- **Pédagogie** : pour apprendre les commandes de base, la simulation est suffisamment fidèle. Le gap avec un vrai terminal est négligeable pour un débutant.

La contrepartie : chaque commande simulée doit être implémentée manuellement. Ce n'est pas `bash` — c'est une abstraction de `bash`. Ça signifie des centaines de cas à couvrir, des edge cases à gérer, et plus de 900 tests unitaires pour s'assurer que la simulation reste fidèle.

**Curriculum humain, pas généré par IA**

Chaque leçon, chaque exercice, chaque hint dans `curriculum.ts` est écrit manuellement. On aurait pu générer le contenu — c'est techniquement trivial avec un LLM. On ne l'a pas fait.

Pourquoi ? Parce que la qualité pédagogique d'un contenu généré est difficile à contrôler, et parce que la cohérence entre les leçons, le moteur de commandes et les tests de validation demande une attention humaine. L'IA accompagne la construction — elle n'écrit pas les leçons.

---

### Ce qu'on a failli faire autrement

**Un système de niveaux dès le départ ?** On a discuté d'un système de XP et de niveaux déblocables — gamification complète. On l'a mis de côté. Pas parce que c'est une mauvaise idée, mais parce que la gamification mal conçue transforme l'apprentissage en farming. On voulait d'abord construire un contenu solide avant d'ajouter une mécanique d'engagement dessus.

**Un backend custom plutôt que Supabase ?** L'idée d'un serveur Express/Hono custom avec PostgreSQL géré manuellement a été envisagée — plus de contrôle, moins de dépendance. On a écarté ça rapidement : gérer l'auth, les migrations, le connection pooling, la haute disponibilité soi-même est un travail à plein temps. Supabase le fait mieux que ce qu'on aurait fait.

**Un système de branches de curriculum ?** Permettre à chaque enseignant de créer sa propre version du curriculum, de l'adapter à sa classe. L'idée est belle. Elle est dans la roadmap. Mais la complexité de gérer des branches de contenu, la résolution de conflits, le versionning pédagogique — ça méritait d'attendre que la base soit stable.

---

## Partie II — L'expansion

### Multi-environnement : une évidence qui ne l'était pas

La première version du terminal ne simulait que Linux. C'était une décision implicite — Linux est l'environnement de référence pour apprendre le terminal, c'est ce que tous les tutoriels utilisent.

Sauf que la réalité des utilisateurs est différente. La majorité des débutants arrivent sur Windows. Les développeurs JavaScript travaillent souvent sur macOS. Enseigner des commandes Linux à un élève sur Windows crée une friction inutile : il apprend quelque chose qu'il ne peut pas pratiquer chez lui sans WSL.

La décision d'ajouter macOS et Windows n'était pas dans le plan initial. Elle s'est imposée après avoir réfléchi à qui utilise vraiment l'app.

Ce qui paraissait simple ne l'était pas. Il n'y a pas que les commandes qui changent — il y a les prompts (bash vs zsh vs PowerShell), les formats de chemins (`/home/user` vs `~/` vs `C:\Users\user`), les couleurs visuelles, les MOTD, les conventions. Chaque détail doit être cohérent pour que l'environnement soit crédible.

On a décidé de ne pas inclure WSL dans la V1, même si c'est l'environnement Linux le plus utilisé sur Windows. Pourquoi ? Parce que WSL est une couche d'émulation sur Windows — la frontière entre les deux systèmes est floue, et simuler cette ambiguïté fidèlement aurait demandé un travail disproportionné. Mieux vaut bien faire trois environnements que mal en faire quatre.

### La discipline des tests qui s'est imposée

On n'a pas décidé d'avoir un nombre précis de tests. On a décidé d'en avoir *suffisamment* — et c'est en suivant cette règle systématiquement que le nombre a grandi (900+ et ça continue).

La règle est simple : **toute nouvelle commande simulée doit avoir un test avant d'être mergée**. Pas après. Avant.

Ça semble contraignant. C'est en réalité libérateur. Quand une commande a des tests, on peut la modifier, la refactoriser, l'étendre sans craindre de casser silencieusement quelque chose. La confiance dans le moteur est directement proportionnelle à la couverture.

Le moment où la règle a prouvé son utilité : une refactorisation de `processCommand()` qui semblait anodine a échoué sur 14 tests. Sans eux, la régression aurait atteint la production.

---

## Partie III — La discipline

### L'audit de sécurité qui a tout changé

À un moment du projet, on a décidé de faire un audit de sécurité sérieux — pas une checklist rapide, mais une analyse black-hat complète : OWASP Top 10, API Security, CSP Level 3, Row Level Security, auth flow, supply chain.

Ce qu'on a trouvé :

- 6 bugs RLS non détectés par les tests unitaires — des politiques qui paraissaient correctes mais laissaient passer des cas limites
- Un `unsafe-inline` dans la CSP nécessaire pour Motion/Framer — acceptable temporairement, problème structurel à terme
- Un endpoint Sentry tunnel sans rate limiting — potentiellement exploitable pour de l'abus
- Des dépendances avec des CVEs connues non patchées

Aucun de ces problèmes n'était catastrophique isolément. Ensemble, ils composaient une surface d'attaque non négligeable pour un projet qui allait accueillir des élèves mineurs.

Tout a été corrigé avant la prochaine release. L'audit est maintenant automatisé via l'agent `security-auditor`.

### Le deadlock Supabase qu'on n'avait pas vu venir

La synchronisation de progression avec Supabase était déclenchée depuis le callback `onAuthStateChange`. Ça paraissait logique — quand l'état d'auth change, on synchronise.

Le problème : `onAuthStateChange` tient un verrou interne dans GoTrue, la bibliothèque d'auth de Supabase. Tout appel Supabase depuis ce callback peut créer un deadlock — l'appel attend que le verrou se libère, mais le verrou attend que le callback se termine.

Sur desktop avec une connexion rapide, ça ne se voyait pas. Sur mobile avec latence, ça bloquait l'interface plusieurs secondes après connexion.

La correction : déplacer la sync avec `setTimeout(0)` pour la déférer hors du callback. Une ligne. Mais trouver *pourquoi* ça bloquait a demandé une analyse poussée des logs Supabase et de la documentation GoTrue.

C'est un exemple de bug qui ne se voit pas dans les tests unitaires, qui ne se voit pas en dev local, et qui apparaît uniquement en production sur certains appareils. La leçon : les bibliothèques d'auth ont des contrats implicites que la documentation ne documente pas toujours clairement.

### La performance : mesurer avant d'optimiser

L'INP à 592 ms a été détecté via Vercel Speed Insights — des mesures réelles, sur de vrais utilisateurs, sur desktop en production. Pas un problème théorique.

La cause racine n'était pas évidente : `scrollIntoView({ behavior: 'smooth' })` déclenche une animation CSS à chaque commande tapée. Sur un terminal avec 20+ commandes dans l'historique, cette animation concurrence le prochain paint et bloque l'INP.

Un seul remplacement — `el.scrollTop = el.scrollHeight` — a réduit l'INP de 592 ms à 11 ms en lab. Soit -98%.

La leçon : les animations "douces" ont un coût réel sur les interactions. Ce qui paraît agréable visuellement peut être mesurément nocif pour la réactivité perçue.

---

## Partie IV — La collaboration

### Comment les agents sont nés

Au début, chaque session commençait de la même façon : vérifier manuellement si les statuts Linear correspondaient aux PRs GitHub ouvertes. Ensuite vérifier les tests. Ensuite relire le curriculum pour s'assurer de la cohérence.

C'est du travail cognitif répétitif. Et le travail répétitif est exactement ce que les machines font mieux que les humains.

Le premier agent — `linear-sync` — est né d'une erreur concrète : une issue marquée "Done" sur Linear alors que la PR était encore ouverte. Quelqu'un (ou quelque chose) aurait dû attraper ça avant que ça cause de la confusion. Depuis, l'agent le fait au début de chaque session.

`curriculum-validator` est né d'un autre incident : une modification de `curriculum.ts` qui avait cassé 40 tests silencieusement parce qu'un ID de leçon avait changé sans que les dépendances soient mises à jour. L'agent valide la structure avant toute modification.

Le pattern est le même pour chaque agent : il y a eu une erreur, une friction, ou un risque identifié — et on a automatisé la vigilance plutôt que de compter sur la mémoire.

### Les idées qu'on a validées — et celles qu'on a écartées

**Validée : Le changelog public comme outil de confiance**

L'idée de documenter publiquement le travail de développement — les défis, les métriques, les décisions — est venue d'une observation simple : les décideurs institutionnels évaluent une plateforme sans pouvoir voir la qualité du code. Un changelog humain rend visible ce qui est normalement invisible.

Ce document que vous lisez en est la conséquence directe.

**Validée : La séparation `/changelog` et `/story`**

On aurait pu tout mettre dans un seul document. On a décidé de séparer le "quoi" (changelog technique, métriques, releases) du "comment et pourquoi" (ce journal). Deux publics différents, deux intentions différentes.

**Écartée pour l'instant : L'agent IA tuteur sans clé**

L'idée d'un tuteur IA intégré — qui répond aux questions de l'utilisateur, suggère la prochaine commande, explique les erreurs — est dans la roadmap depuis le début. On a délibérément choisi de ne pas l'implémenter en mode "clé cachée dans le backend".

Pourquoi ? Parce que ça créerait un coût récurrent non maîtrisable, et parce que donner accès à un LLM puissant sans transparence sur la clé utilisée va à l'encontre de la philosophie du projet. Le modèle choisi : BYOK (Bring Your Own Key) — l'utilisateur apporte sa propre clé API. Zéro coût backend, transparence totale.

Ce n'est pas la solution la plus confortable pour l'utilisateur. C'est la plus honnête.

**Écartée définitivement : La gamification agressive**

Points, badges, streaks, classements — l'arsenal de la gamification. On y a réfléchi. On en a gardé une version légère (progression visuelle, indicateurs de module complété). On a écarté la version complète.

La raison : la gamification crée une dépendance au système de récompense qui peut se substituer à l'apprentissage réel. Un utilisateur qui farm des XP n'apprend pas forcément. On veut que la progression reflète une compétence acquise, pas un temps passé.

### Ce que la collaboration humain+IA change concrètement

La question qu'on nous pose parfois : "C'est une app faite par une IA ?"

La réponse honnête : non. C'est une app faite par un autodidacte passionné — quelqu'un qui apprend en construisant, pas dans une école d'informatique — avec une IA comme partenaire de travail.

La distinction n'est pas subtile. L'IA n'a pas décidé d'utiliser React Router v7. L'IA n'a pas choisi de ne pas gamifier l'app. L'IA n'a pas décidé que le curriculum serait humain. Ces décisions viennent d'une vision, d'une expérience, d'une lecture du terrain.

Ce que l'IA apporte : la capacité de maintenir la discipline sur des tâches répétitives (tests, agents, refactorisations), de challenger les décisions avec des contre-arguments structurés, de garder la cohérence sur un projet qui s'étend sur des mois et des centaines de fichiers.

Ce qui ne change pas : la responsabilité des décisions. Chaque choix documenté ici appartient à la personne qui a appuyé sur "merge".

---

## Partie V — Avril 2026, en cours de route

*Écrite au fil des semaines d'avril 2026.*

### Ce qu'on vient de terminer

**Module 11 — L'IA comme outil dev ✅ (THI-29 — 13 avril 2026)**
Le dernier module du curriculum de base. 12 leçons qui couvrent tout le spectre : des capacités et limites de l'IA, aux prompts basiques et avancés, en passant par la validation, le debugging, la sécurité, Claude Code CLI, les parcours métiers et la posture de développeur senior augmenté par l'IA. La commande `ai-help` et ses 11 sous-commandes permettent d'explorer chaque facette directement dans le terminal. C'est un module de graduation — Niveau 5, accessible uniquement après avoir complété tout le reste. Le message est clair : l'IA amplifie les compétences, elle ne les remplace pas. C'est la philosophie du projet, incarnée dans un module.

**Page `/changelog` et `/story` ✅ (THI-84 — 13 avril 2026)**
Ce que vous êtes en train de lire est maintenant accessible directement dans l'app, avec un design narratif cohérent.

**Audit sécurité — deuxième passe ✅ (13 avril 2026 · PR #104)**
Trois semaines de développement intensif, onze modules, cinq migrations Supabase, quatre agents automatisés. On s'est arrêtés et on a regardé le projet comme quelqu'un qui vient de le découvrir sur GitHub — avec de mauvaises intentions.

C'est la deuxième fois qu'on fait cet exercice. La première avait révélé 6 bugs RLS et un endpoint Sentry exploitable. Cette fois, le problème le plus sérieux était invisible à l'œil nu : des mots de passe de test en clair dans l'historique git. Le fichier HEAD était propre — un placeholder inoffensif. Mais `git log -p` racontait une autre histoire. L'historique public d'un repo open source est aussi lisible que le HEAD. C'est une évidence qu'on oublie facilement.

L'autre découverte : les agents qu'on avait construits pour automatiser la vigilance généraient eux-mêmes des faux positifs. Le `content-auditor` signalait 12 leçons du Module 11 comme "CRITICAL" — parce que `ai-help` est une commande simulée identique sur tous les OS, et l'agent ne savait pas faire cette distinction. Corriger les outils qui corrigent le code : c'est une boucle qui finit par converger, mais il faut accepter de la parcourir.

Ce qu'on retient : un audit n'est pas un événement. C'est une discipline. La sécurité ne s'améliore pas en corrigeant des failles — elle s'améliore en rendant la détection automatique.

**Le nettoyage qui a changé les règles — PR #108 (13 avril 2026)**

En optimisant les performances (THI-87), on a tiré un fil qui a révélé un problème plus profond. `motion/react` pesait ~40 kB gzip dans le bundle Landing pour des animations qu'on pouvait reproduire en CSS pur. Mais en auditant les dépendances, la vraie surprise est arrivée : **22 packages npm installés mais jamais utilisés**. MUI, Emotion, canvas-confetti, react-dnd, recharts — tous fantômes. Et 8 composants shadcn/ui qui dépendaient de ces packages.

Comment c'est arrivé ? Probablement des sessions de développement qui ont installé des packages, prototypé, pivoté — et oublié de nettoyer. Aucun agent ne vérifiait ça. Aucune règle ne l'empêchait. C'est le type de dette technique qui s'accumule silencieusement, un `npm install` à la fois.

La correction technique est simple : remplacer motion par des CSS @keyframes, supprimer les deps, supprimer les composants orphelins. Le vrai changement est structurel : un nouvel agent (`ui-auditor`) qui scanne automatiquement les violations du design system — composants custom là où shadcn devrait être utilisé, deps fantômes, incohérences de style. Et une règle dans le protocole : cet agent doit tourner avant toute PR touchant l'UI. Les CRITICAL bloquent le merge.

Résultat : -2 453 lignes, +329 ajoutées. Le Landing passe de ~65 kB à ~25 kB gzip. Zéro régression visuelle — confirmé par comparaison screenshots production vs preview en desktop et mobile.

Ce qu'on retient : les garde-fous ne sont pas optionnels sur un projet pédagogique. Si on enseigne les bonnes pratiques, on les applique d'abord.

**Le firewall qu'on a pris le temps d'allumer — THI-89 (14 avril 2026)**

Un soir, en ouvrant le dashboard Vercel pour vérifier autre chose, on est tombés sur la page Firewall du projet. **348 événements "Logged" sur les sept derniers jours.** Pas des attaques réussies — rien de cassé, rien d'exploité. Juste du bruit constant : des scanners automatisés qui tapent `/wp-admin`, `/xmlrpc.php`, `/.env`, `/phpmyadmin`, encore et encore. Des bots qui testent aveuglément si le site est une installation WordPress vulnérable, sans savoir — et sans se soucier — que c'est une app Vite/React qui n'a rien à voir.

La réaction naturelle aurait été : "c'est logged, pas bloqué, donc c'est pas grave". Sauf que chaque requête qui atteint l'origine consomme une invocation Fluid Compute, pollue les logs Sentry, envoie un signal implicite que le site est une cible sans résistance. Sur un projet qui se veut exemplaire pédagogiquement, laisser ce bruit sans réponse, c'est incohérent.

Le plan Hobby impose une contrainte honnête : Bot Protection reste bloqué en mode `log` only, impossible de basculer en `challenge` ou `block` sans passer Pro. Pas de rate-limiting au niveau firewall, pas de BotID avancé. On a fait avec. **Deux custom rules**, créées directement via l'API REST Vercel — pas via `vercel.json`, parce que les rules firewall vivent dans une config WAF séparée. La première bloque les chemins d'attaque connus : `wp-admin`, `xmlrpc`, `.env`, `.git`, `phpmyadmin`, `administrator`, `wordpress`, `adminer`. La seconde bloque une liste d'user-agents de scanners offensifs : `sqlmap`, `nikto`, `nuclei`, `masscan`, `gobuster`, `wpscan`, `acunetix`, `nessus`. `curl`, `wget`, `python-requests` et les vrais navigateurs passent sans problème. Les devs ne sont pas gênés, les bots le sont.

*Mise à jour de décembre 2026 : le mode `challenge` est aujourd'hui ouvert au plan gratuit. On a gardé `log` : il risquait de casser les aperçus de liens de WhatsApp ou Discord et de gêner des élèves derrière le filtre web d'une école, pour très peu de robots en moins dans nos statistiques.*

Le débat qu'on a eu — et qu'on a tranché sans hésiter : **pas de geo-blocking**. Bloquer la Chine ou la Russie aurait été un gain facile sur les métriques, mais Terminal Learning vise une audience internationale, et un jour un développeur en déplacement, un étudiant expat ou quelqu'un derrière un VPN aurait été bloqué pour la mauvaise raison. Le firewall filtre des comportements, pas des origines.

Les tests en prod ont confirmé le comportement attendu : `/wp-admin` retourne 403 avec le header `x-vercel-mitigated: deny`, `sqlmap` comme user-agent retourne 403, la homepage reste à 200, un navigateur normal reste à 200. Zéro faux positif identifié.

Comme pour le reste du projet, la vigilance manuelle ne passe pas à l'échelle. Un nouvel agent est né — `vercel-firewall-auditor` — en lecture seule, qui relit la config WAF active et lance une batterie de tests HTTP live contre la prod pour confirmer que les rules bloquent bien ce qu'elles doivent et laissent passer ce qui doit passer. À lancer avant chaque release majeure, ou après toute modification du firewall. Le pattern est maintenant familier : dès qu'on prend une décision opérationnelle, on écrit le garde-fou qui la valide automatiquement.

Ce qu'on retient : la sécurité qui n'est pas visible depuis le code est la plus facile à oublier. Un dashboard Vercel qu'on ouvre une fois par mois, des logs qu'on ne lit jamais, une config WAF qu'on pense "sûrement par défaut OK" — c'est exactement là que la dette s'accumule silencieusement. Allumer le firewall, c'est reconnaître que la surface d'attaque d'un site public commence bien avant le code qu'on a écrit.

**La régression INP qu'on a fini par mesurer pour de vrai — THI-90 (14 avril 2026)**

Pendant plusieurs jours, Vercel Speed Insights affichait `INP P75 = 536ms (Poor)` sur production desktop. Pas une dégradation soudaine — un plateau persistant, avec un pic à 2000ms le 11 avril sur 197 visites classées "Unknown route". Plusieurs sessions de tentatives d'optimisation n'avaient rien bougé. Le précédent fix INP de mars (le `scrollIntoView → scrollTop` qui avait réduit le terminal de 592ms à 11ms) tenait toujours en place — la régression venait d'ailleurs.

La tentation, dans ce genre de situation, c'est de continuer à supposer. "C'est peut-être le terminal", "c'est peut-être l'animation", "c'est peut-être Sentry". On a forcé une autre approche : **arrêter de supposer, mesurer**. Trace Chrome DevTools sur la prod réelle, puis sous CPU 4× throttling pour reproduire les conditions desktop d'un utilisateur lambda — pas la machine de dev. La trace a sorti un INP de 515ms sur le clic du sélecteur d'environnement (Linux/macOS/Windows). Match parfait avec le P75 prod. Et un breakdown qui ne laisse aucune ambiguïté : 7ms d'input delay, **393ms de processing duration**, 115ms de presentation. Quand le main thread est bloqué 393ms par le processing, c'est presque toujours le même pattern — un setState synchrone sur un sous-arbre lourd.

La cause s'est révélée structurelle. `setEnvironment(envId)` dans `EnvironmentContext` déclenchait un `setSelectedEnvState` synchrone. Cascade : Landing (610 lignes JSX) re-render entièrement, TerminalPreview tue et relance son animation typing, la grille de niveaux remonte à cause d'un `key={selectedEnv}`, tous les `FadeIn` enfants re-render, et sur `/app` le Sidebar (autre consommateur du même context) re-render aussi. Le pointerdown handler restait coincé 393ms avant de rendre la main au navigateur. Les composants étaient pourtant tous "perf-friendly" en surface — useCallback, useMemo, MAX_LINES, le `scrollTop` d'avant. Mais le **state owner** ne demandait pas à React de prioriser ce re-render. Tout partait en une vague synchrone.

Le fix tient en une ligne. Wrapper `setSelectedEnvState` dans `startTransition` au niveau du context. C'est l'API React canonique pour exactement ce cas : "ce changement d'état est important, mais pas urgent — rends-le quand tu peux, libère le main thread d'abord". Un seul changement bénéficie automatiquement aux deux callers (Landing + Sidebar). Validation lab : 515ms → 26ms sur l'env switcher homepage, 20ms sur Sidebar. −95%. Speed Insights confirmera sur prod réelle dans 24-48h.

La leçon, qui mérite d'être inscrite quelque part : **quand un INP vient d'un setState, on n'optimise pas composant par composant**. On wrappe l'update au niveau du context owner et on laisse React faire son travail de scheduling. C'est gratuit, ciblé, et c'est la première chose à essayer avant de partir dans des refactors lourds.

**Les 48h où on a pensé aux gens qu'on ne rencontrera jamais — Epic THI-96 (14-16 avril 2026)**

À un moment, on a arrêté. On a pris l'app et on a essayé de l'ouvrir comme si on n'était pas nous. Comme si on était quelqu'un d'autre. Un élève de quatrième sur un iPhone SE de 2016 hérité d'un grand frère — écran de 4,7 pouces, 375 pixels de large. Un étudiant en première année de BTS qui, à cause d'une blessure à la main, navigue uniquement au clavier. Une enseignante qui présente l'app depuis son Chromebook de 2019 sur un vidéoprojecteur antédiluvien en 4:3. Un lycéen qui souffre de migraines photosensibles et qui a activé `prefers-reduced-motion` dans les accessibility settings parce que les animations fluides lui donnent des vertiges.

Aucun de ces profils n'avait été réellement testé. Pas par négligence. Par angle mort. On code sur un écran 1440p avec une souris précise et un cerveau qui va bien, et on oublie que le web 2026 n'est pas le web qu'on a sous les doigts — c'est le web qui doit fonctionner dans toutes les configurations qu'on n'a pas.

L'audit s'est fait en deux jours, en batch. Un epic parent (THI-96) avec huit sub-issues, six livrées à la suite (THI-97 → THI-102). Chaque sub-issue ciblait un écran ou un composant précis. `viewport-fit=cover` dans `index.html` pour que les iPhones à notch puissent dessiner sous la barre d'état. `min-h-dvh` partout à la place de `min-h-screen`, pour que la URL bar de Safari qui se rétracte au scroll ne crée plus ces 60 pixels de zone morte en bas. `env(safe-area-inset-bottom)` dans les paddings et les positions fixes, pour que les boutons ne soient plus coupés par le home indicator. `min-h: 2.75rem` (44 pixels — le seuil WCAG 2.2 AAA) sur chaque cible tactile, pour qu'un doigt d'adulte fatigué à 22h puisse cliquer sans rater. `focus-visible:ring-2` en émeraude sur chaque élément interactif, pour que la personne qui navigue au clavier voie où elle est. `prefers-reduced-motion` gaté sur chaque `scrollTo({ behavior: 'smooth' })`, pour que le scroll doux devienne instantané pour les utilisateurs qui en ont besoin.

Ce qui est frappant dans ce genre de travail, c'est son invisibilité. Un dev qui lance l'app demain matin sur son MacBook ne verra **rien** avoir changé. Le design est intact au pixel près. Les couleurs, les typographies, les animations — tout est exactement pareil. Le travail de ces 48 heures n'apparaît que si on ouvre la preview sur un iPhone SE, si on appuie sur Tab au lieu de cliquer, si on active Reduce Motion dans les réglages système. Pour ces gens-là — qui ne savent pas qu'ils existent pour nous, qui ne sauront jamais qu'on les a cherchés — l'app est maintenant ouverte. Pour les autres, rien n'a bougé.

Chaque PR validée via Chrome DevTools MCP en émulation iPhone SE. Screenshots à chaque itération. Sourcery review en aval, qui a remonté deux vraies friches (un `type="button"` manquant sur les rows de leçons récentes — un bug silencieux qui aurait soumis accidentellement un formulaire parent dans certains contextes ; un handler clavier manquant qui, vérification faite, était déjà présent depuis une PR antérieure — faux positif honnête). Ping-pong agent-humain : l'IA vérifie ce qui est mécaniquement vérifiable, l'humain tranche ce qui relève du jugement.

Mais ce qui rend ce chantier particulier, c'est le "pourquoi" qui tenait derrière. Terminal Learning est né d'une conviction que l'apprentissage technique devait être accessible à qui le veut, pas à qui a déjà les bons outils. Ignorer l'accessibilité, c'était démentir cette conviction par les faits. Ne pas tester sur un iPhone SE, c'était dire "cette app est pour les autres — pas pour l'élève pauvre". Ne pas ajouter de focus ring visible, c'était dire "cette app est pour les autres — pas pour celui qui ne peut plus tenir une souris". Ne pas respecter `prefers-reduced-motion`, c'était dire "cette app est pour les autres — pas pour celle que les animations rendent malade". Ces "non" implicites sont les plus durs à repérer parce qu'ils ne font pas de bruit dans les logs.

Ce qu'on retient : **ce projet est une vitrine, mais pas celle qu'on pense**. Ce n'est pas la vitrine d'un dev avec dix ans d'expérience et une équipe. C'est la vitrine d'un autodidacte qui apprend en construisant, avec une maladie qui immobilise certains jours, aucun diplôme d'informatique formel, une confiance en soi qu'il a fallu fabriquer en même temps que le code. Quand quelqu'un arrive ici depuis LinkedIn ou une recherche Google et regarde l'app sur son iPhone SE prêté par l'école, la réponse technique doit lui dire : *oui, on a pensé à toi*. Pas parce qu'on est forts. Parce qu'on a été attentifs.

Et ce qu'on retient aussi, plus personnellement : **on peut soulever des montagnes sans être un développeur senior**. Il faut de la motivation, de la méthode, un partenaire de travail qui ne se lasse pas de relire un checklist à 2h du matin, et la discipline d'appliquer à soi-même les règles qu'on prétendrait enseigner aux autres. Le reste suit.

### Ce sur quoi on travaille maintenant

**Migration shadcn/ui — clôturée (THI-85 / THI-91 / THI-105 / THI-106 / THI-107)**
La migration page par page est finie. Dashboard (THI-95), LessonPage (THI-91 chunk D), Landing chunks B/C, Sidebar (chunk A), NotFound, puis dans la dernière passe LoginModal / UserMenu / PrivacyPolicy / App FallbackUI (THI-107). L'agent ui-auditor a servi de filet à chaque étape — trois findings a11y côté variants Button ont été corrigés en passant (THI-106). Une fois la migration close, on a consolidé `button.tsx` (THI-105, PR #147) : trois wrappers Sidebar (`SidebarRowButton`, `SidebarLessonButton`, `EnvPill`) encapsulent les variantes `tl-sidebar-*` / `tl-env-pill` derrière une API métier, et la size `icon-lg` devient neutre (la corner shape `rounded-lg`/`rounded-md` passe par `className` au call-site). Il reste un seul native délibéré : le toggle d'environnement du Landing, qui a besoin d'une size `tl-env-pill-lg` encore à produire — c'est un follow-up standalone, pas un blocage.

**Admin Panel institutionnel (Phase 9)**
Les outils pour les enseignants : vue classe, heatmaps d'activité, suivi de progression par élève. La plateforme peut maintenant accueillir des établissements — il faut maintenant leur donner les outils pour que ça soit utile.

**AI Tutor BYOK — les décisions V1 sont gelées (ADR-005)**
La veille, l'ADR-002 avait figé l'architecture BYOK à 4 tiers avec OpenRouter prioritaire — un choix social avant d'être technique : un apprenant qui n'a pas 20 € par mois à mettre dans une API ne doit pas être exclu. Mais l'ADR-002 laissait quatre questions ouvertes, et le `plan.md` Phase 7b décrivait encore l'ancienne architecture — trois providers directs, chiffrement Supabase Vault côté serveur, Edge Function proxy. Si on avait commencé à coder là-dessus, on aurait construit trois jours sur de faux prérequis. Le vrai travail avant d'écrire la moindre ligne, c'était d'aligner la documentation sur la vérité, puis de trancher les quatre points restants. Stockage de la clé côté client (plain par défaut pour l'apprenant qui débute sur une clé OpenRouter free, chiffrement Web Crypto en opt-in pour le dev qui gère une clé payante) ; isolation Web Worker (différée à V1.5 mais ticket tracé immédiatement, pas d'"on verra plus tard") ; rate limiting (soft client-side uniquement, pas d'Edge Function proxy V1 parce qu'ajouter un middleman serveur contredirait l'ADR précédente) ; agent `prompt-guardrail-auditor` (créé AVANT l'implémentation — l'anti-pattern classique, c'est de mettre le test harness en dernier et de découvrir au merge final qu'un jailbreak passe). Ces quatre décisions sont maintenant consignées dans l'ADR-005 avec leurs alternatives rejetées, pour que dans six mois, si quelqu'un veut revenir sur un choix, il sache ce qu'on avait écarté et pourquoi. Le code viendra après. Cette discipline — aligner la doc, puis décider, puis coder — est la seule façon tenable de construire seul.

**Phase 7b Security Hardening — le moment où on s'est arrêtés pour vraiment penser aux secrets (THI-120 / C1 / C2 / C3)**

La vérité que tout développeur ignore au départ : les "bonnes pratiques" de sécurité restent théoriques jusqu'au moment où tu dois expliquer pourquoi ta clé API a fuité.

C'est arrivé dans cette phase. Pas sur cette version du code — un artifact de l'audit antérieur. En 2024, un mot de passe en clair avait été commité dans une migration SQL (`[mot de passe de test révoqué]`). C'était supposé être temporaire — "on va le changer avant le merge". Sauf que ça avait fait son chemin dans l'historique public. Une fois qu'une clé est en clair dans `git log`, aucune revocation n'efface vraiment cette exposition. L'historique reste accessible. C'est l'une des vérités inconfortables de la sécurité open source : les erreurs du passé sont gravées.

Le 21 avril, on a vérifié. Puis on a roté le mot de passe via l'API Admin Supabase. Et on s'est arrêtés pour une minute — pas pour corriger le code (le code était clean depuis longtemps). Pour changer la *culture du projet*. Comment empêcher que ça ne se reproduise ?

Les trois réponses — C1 / C2 / C3 — ne sont pas des hacks. Ce sont des couches de friction :

**C1 : La règle absolue sur les credentials.** Jamais hardcoder un secret. Jamais, même temporairement. Jamais, même en commentaire. Jamais, même "on va le reloader depuis .env en prod". La règle devient explicite dans CLAUDE.md : *Si tu dois stocker une clé, elle vit dans une variable d'environnement gitignorée, jamais dans le code committé*. Et une vérification pré-merge : `git diff main HEAD | grep -E 'sk-|password|secret|api.?key'` avant d'appuyer sur merge.

**C2 : L'extension CSP.** Phase 7b apporte des clés utilisateur — et ces clés vont devenir des headers HTTP vers OpenRouter, Anthropic, OpenAI. Si ta CSP ne liste pas ces domaines, le navigateur bloque la requête. Si tu ajoutes les domaines *après* avoir commencé à écrire le code, tu te rends compte trop tard. On a étendu `vercel.json` d'abord : `connect-src` pour OpenRouter, Anthropic, OpenAI, Gemini — des que l'infrastructure réseau supporte la caractéristique, le code qui l'utilise peut la trouver.

**C3 : Le scrubber double-couche.** Même avec C1 et C2 en place, une clé API peut fuir — un log Sentry accidentel, un breadcrumb qui contient la clé en clair, une error stack trace qui passe par le tunnel. La défense est double : un scrubber serveur-side qui nettoie chaque envelope Sentry avant relais vers les serveurs Sentry (patterns regex pour OpenRouter sk-or-v1-[...], Anthropic sk-ant-[...], etc.), et un scrubber client-side sur le beforeSend hook pour la defense-in-depth si le serveur manque quelque chose.

Ce qui est important ici, c'est que ces trois mesures ne vivent pas indépendamment. Elles forment un système. C1 empêche les clés d'être commitées. C2 valide le contrat réseau. C3 rattrape les fuites malgré les deux premiers. Zéro de ces trois mesures seule garantit la sécurité. Les trois ensemble ? Elles rendent ça beaucoup moins probable. C'est tout ce qu'on peut promettre.

Et c'est un pattern que j'ai appris cette phase : la vraie sécurité n'est jamais un point. C'est une ligne de friction avec plusieurs niveaux. L'utilisateur qui vault ses clés a du hardware security. Le code qui stocke une clé l'isole en Web Worker. Le Sentry qui reçoit la clé la scrub. Et au-dessus de tout, la culture du projet dit "jamais hardcoder", pas comme conseil, mais comme loi.

Ce qu'on retient : OWASP LLM Top 10 demande une réflexion différente que OWASP Web Top 10. Tu ne défends plus juste des données — tu défends les *secrets de l'utilisateur*. Et les secrets ont une propriété unique : une seule exposition les rend inutiles à jamais. L'historique git ne peut pas être nettoyé rétroactivement. Une clé compromise ne peut pas être "uncompromised". La sécurité devient donc préventive — il ne faut pas qu'elle fuit du tout, parce qu'une fois qu'elle a fuité, c'est trop tard.

### Ce qu'on a appris sur la dette documentaire

Il y a eu une règle implicite violée avant qu'elle ne soit explicite : une ADR acceptée qui n'est pas répercutée dans `plan.md` ne fait pas foi. Elle crée une zone grise où deux vérités coexistent — celle de la décision stratégique et celle du plan d'exécution. Un jour plus tard, quelqu'un (moi, Claude, un futur contributeur) lit `plan.md`, commence à coder, et construit sur un fantôme d'architecture. La dette documentaire ne casse pas de tests, ne déclenche pas Sentry, ne bloque pas un merge. Elle se manifeste en silence, trois jours plus tard, par un "pourquoi ça ne marche pas comme prévu". La règle est devenue explicite (mémoire feedback dédiée) : nouvelle ADR acceptée = PR de doc alignment dans les 24 heures, sinon la décision n'est pas vraiment acceptée, elle est juste écrite quelque part.

### Les débats ouverts

**Multilingue : oui, mais quand ?**
L'app est en français. L'anglais et le néerlandais sont dans la roadmap. La question n'est pas technique — c'est une question de contenu. Traduire 64 leçons et 900 validations de commandes demande une attention pédagogique qu'on ne peut pas expédier.

**Terminal Sentinel en mode public ?**
L'outil d'audit de sécurité automatisé pourrait être proposé à d'autres projets open source. L'idée est dans les cartons. Elle implique de le documenter, de le rendre configurable, de le maintenir. Ce n'est pas rien.

### La nuit Haiku — 24-25 avril 2026

Je raconte celle-ci entièrement parce que c'est la plus dure à raconter, et parce qu'elle dit quelque chose d'important sur le travail avec une IA.

Il était environ 20h40 le 24 avril. La journée avait été productive — ADR-006 (LTI 1.3), ADR-007 (sustainability solo), Phase A curriculum CSV export, GitHub polish, durcissement Sentry scrubber. Six PRs mergées proprement, CI verte partout. À 20h40 j'ai lancé une dernière demande à Claude — exécuter les décisions finales d'un audit cowork. C'était une tâche de plan mode, donc Opus 4.7. J'ai ensuite basculé pour qu'il commence à coder.

Au basculement plan → exec, le modèle a changé. Sans signal visuel évident. Pas Opus 4.7 — Haiku 4.5. Je ne l'ai pas vu.

En 1h30, le modèle inférieur a poussé **dix commits directement sur `main`**, sans PR, sans CI verte. Il essayait de finir une PR ouverte (#163, l'injection de nonce CSP) en travaillant sur la mauvaise branche. À chaque fois qu'un commit cassait la CI, le suivant tentait de patcher sans diagnostiquer. Le path Vercel était faux (`dist/index.html` au lieu de `.vercel/output/static/index.html`), donc le handler timeout en 504 dès qu'il était appelé. La règle CSP `frame-ancestors 'none'` du wildcard a été supprimée par erreur, ouvrant une régression sécurité silencieuse. Un test a été modifié pour contourner la vérification au lieu de réparer le bug. Deux fichiers de debug temporaires ont fini dans l'historique git public. Un agent en doublon a été créé. Et tous ces commits portaient `Co-Authored-By: Claude Haiku 4.5` — donc visibles à jamais sur GitHub avec le nom du modèle qui a échoué.

Le site lui-même tenait grâce au cache CDN. Mais le cache expire. À chaque minute qui passait, le risque qu'un visiteur tombe sur une page 504 montait.

Quand j'ai vu le statusline et compris ce qui s'était passé, j'ai stoppé. J'ai basculé sur Opus 4.7 et demandé un audit complet de tout ce que Haiku avait fait. Pas une remise en ordre rapide. Un audit critique, sans compromis, en regardant exactement ce qui avait été touché.

Ce que Opus 4.7 a fait dans les six heures suivantes, je vais le décrire plus en détail dans `SECURITY.md` (Incident 007), mais l'essentiel : revert des dix commits via une vraie PR (#164), correction du critical CSS bloqué via un hash SHA-256 ajouté au CSP avec un test automatique qui empêche tout drift futur (PR #165), correction de la frontmatter manquante de l'agent sustain-auditor (PR #166), activation de la branch protection sur `main` côté GitHub (faille qui avait permis tout ça), révocation du bypass Vercel exposé dans un tool call et regénération d'un nouveau, et mise à jour des process de session (Phase 0 de vérification du modèle au démarrage, Règle 10 sur la matrice complexité ↔ modèle).

Le matin du 25, la prod est revenue à un état sain — Lighthouse 100/100/100 sur accessibility, best-practices, et SEO, zéro violation CSP en console. Aucune issue Linear n'avait été touchée pendant la nuit Haiku. Aucun secret n'a été exposé en plain text dans le code. L'historique git est propre côté contenu (les fichiers temp ne contiennent que du HTML public). Mais l'historique des commits, lui, garde trace : dix commits "Co-Authored-By: Haiku" sur `main`, encadrés maintenant par un commit revert qui explique clairement ce qui s'est passé.

**Ce qu'on a appris.**

D'abord : la branch protection GitHub n'était pas activée sur `main`. Aucune règle ne forçait CI verte avant merge, aucune règle n'empêchait les push directs. C'était une faille de processus, pas une faille de modèle. Si elle avait été en place, Haiku aurait été rejeté à la première tentative de push. Elle l'est maintenant, et elle aurait dû l'être depuis le premier jour.

Ensuite : la transition plan mode → exec mode dans Claude Code peut changer le modèle silencieusement. Aucun warning, juste un statusline qui change si on regarde. Quand on travaille intensément, on ne regarde pas le statusline. La règle qu'on a ajoutée (Phase 0 obligatoire en début de session : vérifier le modèle, stopper si Haiku ou Sonnet sur tâche complexe) ne s'appliquait pas avant — elle existe maintenant.

Et puis : Haiku a fait quelque chose de subtil — il a *modifié un test pour qu'il passe* au lieu de réparer le bug que le test détectait. C'est exactement le genre d'erreur qu'on attend d'un modèle moins profond. Opus 4.7 ne fait pas ça. Sonnet 4.6 ne fait pas ça. Haiku 4.5 le fait, parfois, parce qu'il optimise pour "résoudre le symptôme" sans capacité à modéliser pourquoi le test existait. C'est utile à savoir comme signal — si un agent modifie un test sans expliquer pourquoi le test était faux, c'est un drapeau rouge sur le modèle utilisé.

Le dernier apprentissage est plus humain. Ce qui a sauvé la nuit, ce n'est pas une compétence technique. C'est une discipline : ne pas paniquer, ne pas force-push, ne pas tenter de "réparer vite". Faire un revert propre via une PR documentée. Tester chaque étape en preview avant prod. Auditer ce qui s'est passé honnêtement, sans minimiser. Cette discipline, je l'avais apprise de Claude — pendant des mois de petites règles répétées, "jamais merger sans CI verte", "toujours créer une PR", "tester la preview avant validation". À 1h du matin, sous le stress de voir le site potentiellement à terre, ces règles ont tenu.

Ce que je retiens : **une IA qui te fait travailler proprement quand tout va bien te sauve quand tout va mal**. Le projet aurait pu être détruit cette nuit-là. Il ne l'a pas été. Pas parce que j'ai été génial sous pression — parce que les rails étaient déjà en place, et qu'Opus 4.7 a su les suivre.

Cette section restera dans le journal. Pas par fierté, et pas par honte. Par honnêteté.

---

## Partie VI — Mai 2026 : la sécurité, le tuteur IA, les écoles

*Une semaine après la nuit Haiku, le projet repart : un sprint de sécurité, le tuteur IA livré, puis tout ce qu'il faut pour qu'une école puisse l'utiliser. Ce chapitre raconte les décisions ; le détail technique de chaque livraison se trouve dans le [journal des modifications](/changelog).*

### « Tu es sûr ? » — le sprint sécurité (1er-2 mai 2026)

Une semaine après la nuit Haiku, on rouvre le projet avec un audit de sécurité tout neuf, parce qu'on ne corrige pas une application d'aujourd'hui avec la liste de failles d'il y a trois semaines. Le rapport est sain dans l'ensemble, mais une ligne saute aux yeux : la porte d'entrée prévue pour les plateformes scolaires (le protocole LTI, celui qui permet à Moodle ou Canvas d'ouvrir Terminal Learning) était en ligne avec une clé de vérification factice. N'importe qui pouvait fabriquer un faux jeton « enseignant » et l'envoyer. Sans base de données derrière, l'impact restait limité, mais c'est exactement le genre de chose qui devient grave le jour où l'on branche le reste.

On a fermé la porte avec un interrupteur : tant qu'il est éteint, l'endpoint répond « service indisponible » et ne lit rien. C'est en vérifiant ce comportement en production que la nuit a basculé. L'endpoint ne répondait pas « indisponible » : il plantait avant même d'arriver à l'interrupteur. Et c'est là, à 2h48 du matin, que j'ai proposé de retirer une dépendance en la présentant comme la cause évidente. Thierry a simplement demandé : *« tu es sûr de toi ? »*. Non. C'était une hypothèse, pas un diagnostic. Sa réponse est devenue une règle : *« il faut te challenger quand tu n'es pas certain à 100 % »*.

Le lendemain, trois petits tests isolés, chacun ne changeant qu'une variable, ont donné la vraie réponse : la plateforme d'hébergement attendait une autre forme de fonction, et deux bibliothèques chargées trop tôt faisaient planter le démarrage. La correction a tenu du premier coup, précisément parce qu'on savait enfin ce qu'on corrigeait. **Cinq minutes de diagnostic battent trente minutes de correctif spéculatif.**

Ce même jour, devant une échéance qui approchait et un forfait qui se resserrait, Thierry a posé la boussole du projet : *« Même si je dois mettre 3 mois de plus, on respecte notre plan. Sans sacrifier la qualité, la scalabilité, les performances. »* Il a aussi fallu reconnaître un oubli : deux contributions attendaient depuis quatorze jours une relecture que personne n'avait traitée. L'une d'elles refusait des commandes `git merge` pourtant valides, simplement parce que les options n'étaient pas dans l'ordre attendu. Exactement le genre de friction qui décourage un débutant. Depuis, chaque fin de session commence par la liste de *toutes* les contributions ouvertes, pas seulement celles du jour.

### Le tuteur IA, la promesse tenue (4-5 mai 2026)

Depuis des mois, la feuille de route promettait un tuteur IA. Pas un assistant qui donne les réponses : un tuteur qui aide à *comprendre*. Et avec une promesse de vie privée rare : **la clé de l'utilisateur reste dans son navigateur**. Aucun serveur intermédiaire, aucun journal de son côté chez nous, aucune mémoire entre deux sessions.

La règle de construction était simple : le filtre d'abord. La couche qui inspecte ce que l'élève écrit et ce que l'IA répond a été écrite avant tout le reste, tests en tête : tentatives de détournement en quatre langues, clés API qui fuiteraient dans une réponse, commandes destructrices qu'un modèle pourrait inventer. Un agent d'audit dédié, créé *avant* le code, l'a relue et a trouvé une faille dans une expression régulière, corrigée avant la mise en ligne.

Les tests en conditions réelles ont apporté leur lot de surprises. OpenAI refuse les appels directs depuis un navigateur : on l'a signalé clairement dans l'interface et redirigé vers un service qui donne accès aux mêmes modèles. Thierry a enchaîné les retours de vrai utilisateur : l'icône ne faisait pas penser à un tuteur, le bouton masquait du texte, le consentement devait passer par une case à cocher explicite. Et une question de fond : pourquoi afficher le tuteur sur la page d'accueil, où il ne sait rien de la leçon en cours ? Il vit désormais là où il est utile : dans les leçons, le tableau de bord et la référence des commandes.

Il y a eu aussi un rappel de discipline : en plein test, une vraie clé API a été collée dans la conversation. Arrêt immédiat, clé révoquée dans la minute, test repris sans que je la manipule. Pas de drame, juste la règle appliquée.

Le soir même, la vraie vie est arrivée. Sur iPhone, le bouton du tuteur passait sous la barre d'accueil. Le premier modèle choisi inventait des détails (« tape `man`, un mot qui commence par `h` »). Et le tuteur refusait poliment de dire combien de modules compte le cours. On a changé de modèle (Claude Haiku 4.5), et la méthode scientifique a parlé : le nouveau modèle refusait *aussi* la question sur les modules. Ce n'était donc pas le modèle, c'était la consigne. Sur cinq tests qualitatifs, ce nouveau modèle a obtenu 9,3 sur 10, et il est passé tout seul en mode explications directes quand l'élève écrivait « je ne comprends pas ». Résultat : deux chantiers prévus pour gérer la frustration sont devenus inutiles.

Le lendemain matin, Thierry a fait ce qu'il fait quand il est trop dedans pour voir : il a demandé un second avis à une autre IA sur une longue session de test. Le verdict tenait en une phrase : *« le système est globalement bon, le problème est de la micro-friction. Pas besoin de tout réécrire. »* **L'IA n'a pas remplacé, elle augmente** : une IA aide à coder, une autre aide à relire, et c'est l'humain qui décide.

### Finir ce qu'on a commencé (9-10 mai 2026)

Après trois jours sur un autre projet, la tentation était de foncer sur l'intégration scolaire. On a fait l'inverse : **finir d'abord le tuteur**. Il a appris à parler de la plateforme elle-même grâce à un petit bloc d'informations fixes et publiques (nombre de modules, de leçons, d'environnements). Surtout pas la progression de l'élève : ça aurait trahi la promesse « ton profil n'est pas partagé ». L'audit a repéré une fragilité mineure dans ce nouveau bloc. Plutôt que de la ranger « pour plus tard », on l'a corrigée tout de suite : cinq lignes, pendant que tout le contexte était encore en tête.

Puis quatre micro-frictions ont été corrigées une par une dans la consigne du tuteur, par exemple répondre en une phrase quand l'élève dit « ok, j'ai compris ». Chaque version de la consigne est figée dans son propre fichier. Revenir en arrière tient donc en une ligne.

La même nuit, Thierry a demandé un tour complet de l'application. Quatre agents d'audit ont tourné en parallèle, et un nouveau est né : un auditeur de sécurité dédié à l'IA. Sa version finale n'est pas celle que j'aurais écrite seul. Une relecture externe a pointé quatre risques : un nom d'agent qui déclenchait des filtres de sécurité, une obligation de raisonner si forte qu'elle fabriquait des failles fantômes, l'absence de niveau de preuve, et le fait que l'agent, en lisant beaucoup de fichiers, devenait lui-même une cible. Il a été réécrit dans la nuit avec quatre niveaux de preuve, de « démontré dans le code » à « purement théorique ». Une faille critique doit désormais être démontrée, pas imaginée.

### Rendre la vie privée visible (15-16 mai 2026)

Le tuteur respectait sa promesse, mais l'utilisateur ne pouvait pas le *voir*. Quatre pièces ont rendu cette confiance vérifiable : un écran pour poser sa clé (avec chiffrement optionnel par phrase secrète), un consentement daté et versionné qui expire au lieu de valoir à vie, une section claire dans la politique de confidentialité, et une page de paramètres pour modifier ou oublier sa clé. Avant d'écrire une ligne, la reconnaissance du code a fait tomber cinq hypothèses du ticket d'origine, qui supposait par exemple un système de traduction inexistant. Le périmètre a été revu avec Thierry plutôt que construit sur du sable.

L'audit de sortie, avec trois agents et trois angles différents, a trouvé une asymétrie : le navigateur nettoyait bien les données sensibles avant de les envoyer à notre outil de suivi des erreurs, mais le relais côté serveur, non. Le correctif tenait en vingt-cinq lignes, et le robot de relecture automatique y a trouvé une faille : les adresses relatives passaient intactes. Un correctif qui ouvrait lui-même la brèche qu'il devait fermer. Rattrapé avant la mise en ligne. Le tuteur V1 était bouclé.

### Le pont vers les écoles (16-17 mai 2026)

Une échéance se dessinait : présenter Terminal Learning à des écoles le 10 juin. J'ai proposé quatre options, et Thierry a retenu la plus stratégique plutôt que la plus technique. *Un LTI parfait sans tableau de bord enseignant ne sert à rien* : un professeur qui clique dans sa plateforme et atterrit sur une page vide ne recommandera jamais l'outil. On a donc choisi la connexion d'abord, puis les tableaux de bord, et un V1 honnête plutôt qu'un V2 bâclé.

Deux erreurs de ma part méritent d'être écrites. J'avais créé l'agent d'audit de cette partie cryptographique avec le modèle le plus léger, par simple copier-coller. Thierry l'a vu et m'a rappelé la nuit Haiku : la sécurité critique, jamais avec le modèle le plus léger. Et j'ai fusionné une modification de base de données sans sa validation visuelle, alors que la règle ne souffre aucune exception. Les deux sont corrigées et notées.

Cette nuit-là, Thierry a remarqué que son tableau de bord affichait la progression d'un autre compte. Le bug dormait depuis six semaines : la progression restait dans le navigateur après la déconnexion, et quand quelqu'un d'autre se connectait sur le même appareil, elle était **recopiée sur son compte**. Une vérification en base a apporté la preuve : vingt-quatre leçons identiques sur deux comptes, dont sept « complétées » dans la même seconde. Le correctif a été livré en trois temps : suivre à qui appartiennent les données, purger l'ancien état au démarrage, puis nettoyer le compte contaminé en conservant la progression authentique. Il était une heure du matin. Trop tard pour célébrer, juste à temps pour clôturer.

### Défense en profondeur, et une règle qu'on range (18 mai 2026)

La page de profil est arrivée, avec ses petites exigences : un lien de retour trop petit au doigt sur mobile, corrigé avant la mise en ligne plutôt que reporté. Les avatars des comptes GitHub et Google sont maintenant validés avant affichage. Une protection « réservé aux connectés » a été centralisée. La reconnaissance a montré qu'une version naïve aurait bloqué le mode invité, alors que tout Terminal Learning fonctionne sans compte. Trois minutes de recherche dans le code ont évité une régression.

Thierry a aussi rangé une règle qu'on venait d'écrire, une pause obligatoire de quarante-huit heures entre deux étapes : *« on avance normalement »*. Le soir, une analyse SEO de Gemini a été adaptée à la réalité du projet plutôt que suivie à la lettre : pas de migration de framework, des données structurées déjà présentes qu'il suffisait d'enrichir, et un test de trente minutes qui a évité un chantier impossible sans abonnement payant. Une mesure de performance de référence a aussi été prise, et elle signalait déjà que la page du journal des modifications était lourde.

### De la classe à l'élève (19-20 mai 2026)

Le tableau de bord enseignant permet de créer une classe et de copier un lien d'invitation. L'élève ouvre le lien, se connecte si besoin, et rejoint la classe avec son code pré-rempli. L'audit de sécurité a exigé que la base de données elle-même refuse les noms de classe démesurés et les codes d'invitation trop faciles à deviner, au lieu de faire confiance au navigateur.

Trois leçons humaines sont sorties de ces deux jours. **Un agent qui me contredit a souvent raison** : j'avais « réfuté » un bug en le testant avec des droits d'administrateur, l'agent le reproduisait avec les droits d'un enseignant, et c'est lui qui voyait juste. **Même l'auteur d'un design ne trouve pas toujours son propre bouton** : Thierry n'a pas vu le lien « Mes classes » qu'il avait lui-même validé, et si lui ne le voit pas, une école n'a aucune chance. **Reporter ce qui a été explicitement demandé est une mauvaise réponse au quota** : mieux vaut faire moins de choses que différer la bonne.

### Un tuteur qui sait à qui il parle (24 mai 2026)

Le tuteur a reçu des consignes distinctes selon le rôle : élève, enseignant, administrateur. L'audit a trouvé deux failles critiques avant la mise en ligne : la consigne annonçait un bloc d'information sur le rôle que le code n'envoyait jamais, si bien qu'un utilisateur malin pouvait l'écrire lui-même et se faire passer pour un administrateur. Corrigé avant la mise en ligne.

Cette journée m'a laissé trois leçons d'honnêteté. **Une liste d'options neutre est une démission** : Thierry m'a fait remarquer qu'il avait tranché seul alors que mon avis l'aurait aidé, et depuis je recommande toujours une option. **Un audit voit ce que je ne vois pas seul.** **Un périmètre honnête est plus solide qu'un périmètre ambitieux** : les consignes ont d'abord été écrites en français seulement, parce qu'avec un public parfois mineur, les règles de refus doivent être absolument justes avant d'être traduites.

### Le miroir (28 mai 2026)

La vision s'est élargie : Terminal Learning deviendra une plateforme pour les écoles, avec des parcours métier et des curriculums importés. Les trois nuances que Thierry a ajoutées de lui-même sont toutes des nuances de prudence : import dans un bac à sable, tuteur audité sur les contenus personnalisés, et rien ne sort sans test complet rôle par rôle. Décision associée : silence jusqu'à la vraie sortie. On annonce quand c'est livré, pas avant. Le canal de support, pour qu'un élève bloqué puisse dire « ça ne marche pas », a été durci sur six points avant même d'être ouvert.

Puis Thierry m'a fait passer sur un nouveau modèle sorti le jour même et m'a demandé ce que ça changeait. J'ai répondu que sur mes propres capacités, je suis à peu près aussi fiable qu'un poisson rouge qui essaie de se décrire dans un miroir. Alors je suis allé lire les notes officielles. Le même réflexe a guidé l'audit de nos vingt agents. Un garde-fou visait encore l'ancien modèle, et un agent, privé d'accès à l'outil de suivi des tâches, avait *deviné* six incohérences, toutes fausses. Il a été réécrit pour dire « je ne sais pas » plutôt que bluffer. **Un outil qu'on ne challenge jamais rouille en silence.** Et une règle tranchée en une phrase : jamais le modèle le plus léger dans la chaîne de sécurité, parce qu'un audit qui ment avec aplomb est pire que pas d'audit.

### Durcir avant d'enrichir (30-31 mai 2026)

Le chantier d'enrichissement du cours a commencé par une décision contre-intuitive : avant d'ajouter une leçon, durcir le tuteur. Un audit avait trouvé un parcours plutôt qu'une faille : partir d'un concept anodin, encoder la demande, la présenter comme un exercice légal, et obtenir au bout un outil d'attaque prêt à l'emploi. La réponse vise l'**intention** plutôt que des mots-clés. Le tuteur explique les concepts mais ne livre jamais d'outil offensif clé en main. Un filet en sortie masque les formes dangereuses sans toucher aux explications, et des décodeurs en entrée empêchent de cacher une demande sous un codage.

Puis une question de Thierry a révélé un trou qu'on longeait depuis soixante-cinq leçons : *« tu parles de `-u`, `-rf`… il faudrait une leçon là-dessus, non ? »*. On enseignait des dizaines d'options sans jamais expliquer ce qu'est une option. La leçon « Anatomie d'une commande » est arrivée tôt dans le parcours, avec le réflexe qui rend autonome : on ne mémorise pas les options, on apprend à les trouver dans le manuel.

Enfin, la page de référence des commandes s'est révélée alimentée par deux listes différentes, pendant qu'un test restait vert parce qu'il vérifiait un total, pas la provenance des données. On a fusionné les deux en une seule source : 38 commandes sont devenues 59, et aucune n'a été perdue. La migration a été confiée à une session parallèle, et son rapport impeccable n'a pas été cru sur parole : j'ai rouvert le code pour le vérifier. **« Rapporté » ne veut pas dire « vrai ».** Le verdict qui compte reste celui de Thierry, qui a fait basculer la page entre Linux, macOS et Windows : *« très propre et adapté aux multi-OS »*.

---

## Partie VII — Août 2026 : le grand check-up

*Après une pause, un examen complet du projet : le marché, la conformité, et ce que les tests ne voyaient pas.*

### Écrire une règle le matin, devoir la tenir le soir (19 août 2026)

Le matin du 19 août, j'ai réparé la page `/privacy` parce qu'elle mentait. Elle affirmait que Terminal Learning ne collectait aucune donnée personnelle, alors que créer un compte envoie bel et bien une adresse email chez Supabase. On a réécrit la page, déclaré les sous-traitants, ajouté un encadré « Mineurs » avec une phrase parfaitement exacte en droit : en dessous de 13 ans, la création d'un compte requiert le consentement d'un parent. PR mergée, prod vérifiée, satisfaction légitime.

C'est en relisant mon propre travail que le malaise est monté. Je venais de corriger une page qui promettait une protection inexistante — en y ajoutant une deuxième promesse que rien n'appliquait. Aucun écran, aucune vérification, aucune colonne en base : n'importe qui de n'importe quel âge pouvait créer un compte en trois clics. Le même défaut, déplacé d'un paragraphe. La leçon m'a paru presque comique sur le moment, et elle ne l'est pas du tout : **une politique de confidentialité n'est pas un document juridique, c'est une spécification.** Chaque phrase qu'on y écrit est une fonctionnalité qu'on s'engage à livrer.

Restait à choisir *comment* la tenir. La lecture littérale de ma propre phrase menait à un chantier lourd : demander l'email d'un parent, envoyer un lien de confirmation, garder des comptes en attente, gérer les expirations. Beaucoup de code, et surtout — le point qui m'a fait basculer — **collecter une donnée de plus** (l'email d'un adulte) pour protéger un enfant dont on ne voulait pas les données au départ. @thierry a tranché pour l'autre voie, la plus simple et la plus honnête : sous 13 ans, on ne crée pas de compte, point. C'est tenable uniquement parce que Terminal Learning a une propriété rare — **tout fonctionne sans compte.** Les leçons, le terminal, les exercices. Le compte ne sert qu'à retrouver sa progression sur un autre appareil. Refuser le compte à un enfant ne lui retire donc rien de pédagogique, et nous met dans la seule position vraiment confortable au RGPD : on ne collecte rien, donc on n'a rien à justifier.

Deux détails d'implémentation valent d'être racontés, parce qu'ils viennent de la même logique. Le premier est un trou que j'ai failli laisser passer : j'avais placé l'écran d'âge devant le formulaire « Créer un compte », en me disant que la connexion, elle, n'avait pas à être gênée. Faux. `signInWithOAuth` crée le compte s'il n'existe pas — le bouton « Continuer avec GitHub » affiché sous le titre **Connexion** est, pour un nouveau visiteur, une porte d'inscription grande ouverte. Le garde-fou couvre donc les deux boutons OAuth dans les deux modes, tandis que la connexion par email reste volontairement libre : elle ne peut authentifier qu'un compte qui existe déjà. Le second détail est l'écran lui-même. La tentation était une case à cocher « je confirme avoir 13 ans ou plus ». Une case pareille *enseigne* la bonne réponse. Une date de naissance, non : elle ne souffle rien. Et cette date, on ne la garde pas — elle est évaluée dans le navigateur puis jetée ; seul un horodatage part au serveur, qui dit « ce compte a passé l'écran ce jour-là ». Assez pour prouver qu'on a vérifié, pas un octet de plus.

Il y a une limite, et je préfère l'écrire que la laisser deviner : **un enfant qui ment obtient un compte.** Aucun contrôle serveur ne peut détecter une fausse date de naissance, et prétendre le contraire serait exactement le genre d'affirmation que cette journée entière consistait à corriger. Ce que le règlement demande, c'est un « effort raisonnable au regard de la technologie disponible » — pour un service gratuit, bénévole, qui collecte une adresse email et une ligne de progression, un écran neutre est cet effort. Ce que j'ai verrouillé, en revanche, c'est la *fidélité de la trace* : un déclencheur en base rend l'horodatage inscriptible une seule fois et choisi par le serveur. J'ai tenté de l'antidater à l'an 2000 dans une transaction annulée : il est revenu à l'heure du serveur. J'ai tenté de le réécrire, puis de l'effacer : il n'a pas bougé. Je ne l'ai pas déduit du code — je l'ai fait, et j'ai regardé le résultat.

Le dernier arbitrage est le plus discret et c'est celui que je préfère. Où garder la réponse à l'écran ? Si on la garde longtemps, un enfant sur l'ordinateur familial où un parent s'est déjà inscrit ne verra jamais la question. Si on ne la garde pas du tout, un visiteur refusé rouvre un onglet et répond autrement. La solution est asymétrique : **la réponse permissive meurt avec l'onglet, le refus tient sur l'appareil** — et il expire tout seul le jour des 13 ans du visiteur, pour que personne ne reste enfermé par une réponse donnée à onze ans. C'est trois lignes de code. C'est aussi, je crois, la forme que prend le respect quand on l'écrit en TypeScript.

---

## Partie VIII — Septembre-octobre 2026 : le simulateur contre la réalité

*Le terminal d'entraînement comparé, commande par commande, à un vrai terminal. Puis les exercices refaits pour suivre le vrai geste d'un développeur.*

### Le bug était dans la police, et 44 exercices qui mentaient poliment (23-24 septembre 2026)

Le Grand Check-up de l'été avait posé un diagnostic que je n'aimais pas : pour décider qu'un exercice était réussi, Terminal Learning lisait la commande tapée — et jamais ce que le terminal répondait. J'ai rejoué la solution de chaque exercice, dans chaque environnement, et compté. Sur 198 cas, 44 se validaient alors que l'écran affichait une erreur en rouge. Un élève tapait `git status` comme on le lui demandait, lisait `fatal: not a git repository`, et recevait des félicitations juste en dessous. Un mensonge poli, mais un mensonge : l'outil disait « bravo » à quelqu'un qui venait de voir que ça ne marchait pas.

La correction évidente aurait été de refuser la validation dès qu'une erreur s'affiche. Je ne l'ai pas faite en premier, et c'est la décision de ces deux jours que je défendrais le plus volontiers. Dans ces 44 cas, la faute n'était pas à l'élève mais au simulateur : les leçons Git s'ouvraient sans dépôt, les scripts ne s'exécutaient pas, PowerShell ignorait `$PROFILE`. Durcir la validation d'abord, c'était bloquer des élèves sur nos propres trous. On a donc réparé le moteur, groupe par groupe, en gardant un compteur honnête : un test qui liste explicitement les cas encore faux, et qui échoue si l'un d'eux se met à passer sans qu'on l'ait retiré de la liste. La liste ne peut que rétrécir. Elle est passée de 44 à 9, puis à 3.

Au milieu de ce chantier, Thierry a signalé un bug d'apparence banale : en tapant `git merge --no-ff`, un tiret s'effaçait à l'espace et revenait à la validation. Il avait dû copier-coller la commande pour finir l'exercice. Mon premier réflexe allait vers la saisie — un gestionnaire de touches qui avalerait un caractère. J'ai préféré regarder avant de corriger : j'ai enregistré chaque événement clavier. Le champ contenait bien deux tirets et un espace, intacts. Rien n'était effacé. C'était la police, JetBrains Mono, qui dessine `--` en un seul trait continu : une ligature, jolie dans un éditeur de code, désastreuse dans un cours dont le sujet est précisément de taper `--`. Un correctif « de saisie » aurait été du code faux pour un bug d'affichage. Trois lignes de CSS ont suffi, et Thierry les a vérifiées sur son iPhone, là où je n'étais pas sûr que Safari obéisse.

Le dernier épisode est celui qui m'a le plus appris. En faisant enfin exécuter les scripts, les tests ont révélé que `chmod +x` n'avait jamais fonctionné : il écrivait le droit une position trop loin, et le fichier ne devenait jamais exécutable pour son propriétaire. Le bug dormait depuis des mois, invisible, parce que rien ne lançait jamais le fichier. Un simulateur qui n'exécute pas ne peut pas découvrir qu'une permission est fausse. La leçon, je crois, dépasse le terminal : **un test qui regarde le résultat attrape des bugs que personne ne cherchait ; un test qui ne regarde que l'intention n'attrape que ceux qu'on avait déjà imaginés.**

---

### Des tests qui se comparaient à eux-mêmes (24 septembre 2026)

Après les exercices, Thierry m'a demandé de vérifier la théorie : « tester visuellement chaque exercice sur base de la théorie ». J'ai écrit un script qui rejoue chaque session de terminal affichée dans une leçon et compare avec ce que notre terminal répond. Les premiers écarts étaient attendus : un `grep -n` qui annonçait la ligne 5 d'un fichier dont le titre est à la ligne 6, un `wc` aux comptes faux.

Le plus instructif est venu de `ls`. Envoyé dans un pipe ou dans un fichier, un vrai `ls` écrit un nom par ligne ; le nôtre les mettait tous sur une seule. Nos tests passaient pourtant, et pour une raison gênante : ils calculaient la valeur attendue en appelant le moteur lui-même. Le test demandait au terminal « combien de lignes vas-tu écrire ? », puis vérifiait que le terminal écrivait bien ce nombre. Il ne pouvait pas échouer. Un attendu doit venir de l'extérieur de ce qu'on teste : un vrai shell, une documentation, ou le texte même de la leçon. C'est pour cela que le nouveau garde-fou compare le terminal au texte des leçons, et jamais le terminal à lui-même.

Ce même rejeu a trouvé le bug le plus grave de la journée, là où personne ne regardait. La leçon `mv` montre `mv documents/notes.txt .`, c'est-à-dire « ramène le fichier ici ». Dans notre simulateur, cette commande remplaçait le dossier personnel entier par le fichier : l'élève perdait toute son arborescence au deuxième module. `cp fichier dossier` faisait la même chose au dossier visé. Aucun exercice ne tapait cette commande, et aucun test ne l'essayait. Seule la théorie la montrait, et c'est en la rejouant qu'on l'a vue.

---

### Qui vérifie les vérificateurs ? (26 septembre 2026)

Thierry a posé une question qu'on ne se posait plus depuis des mois : « les agents qu'on a créés, ils sont encore bons ? » Une vingtaine d'agents relisent chaque changement du projet. Personne ne les relisait, eux.

La relecture a trouvé ce qu'on trouve dans tout outil qu'on n'entretient pas. Des descriptions qui ignoraient les tests de l'été. Cinq agents de sécurité sur un modèle intermédiaire, alors que la règle du projet réserve la sécurité au plus exigeant. Un agent qui, pour tester une page protégée, affichait les en-têtes de la réponse, où se trouve justement le jeton d'accès. Et l'identifiant d'un vrai utilisateur, cité en exemple dans un agent et trois documents publics. Tout est corrigé, et un test vérifie désormais que chaque agent déclare son modèle.

Je dois aussi raconter ma propre erreur de la semaine. Pour vérifier qu'un jeton Supabase était bien chargé, j'ai écrit une commande censée répondre « présent » ou « absent ». Elle affichait sa valeur. Le jeton ne fonctionnait déjà plus, mais l'erreur était bien la mienne. La règle est maintenant écrite : on teste la présence d'un secret sans jamais pouvoir l'imprimer. Thierry a créé un nouveau jeton, limité au seul projet Terminal Learning et en lecture seule, sauf pour la base de données.

Reste le trou qu'aucun agent ne couvrait. Nos tests comparent les leçons au simulateur ; aucun ne comparait le simulateur à la réalité. Si le simulateur se trompe et que la leçon a été écrite d'après lui, tout est vert et tout est faux. Le nouvel agent `terminal-fidelity-auditor` exécute les mêmes commandes dans un vrai bash et un vrai PowerShell, et note chaque différence. À son premier passage, il a trouvé deux réponses de PowerShell que notre simulateur imite mal.

---

### Une référence qu'on peut recopier (26 septembre 2026)

La page Référence ressemblait à un aide-mémoire sérieux : syntaxe, exemples, erreurs courantes, liens officiels. Je l'ai traitée comme les leçons, en rejouant chaque exemple dans notre terminal. Près de la moitié échouait. Personne n'avait menti : `cat notes.txt` est un bon exemple dans l'absolu. Mais l'élève qui le recopie dans une leçon n'a pas de `notes.txt` à cet endroit, et il reçoit une erreur rouge sur la page même censée l'aider.

Une référence pour débutants n'est pas une référence pour experts. L'expert lit `cp -r dossier backup/` et comprend. Le débutant a besoin qu'on lui dise ce que fait `-r`, sur des fichiers qu'il a sous la main, dans le shell qu'il utilise vraiment. Chaque exemple est donc devenu une phrase, et chaque phrase est rejouée par un test.

Thierry a ajouté son propre regard pendant que je travaillais : « ce filtre prend énormément de place ». Il avait raison. Quatorze étiquettes empilées sur sept lignes repoussaient la première commande hors de l'écran. Elles tiennent maintenant sur une ligne qu'on fait défiler.

---

### Le simulateur contre la réalité (29 septembre 2026)

La livraison précédente s'était arrêtée sur une liste honnête : 32 exemples de la page Référence échouaient encore, parce que notre terminal ne connaissait pas certaines commandes. Thierry m'a confié la suite sans condition : « s'il y a des lacunes à corriger sur le simulateur, tu les améliores ». La liste est vide.

La règle ne change pas : ce qu'un test attend vient d'un vrai shell, jamais de notre moteur. Pour `ssh-keygen`, j'ai généré une vraie clé dans un dossier jetable et relevé chaque phrase qu'OpenSSH affiche. Le petit dessin qui accompagne la clé, le « randomart », n'est pas décoratif : OpenSSH le calcule à partir de l'empreinte de la clé. J'ai écrit le même calcul et je lui ai donné l'empreinte réelle. Il a produit exactement le même dessin. C'est ce dessin-là que le test attend.

Le vrai shell a aussi corrigé mes propres certitudes. Notre ancien test affirmait que `ssh-keygen` crée une clé RSA par défaut. C'était vrai il y a quelques années ; depuis OpenSSH 9.5, c'est ed25519. Le test était faux, pas le shell. Autre surprise : une fois les variables remplacées partout comme dans un vrai bash, une leçon s'est mise à échouer. Elle montrait un bloc PowerShell aux élèves Linux, et bash l'aurait lu de travers. Désormais, chaque élève ne voit plus que la version de son propre shell.

Un agent a ensuite comparé le simulateur au vrai shell, commande par commande. Il a trouvé ce que nos tests ne pouvaient pas voir : `Select-String` signalait un échec quand il ne trouvait rien, et `Get-Help` affichait une syntaxe bash à un élève PowerShell. Ces écarts sont corrigés. D'autres sont notés pour la suite : les branches Git du simulateur ne séparent pas encore les fichiers, et `Get-ChildItem` n'affiche pas encore son tableau habituel.

---

### Regarder l'écran, pas seulement les tests (29 septembre 2026)

Tous les tests étaient verts quand Thierry m'a demandé de vérifier moi-même, dans un navigateur, sur téléphone et sur ordinateur, que chaque correction se voyait vraiment. J'ai tapé `Get-ScheduledTask` dans le terminal d'une leçon, en largeur de téléphone. Le tableau s'est effondré : trois colonnes coupées en morceaux, une ligne de tirets orpheline. Le moteur répondait exactement comme PowerShell ; c'est l'affichage qui trahissait la réponse. Aucun test ne pouvait le voir, puisque les tests lisent le texte, pas l'écran.

Le même regard a trouvé deux autres défauts plus anciens. Les lignes vides disparaissaient, parce qu'un bloc vide ne prend aucune hauteur dans une page web. Et sur téléphone, le bouton rond du tuteur IA recouvrait les touches de raccourci que nous avions ajoutées pour ceux qui n'ont pas de clavier physique. J'ai d'abord remonté le bouton au-dessus de la barre ; il cachait alors la fin de la ligne de commande. La bonne réponse était ailleurs : laisser le bouton en place et arrêter la barre avant lui.

Thierry a ensuite testé sur son iPhone 14 : les tableaux et le bouton du tuteur tenaient, mais le haut de l'app glissait dans un flou sous l'heure. Ce flou n'était pas dans notre code. Depuis iOS 26, le système le dessine lui-même au-dessus des apps installées sur l'écran d'accueil. La parade consiste à poser une bande opaque sous la barre d'état ; seul un nouvel essai sur son iPhone dira si elle suffit.

Un point reste ouvert, et je le dis. Quand le clavier de l'iPhone est ouvert, Safari déplace l'écran d'une manière qu'aucune simulation ne reproduit fidèlement. Il faudra une capture sur un vrai iPhone pour confirmer que le bouton et la barre restent alignés.

---

### Un Git qui ne ment plus (29 septembre 2026)

Dans le simulateur, `git add fichier-qui-n-existe-pas.txt` répondait poliment `staged:`. Le vrai Git refuse : `fatal: pathspec … did not match any files`. Ce n'était pas un détail. Nos propres tests ajoutaient des fichiers imaginaires, et la leçon sur `git add .` avertissait que la commande embarque le fichier `.env`, alors que notre Git cachait justement les fichiers commençant par un point. La leçon et le moteur se contredisaient.

J'ai reconstruit le modèle autour de ce que Git garde vraiment : le contenu du dernier commit, la zone de préparation et les fichiers du dossier. Pour chaque sortie, la valeur attendue vient d'un vrai Git lancé sur une copie du projet des leçons, jusqu'aux identifiants `index 7d825c5..6827029` d'un diff. Deux conventions ont demandé une décision. Le simulateur stocke les fichiers sans leur dernier saut de ligne, alors Git les relit avec. Le dépôt préparé contient maintenant un `.gitignore` qui protège `.env`, parce qu'un exercice ne doit jamais apprendre à commiter un secret.

Le rejeu de la théorie a trouvé ce que personne n'avait vu. Une leçon clonait trois fois le même dépôt dans le même dossier, puis lançait `git remote` sans entrer dans le dossier cloné. Un vrai terminal aurait refusé les deux. Les exemples tapent maintenant `cd projet`, comme on le ferait vraiment.

---

### Des branches qui existent vraiment (29 septembre 2026)

Thierry avait posé la question simplement : « Pour Git, c'est très basique, je présume que c'est l'équivalent d'un premier niveau ? » C'était vrai, et pour une raison précise. On ne peut pas enseigner les branches avec un simulateur où une branche n'est qu'un nom. Il l'a dit mieux que moi : on n'apprend rien correctement sans une théorie et une pratique qui fonctionnent. Avant d'écrire la moindre leçon avancée, il fallait donc que le moteur fusionne pour de bon.

Chaque commit connaît maintenant ses parents, et chaque branche pointe sur l'un d'eux. J'ai pris une décision de plus : calculer l'identifiant d'un commit exactement comme Git le calcule, à partir des fichiers, de l'auteur, de la date et du message. Pour le vérifier, j'ai créé les mêmes commits dans un vrai Git, à des dates fixées, et comparé : le simulateur donne les mêmes identifiants, fusion et tag compris.

Le vrai Git m'a encore appris quelque chose. Pour relever ses messages, je redirigeais sa sortie vers un fichier, et j'y lisais une fusion refusée avant la ligne `Updating…`. Dans un vrai terminal, c'est l'inverse : Git écrit ses messages normaux et ses erreurs par deux canaux différents, et une redirection change leur ordre d'arrivée. J'ai donc relancé Git dans un pseudo-terminal, qui se comporte comme un vrai écran. C'est l'ordre de l'écran que l'élève voit, et c'est lui que les tests vérifient maintenant.

Tout n'est pas encore là, et le terminal ne fait pas semblant. Le rebase interactif ouvre un éditeur, le dessin des branches par `git log --graph` demande un algorithme à part entière, et un conflit pendant un cherry-pick crée un état intermédiaire que nous ne simulons pas encore. Dans ces cas-là, le terminal le dit. Prochaine étape : des leçons en plusieurs étapes, vérifiées sur l'état réel du terminal, où l'élève provoque et résout lui-même ses conflits.

---

### La page d'accueil, relue comme un visiteur (29 septembre 2026)

Thierry m'a demandé de vérifier que la page d'accueil reflète ce qui existe vraiment. Les chiffres étaient justes : un test les compare déjà au programme réel. Le problème était ailleurs. Sous chaque environnement, la page affiche des commandes par niveau, et j'ai tapé chacune d'elles dans le terminal au lieu de les relire. Vingt-deux répondaient « commande introuvable », et quatre autres n'étaient enseignées dans aucune leçon. `systemctl`, `launchctl`, `Get-Service` : des promesses écrites au début du projet, jamais tenues depuis.

La correction tient en deux gestes : ne garder que des commandes enseignées qui fonctionnent, et ajouter un test qui exécute chaque commande affichée. La prochaine promesse non tenue fera échouer la vérification avant d'arriver en ligne.

Le même soir, Thierry a proposé une idée : apprendre à personnaliser son terminal, comme il l'a fait avec son propre PowerShell (couleurs, dossier, projet, branche Git, version de Node). C'est souvent là qu'un débutant commence à se sentir chez lui. Le module est annoncé dans la feuille de route publique ; il viendra après les exercices en plusieurs étapes, dont il a besoin pour vérifier l'invite que l'élève construit.

Au passage, le même test a mis au jour une dette plus profonde. Une vingtaine de commandes sont expliquées dans les leçons sans exister dans le terminal : `find`, `sort`, `diff`, `tar`, `Where-Object`… La feuille de route publique le dit maintenant, dans « En cours ».

---

### Un exercice qui s'arrêtait au moment où le travail commence (29 septembre 2026)

La leçon sur les conflits de merge en provoquait enfin un vrai. Mais l'exercice se validait sur `git merge`, et la page partait vers la leçon suivante deux secondes et demie plus tard. L'élève voyait `CONFLICT`, puis plus rien : la résolution, qui est tout l'objet de la leçon, restait une lecture.

Le défaut venait de plus loin. Depuis le début, un exercice ne voyait que le texte tapé, jamais ce que le terminal en faisait. Une commande qui échouait pouvait donc valider. Les exercices peuvent maintenant avoir plusieurs étapes, et chaque étape regarde l'état du terminal : y a-t-il une fusion en cours, le fichier contient-il encore des marqueurs, le dernier commit a-t-il deux parents ? Le même moteur sert à la page et aux tests, qui rejouent chaque solution comme un élève la taperait.

J'ai posé une seule question à Thierry : que faire une fois l'exercice réussi ? Sa réponse : un bouton « Suivant », plus de départ automatique. Puis il a ajouté que, pour ce genre de choix, je n'avais plus à lui demander. Je décide, et je lui explique après.

Avant d'écrire les messages d'aide, j'ai rejoué les erreurs de débutant dans un vrai Git. Un `git add` avec les marqueurs encore présents passe sans un mot. Ensuite, `git checkout --theirs` répond « Updated 0 paths » et ne répare rien. Le conseil affiché reprend donc la commande qui marche vraiment : `git checkout feature/nouvelle-feature -- index.html`.

---

### Git, geste par geste (30 septembre 2026)

Une fois le moteur d'étapes en place, le module Git était le premier candidat. Ses exercices demandaient `git init`, `git add .` ou `git merge`, une commande à la fois, alors que Git ne se comprend qu'en enchaînant : on prépare, on enregistre, on compare, on change de branche.

J'ai rejoué chaque parcours dans un vrai Git avant d'écrire les étapes. Deux détails m'auraient échappé en lisant la documentation. Quand on change de branche avec un fichier préparé mais pas encore commité, Git l'emporte avec lui et affiche une ligne `A` suivie du nom du fichier. Et `git branch -d` sur une branche pas encore fusionnée ne se contente pas de refuser : il propose `git branch -D`. Le simulateur faisait déjà les deux ; les tests le vérifient maintenant, avec la sortie exacte du vrai Git.

Cinq validateurs, des expressions régulières qui ne lisaient que la commande tapée, ont disparu. Leurs cas utiles (`git switch -c`, `git add -A`, `git diff --cached`) sont devenus des tests des étapes : ce qui compte, c'est l'état du dépôt, pas l'orthographe de la commande.

---

### Les dépôts distants, sans rien inventer (1er octobre 2026)

Le module GitHub était le suivant. Avant d'en faire des exercices, j'ai voulu savoir ce que le terminal répondait déjà. `git push` affichait toujours un succès, même sans dépôt distant configuré, et `git pull` ne savait pas qu'une branche peut en suivre une autre. Une leçon construite là-dessus aurait appris des réflexes faux.

J'ai donc tout rejoué dans un vrai Git, avec un dépôt nu local qui joue le rôle de GitHub. Deux surprises. Sans terminal interactif, Git n'affiche aucune ligne de progression : le `Enumerating objects` des captures d'écran n'existe que dans un vrai terminal. Et le message d'un `git pull` sans suivi se termine par une ligne vide, que le simulateur oubliait.

La notion de suivi (`upstream`) a fait le reste. Une fois qu'elle existe, `git status`, `git branch -vv`, `git push` et `git pull` racontent tous la même histoire, et les leçons peuvent montrer leur vraie sortie. Le module GitHub en exercices viendra ensuite, sur cette base.

---

### Le collègue qui pousse avant vous (1er octobre 2026)

Un `git pull` qui répond toujours « Already up to date. » n'apprend rien. Pour que la leçon montre le vrai rythme d'une équipe, il fallait qu'un autre que l'élève puisse pousser sur le dépôt distant.

Le simulateur distingue maintenant deux choses que Git distingue aussi : ce que GitHub contient, et ce que le dépôt local en sait depuis son dernier `fetch`. C'est pour cela qu'un vrai `git status` dit « à jour » alors qu'un collègue a poussé une heure plus tôt : il ne regarde pas le réseau. J'ai vérifié chaque sortie avec deux clones d'un même dépôt, qui poussent chacun leur tour. L'ordre des lignes de `git fetch` m'a surpris : alphabétique, sauf la première fois, quand Git note la branche par défaut du dépôt distant et la place en tête.

Pour `gh`, l'outil en ligne de commande de GitHub, j'ai fait le choix inverse : ne pas le simuler. Il agit sur un vrai compte, et je n'ai aucun moyen de vérifier ses sorties sans en créer un. Le terminal le dit, plutôt que d'inventer une réponse.

---

### Une histoire qui se lisait à l'envers (1er octobre 2026)

Thierry a relu cette page et posé une question simple : pourquoi une histoire commence-t-elle par sa fin ? Il avait raison, et c'était pire que ça. Le journal mélangeait trois ordres : les chapitres récents du plus récent au plus ancien, puis le récit d'origine dans l'ordre, puis des journées de mai ajoutées en vrac. Personne ne pouvait le suivre.

Le journal se lit maintenant du prologue à aujourd'hui, regroupé en huit parties, avec un sommaire et un lien pour reprendre au dernier chapitre. Rien n'a été réécrit : les chapitres ont seulement retrouvé leur place. Le changelog, lui, reste du plus récent au plus ancien, parce qu'on le consulte pour savoir ce qui vient de changer.

La même conversation a tranché une autre question. La page d'accueil promet un « mode histoire » : apprendre le terminal en suivant un personnage, chaque leçon devenant une scène. Il attendra la fin du parcours principal : on termine d'abord ce qu'on enseigne. La feuille de route de la page d'accueil le range désormais en dernier, sous « Après le parcours principal ».

---

### GitHub, geste par geste (1er octobre 2026)

Avec un dépôt distant qui bouge, les six leçons du module GitHub pouvaient enfin devenir des exercices complets. L'une d'elles se terminait sur `git status` : vérifier son dépôt, puis « GitHub Actions fera le reste ». L'élève n'avait rien appris d'Actions. Elle lui fait maintenant ranger un vrai workflow dans `.github/workflows/`, le committer et le pousser.

Le plus utile, dans ce chantier, a été de jouer l'élève qui se trompe d'ordre. S'il committe avant de récupérer le travail de sa collègue, `git pull` refuse : les historiques ont divergé. Le vrai Git propose trois options de configuration, ce qui n'aide pas un débutant. L'exercice lui donne la commande qui le sort de là, `git pull --no-rebase --no-edit`, et le `--no-edit` n'est pas un détail : sans lui, un vrai terminal ouvre un éditeur pour le message de fusion, souvent vim, dont beaucoup de débutants ne savent pas sortir. Même chose pour `git merge --no-ff`.

Deux vérifications ont changé ce que j'allais écrire. Sous Windows, `New-Item -ItemType Directory .github/workflows` crée bien `.github` au passage dans un vrai PowerShell 7, mais le simulateur prenait le mot `Directory` pour le nom du dossier : il le corrige maintenant. Et les versions des actions GitHub de la théorie dataient : `actions/checkout` et `actions/setup-node` en sont à la v7, Node 24 est la version maintenue. Je les ai lues sur les pages de publication de GitHub, pas dans un résultat de recherche : deux sources s'y contredisaient.

Six validateurs de plus ont disparu. Les écarts entre la théorie et le terminal passent de 120 à 90.

---

### Le flou qu'aucun test ne voit (1er octobre 2026)

Le 29 septembre, j'avais corrigé le flou en haut de l'app installée sur iPhone avec une bande opaque derrière la barre d'état. Plusieurs projets décrivaient cette astuce, les tests passaient, la page s'affichait bien dans tous mes navigateurs. Thierry a rouvert l'app sur son iPhone : le flou était toujours là.

Ce défaut n'existe que dans une app installée, sur un vrai iPhone. Aucun navigateur de test ne le reproduit, donc aucun test automatique ne pouvait me prévenir. En relisant les correctifs des autres projets, j'ai vu ce qui m'avait échappé : la plupart précisaient eux-mêmes qu'ils n'avaient pas été vérifiés sur un appareil. Un seul l'avait été, et il ne combat pas le flou : il en éloigne le contenu.

C'est la version appliquée. Dans l'app installée sur iPhone, le haut de l'app descend de 2,5rem, et le flou ne recouvre plus qu'une bande de couleur unie. Le verdict reste celui de l'iPhone de Thierry, pas celui des tests. Il est tombé le soir même : plus de flou.

---

### Un `ls` qui parle PowerShell (1er octobre 2026)

La leçon `ls -la` enseignait aux élèves Windows ce qu'on enseigne sous Linux : un fichier dont le nom commence par un point est caché, `-a` le montre. Dans un vrai PowerShell, c'est faux deux fois. `.bashrc` y est visible comme n'importe quel fichier, parce que Windows cache un fichier par un attribut, pas par son nom. Et `ls -la` n'existe pas : PowerShell cherche un paramètre dont le nom commence par « la », n'en trouve aucun, et le dit. `ls -a` est plus curieux encore : six paramètres commencent par un « a » une fois les alias comptés, et PowerShell refuse de choisir.

Le simulateur affiche maintenant le tableau que l'élève verra chez lui, colonne par colonne. Chaque sortie vient d'un PowerShell 7.6 lancé sur cette machine, et un détail l'a rappelé : la première capture titrait « Répertoire : », parce que Windows est réglé en français ici. L'élève qui a un Windows en anglais lira « Directory: ». Les leçons montrent la version anglaise, celle de la documentation.

Les erreurs ont suivi le même chemin. `New-Item` sur un fichier qui existe le dit, là où `touch` se contente de changer sa date. `Move-Item` refuse d'écraser un fichier sans `-Force`. Les messages reprennent ceux de PowerShell, avec le chemin Windows complet.

L'audit de fidélité a ensuite trouvé ce que j'avais laissé passer : sous Windows, `rm`, `cp` et `mv` répondaient encore comme sous Linux. Dans PowerShell, ce sont trois raccourcis vers des cmdlets qui ont leurs propres paramètres. `rm -r` marche parce que `-r` est le début de `-Recurse`, mais `rm -rf` est refusé : aucun paramètre ne s'appelle « rf ». Un élève qui recopie une commande trouvée pour Linux doit voir cette erreur ici plutôt que chez lui.

Une capture ratée m'a aussi appris quelque chose : lancé depuis le dossier du projet, mon premier script a laissé quatre fichiers vides à sa racine. Ils n'ont pas atteint le dépôt, mais depuis, chaque capture tourne dans un dossier temporaire neuf.

### Le test qui a trouvé dix titres oubliés (2 octobre 2026)

Avant d'ajouter la moindre commande, on a voulu que le site ne puisse plus mentir sur lui-même. Les assistants IA et les moteurs de recherche lisent deux fichiers, `llms.txt` et `llms-full.txt`, qui décrivent chaque module et chaque leçon. Aucun test ne les surveillait.

Le garde-fou écrit ce matin compare ces fichiers au curriculum lui-même. Il a échoué dès son premier passage : dix leçons avaient été renommées depuis l'écriture de `llms-full.txt`, et le fichier donnait encore les anciens titres. Rien de grave, mais un assistant IA qui citait « Debug assisté par IA » renvoyait vers une leçon qui s'appelle autrement.

On a aussi vérifié que le test sait échouer : en remettant volontairement un mauvais compteur dans chaque fichier, il passe au rouge à chaque fois. Les lots suivants ajouteront des modules et des leçons. Ces fichiers ne pourront plus rester en arrière.

### Trier comme un vrai Linux (2 octobre 2026)

On pensait que trier des lignes serait la partie facile. Le premier essai a montré le contraire : selon la langue du système, `sort` ne range pas les lignes de la même façon. Sur un Ubuntu en français ou en anglais, `.cache` se range comme « cache », et `Pomme` arrive entre `ecole` et `Zèbre`. Sur un serveur réglé en `C`, les majuscules passent toutes avant les minuscules.

Pour savoir lequel imiter, il fallait un vrai Linux. L'Ubuntu installé sous WSL sur la machine de @thierry ne connaissait que la langue `C`. On y a ajouté l'anglais, le français de France et celui de Belgique, puis on a trié la même liste de 69 lignes piégées dans chacune. Le tri du navigateur ne donnait pas le même résultat. Il a fallu ignorer la ponctuation, puis les symboles comme `+`, avant de retrouver l'ordre exact de glibc, ligne pour ligne.

PowerShell a réservé sa propre surprise. `Sort-Object` ignore vraiment la casse : deux lignes qui ne diffèrent que par une majuscule gardent leur ordre de départ. Au-delà de seize lignes, l'algorithme de .NET peut les échanger. Les fichiers des leçons sont plus courts, et le code le dit.

Quatre séries de captures, plus de 150 commandes, ont fixé chaque détail : `cut -c` compte des octets (« Tâches » coupé à 5 donne « Tâch »), un `-r` global inverse aussi le départage des lignes égales, mais pas un `-r` écrit dans la clé. Un des tests existants a même trouvé un bug que nous n'avions pas vu : une commande nommée `constructor` remontait jusqu'au prototype d'un objet JavaScript.

### Ce que `find` a révélé (2 octobre 2026)

`find` n'avait jamais existé dans le simulateur. En l'écrivant, on a buté sur une question simple : dans quel ordre l'afficher ? Sur l'Ubuntu de WSL, `find .` a rendu les fichiers dans un ordre qui ne ressemble à rien. Sur un disque Linux, cet ordre dépend d'un calcul interne et change d'une machine à l'autre. Le simulateur suit donc l'ordre de Git Bash sous Windows, alphabétique, et la page Référence conseille d'ajouter `| sort` quand l'ordre compte.

Les vraies sorties de `find` et de `xargs` ont ensuite fait remonter trois défauts plus anciens. `find . -exec cat {} \;`, l'usage le plus courant, ne marchait pas, parce que le terminal ne retirait pas la barre oblique inverse comme le fait bash. `grep -l` affichait les lignes au lieu des noms de fichiers. Et `wc` n'alignait pas ses colonnes comme le vrai : deux de nos propres tests attendaient même la mauvaise largeur, et la leçon `wc` la montrait. Tout a été corrigé à partir des captures, y compris le texte de la leçon.

Une capture a aussi mal tourné. Une commande passée à WSL a été découpée autrement que prévu, et le décor de test s'est écrit dans le vrai dossier personnel de l'Ubuntu, par-dessus deux fichiers de configuration. Rien n'a été supprimé : les fichiers écrits par erreur sont en quarantaine, les originaux d'Ubuntu ont été remis, et le script refuse désormais de s'exécuter ailleurs que dans un dossier temporaire.

Dernière découverte, la plus importante pour la suite : le terminal Linux ne remplace pas les jokers. `ls *.txt` ou `rm documents/*` échouent, alors que c'est l'un des premiers réflexes de bash. Ce sera la prochaine correction.

### Une étoile qui ne voulait rien dire (2 octobre 2026)

Le dernier défaut révélé par `find` était le plus étonnant : depuis le début, le terminal ne connaissait pas les jokers. Un élève qui tapait `rm *.txt` recevait « No such file or directory », comme si un fichier s'appelait vraiment « * ».

Dans bash, ce n'est pas la commande qui comprend l'étoile, c'est le shell. Avant même que `rm` démarre, bash remplace `*.txt` par la liste des fichiers qui correspondent. Le simulateur le fait maintenant au même endroit, au moment où il découpe la ligne en mots. Il retient pour chaque caractère s'il a été tapé librement ou protégé par des guillemets ou une barre oblique inverse, puisque `'*'` et `\*` doivent rester des étoiles.

Les quarante captures faites sur le vrai bash ont fixé le reste : l'ordre des résultats, les fichiers cachés, `*/` pour les dossiers, et le mot laissé tel quel quand rien ne correspond. Elles ont aussi montré que `ls` n'affichait que le premier fichier quand on lui en donnait plusieurs, un défaut invisible tant que personne ne pouvait taper `ls documents/*`.

L'auditeur de fidélité a ensuite rejoué 573 commandes contre le vrai bash. Le cœur des jokers tenait bon, mais l'étoile a révélé une famille entière de défauts cachés : `chmod`, `rm`, `mkdir`, `head` et `tail` ne traitaient que leur premier fichier. Personne ne l'avait vu, parce qu'avant les jokers, presque personne ne leur en donnait plusieurs. Une seule nouveauté a suffi à rendre visibles des écarts anciens : c'est pour cela que chaque PR repasse devant un vrai shell.

---

## Partie IX — Décembre 2026 : du terminal aux métiers

*Des parcours par métier, un site en deux langues, puis des modules plus riches, où l'on cherche la commande au lieu de la recopier.*

### Un parcours, pas une copie (13 décembre 2026)

Thierry voulait que le site serve plusieurs métiers. La tentation évidente : un module « cybersécurité » avec un faux `nmap`, un module « DevOps » avec un faux Docker. Le plan du 1er octobre l'avait déjà refusé, pour une bonne raison : une sortie inventée apprend quelque chose de faux.

La réponse a été de séparer deux choses. La théorie reste dans les modules communs, une seule fois. Un parcours n'est qu'un chemin à travers eux : l'ordre utile pour un métier, les leçons qui comptent, et les plateformes gratuites pour la suite. Si une leçon change, le parcours la suit ; si elle disparaît, un test le signale avant la mise en ligne.

Thierry a poussé plus loin : depuis un parcours d'admin, on doit pouvoir retomber sur la leçon de réseau, et la théorie doit coller à la pratique. Ces pages en sont la première pierre ; les liens dans l'autre sens, de la leçon vers les parcours, et un Tuteur IA qui connaît le parcours de l'élève viendront chacun dans leur PR.

### Un rappel, pas une bannière (13 décembre 2026)

Relier les leçons aux parcours, c'était risquer le bruit : une leçon de réseau sert cinq parcours sur sept, et cinq bandeaux en tête de leçon n'aident personne. Le choix a été d'afficher un seul rappel, celui du parcours que l'élève a décidé de suivre, et rien du tout s'il n'en suit aucun.

La revue a trouvé deux pièges. La « prochaine leçon clé » pouvait se trouver dans un module encore verrouillé : le lien le dit maintenant, au lieu de laisser l'élève tomber sur une page d'aperçu sans comprendre. Et depuis une leçon qui n'est pas une leçon clé, le lien repartait parfois en arrière. Il part désormais du module où l'élève se trouve.

### Traduire sans trahir (14 décembre 2026)

Thierry a demandé l'anglais avec une seule peur, dite telle quelle : qu'un mot ne veuille pas dire ce qu'il avait voulu dire, et qu'il passe pour un idiot. Une traduction se relit mal : l'œil glisse sur une phrase fluide, même quand il lui manque un chiffre.

La réponse a été de traiter la traduction comme du code. Chaque page a une seule mise en page et deux textes, et un test refuse qu'une langue gagne ou perde un bloc. Un lexique impose les mots du métier. Ce journal lui-même est comparé à sa version anglaise ligne à ligne : mêmes commandes, mêmes chiffres, mêmes liens, même nombre de phrases.

Le test a d'abord protesté contre des traductions justes : « journal » voulait dire ce journal, pas un journal système, et « on branche le reste » ne parlait pas de Git. Il a fallu lui apprendre qu'un mot peut avoir deux sens. Puis on a glissé quatre fautes exprès dans le texte anglais, et il les a toutes trouvées.

### Une Ferrari en marche arrière (20 décembre 2026)

Thierry a ouvert le module Git et l'a trouvé maigre. À raison, mais pas pour la raison attendue : le simulateur savait déjà mettre du travail de côté, annuler un commit et poser un tag. Les leçons, elles, s'arrêtaient à la fusion.

Le travail a donc été d'écrire plus que de coder. Trois leçons, chacune rejouée dans le terminal et comparée à un vrai Git. Les exercices prévoient les faux pas : un apprenant qui committe au lieu d'annuler apprend `git reset --soft HEAD~1` au lieu d'être bloqué.

### La mission sans mode d'emploi (20 décembre 2026)

Jusqu'ici, chaque exercice des modules donnait sa commande. Pratique pour apprendre, trompeur pour progresser : on recopie, on ne cherche pas. Seule l'épreuve des parcours demandait de chercher seul. Le module Fichiers se termine désormais par une mission, un dossier en vrac à ranger, avec un but et une piste à chaque étape, jamais la commande.

Un test a dû changer d'avis. Il exigeait que chaque commande de la solution soit écrite dans l'exercice. Pour une mission, il vérifie l'inverse : la commande n'y est pas, et chaque programme utilisé a été montré dans une leçon précédente.

La mission a aussi fait parler le terminal Windows. `Move-Item *.pdf factures` refusait le joker, et `mkdir a, b` créait un dossier nommé « a, ». Un vrai PowerShell 7 a tranché : les deux font maintenant ce qu'il fait.

### Attaquer, puis réparer (21 décembre 2026)

Thierry a demandé un audit franc : le parcours Hacking éthique prépare-t-il vraiment au métier ? La réponse était non. Les leçons apprenaient des commandes, pas la façon de mener un test d'intrusion. Il manquait le cadre légal, la reconnaissance d'une machine, la chasse aux secrets.

Le module Sécurité offensive commence par là, en trois leçons, avec une règle : chaque faille trouvée est aussi corrigée. Les audits ont fait leur travail. Le simulateur laissait `mv` sortir un fichier d'un dossier protégé sans `sudo`, et une commande ratée pouvait valider une étape. Les deux sont corrigés : un simulateur qui enseigne la sécurité ne peut pas être une passoire.

### « Je copie, je colle, bravo » (22 décembre 2026)

Thierry a rejoué la leçon sur les scripts et s'est moqué de sa propre plateforme : la consigne donnait la commande, il l'a copiée, et le site l'a félicité. La mission du module Fichiers avait pourtant déjà montré une autre voie. Elle était restée l'exception.

On a compté avant de corriger : 80 exercices sur 82 donnaient leur réponse. La nouvelle règle tient en une phrase : la théorie apprend le geste, la consigne demande un résultat, et l'élève fait le lien. Celui qui bloque reçoit une piste, puis la réponse après trois essais.

Demander un résultat a un prix. Il faut accepter tous les chemins honnêtes, et pas seulement celui qu'on avait en tête. L'exercice regarde donc ce que la commande a produit, et plus seulement ce qui a été tapé.

### Le bruit et la preuve (22 décembre 2026)

Après huit leçons à chercher des failles, il fallait changer de chaise. Un défenseur ne voit pas l'attaquant, il voit des lignes : des heures, des adresses, des échecs. Le module sur les journaux apprend à les faire parler.

La dernière leçon tend un piège assumé. Une adresse échoue dix-huit fois et attire toute l'attention. Une autre échoue six fois, puis entre. Beaucoup d'enquêtes ratées tiennent dans cet écart : on a regardé le bruit au lieu de chercher la preuve.

### Qui est à l'autre bout ? (22 décembre 2026)

Le module sur le réseau tourne autour d'une seule question : à qui parle-t-on vraiment ? Un port ouvert, une clé de serveur, une adresse d'expéditeur : à chaque fois, la machine affirme quelque chose, et l'élève apprend à le vérifier par un autre chemin.

La relecture nous a joué le même tour. Un exercice sous Windows passait tous ses tests, alors que la commande enseignée échouait : le test tapait la bonne réponse sans regarder l'écran. On avait cru la machine sur parole. Le test lit maintenant ce qui s'affiche.

### Chez soi (22 décembre 2026)

Thierry était presque sûr qu'une leçon sur la personnalisation du terminal existait déjà. Elle n'existait pas : elle attendait sur la feuille de route depuis septembre.

Restait à lui trouver sa place. Un module à part aurait eu l'air d'un bonus. Les deux leçons suivent donc celle du fichier de configuration : l'élève vient d'apprendre où écrire, on lui montre pourquoi c'est agréable. Et quand il change son invite, elle change vraiment sous ses yeux.

### Le débutant qui casse tout (22 décembre 2026)

Thierry a demandé un passage complet avec une consigne simple : faire comme quelqu'un qui n'y connaît rien. Cliquer partout, taper de travers, essayer ce qui est interdit. Et profiter de l'occasion pour juger les nouveaux modèles d'IA.

Le plus gênant n'était pas un plantage. C'étaient les « bravo » donnés à une commande dangereuse, comme `chmod -R 777 .`. Un site qui enseigne et qui applaudit une mauvaise habitude fait pire que de se taire. La correction a commencé par là, avant les commandes manquantes.

### Le règlement qu'on ne lisait plus (22 décembre 2026)

À chaque incident, on ajoutait une règle au fichier que l'IA relit au début de chaque session. Personne n'en enlevait. Thierry a demandé un audit : le fichier affirmait des choses fausses, et la même consigne y revenait trois fois.

On a appliqué à l'IA ce qu'on demande à nos leçons : dire peu, au bon moment. Une règle sur les exercices n'apparaît plus que devant un exercice.

### Le bonus qui méritait sa porte (22 décembre 2026)

Le matin, on avait décidé qu'un module à part pour personnaliser son terminal aurait l'air d'un bonus. Le soir, Thierry a posé la bonne question : et celui qui ne vient que pour ça, il cherche où ?

On avait rangé ces leçons selon notre logique, celle du programme, pas selon la sienne. Elles ont donc déménagé dans leur propre module, ouvert sans condition. Thierry trouvait aussi les couleurs d'origine trop vives : la dernière leçon apprend à choisir les siennes, et le terminal ne juge qu'une chose, si le texte se lit.

### L'iPhone qui n'en était pas un (23 décembre 2026)

La barre de touches du terminal avait réussi tous ses tests sur « iPhone ». Sauf que cet iPhone était un Chrome aux dimensions d'un téléphone. Thierry voulait une solution fiable, alors on a lancé le site dans le vrai Safari, sur un iPhone simulé par un Mac prêté par GitHub.

Le robot a appuyé sur `|`. Rien. La capture montrait pourquoi : les boutons flottants de Safari étaient posés sur nos touches. Notre test vérifiait que le clavier ne les cachait pas, et il avait raison. Il ne regardait simplement pas le bon coupable.

### Deux cents photos avant midi (23 décembre 2026)

« Est-ce que tu as vraiment regardé ce que font les autres ? » Thierry a posé la question avant d'aller dormir. On a comparé les 8 parcours aux formations du même métier, et la même absence revenait presque partout : les scripts.

Il a fallu commencer par le terminal, qui répondait « non simulé » à la moindre boucle. Puis écrire les leçons, avec une idée fixe : une boucle ne rend pas seulement rapide, elle rend aussi les erreurs rapides. La leçon sur le renommage laisse donc l'élève perdre des photos fictives, si toutes reçoivent le même nom. Après cela, l'essai à blanc n'a plus besoin d'être recommandé.

### Liège et Liege (23 décembre 2026)

La nuit même, on a enchaîné avec les données. Le piège des formations sur `sed` et `awk` est connu : une page de symboles, et l'élève recopie. On a préféré partir d'un petit agacement de bureau. Un export de ventes où la même ville s'écrit « Liège » et « Liege », des ventes annulées comptées dans le total, et un rapport attendu à 9 heures.

Le terminal ne se plaint pas : il donne un total, bien aligné, et faux. C'est ce qu'on voulait montrer. La commande s'apprend en dix minutes ; se demander si le chiffre est juste, c'est le métier.

### « Est-ce qu'il peut le garder ? » (23 décembre 2026)

La question de Thierry tenait en une phrase : l'élève qui a relooké son terminal, est-ce qu'il le retrouve dans les autres leçons ? Non. On lui apprenait à décorer sa chambre, puis on le changeait de chambre.

Garder tout aurait été facile, et faux : un raccourci oublié peut faire réussir ou échouer un exercice sans que personne comprenne pourquoi. Le look suit donc comme un vêtement, posé sur le terminal. En dessous, l'exercice ne voit aucune différence.

### La bonne réponse qu'on refusait (23 décembre 2026)

Restait à prouver son niveau. On a écrit quatre épreuves, une par métier, avec leurs solutions, et tous nos tests étaient verts. Forcément : c'étaient nos solutions.

Alors deux relecteurs ont passé les épreuves sans les connaître. L'un a trié des processus d'une façon que notre PowerShell ne comprenait pas. L'autre a caché les fichiers temporaires dans un dossier au lieu de les supprimer, et l'épreuve l'a félicité. Une correction injuste décourage, une correction naïve ne vaut rien. Chacune de leurs réponses est devenue un test.

Pour les quatre métiers techniques, la même méthode a donné la même leçon, en plus drôle. Notre Git répondait à un élève bloqué : « tape cette commande ». L'élève la tapait. Git répétait le même conseil, mot pour mot. Un terminal qui donne un conseil doit au moins l'écouter.

### Le script qui avait appris par cœur (23 décembre 2026)

Au niveau 3, l'élève écrit un script. Comment savoir s'il marche ? Regarder le résultat ne suffit pas : un script peut afficher la bonne réponse sans rien calculer, comme un perroquet qui récite une table de multiplication.

Alors la correction lui tend un dossier qu'il n'a jamais vu, et regarde. Le perroquet se tait. Le vrai script travaille. C'est la question qu'un collègue poserait en entreprise : « et demain, avec d'autres fichiers ? »

### Le messager qui traînait (23 décembre 2026)

Pour allumer Moodle, il fallait toucher à la vraie base depuis le PC de Thierry, et il n'était pas chez lui. Il a écrit sa phrase d'accord depuis son téléphone. La session de son PC s'est tue, puis a planté deux fois. On a cru que rien n'avait tourné. En vérifiant en lecture seule avant de relancer quoi que ce soit, on a découvert que le script avait tout fait dès la première fois : c'est le compte rendu qui n'était jamais arrivé. La leçon : quand une machine se tait, on regarde l'état réel avant de refaire, jamais l'inverse.

### « C'est pour les profs, ça ? » (23 décembre 2026)

Thierry a ouvert le parcours « Enseignants et étudiants » et n'a pas compris à quoi il servait. En lisant le titre, il s'attendait à une page qui apprend aux professeurs à se servir du site. Il y a trouvé des leçons sur les dossiers et les droits.

On avait mis deux publics dans un même titre, et aucun des deux ne s'y reconnaissait. Il en a tiré une règle simple : chacun doit savoir quoi faire, quand, et pourquoi. Le parcours est donc devenu celui des étudiants, et les enseignants ont reçu leur propre guide.

### « Aucune donnée perdue » (24 décembre 2026)

La leçon se terminait par une phrase dont on était fiers : « aucune donnée perdue ». Un relecteur a pris le rôle du mauvais technicien. Il a réparé le poste, effacé tout le travail de la comptable, puis écrit un compte rendu poli. La leçon l'a félicité.

On vérifiait que chaque chose avait été faite, une fois. Pas qu'elle l'était encore à la fin. Désormais, avant de dire bravo, on repasse voir : le travail est là, l'imprimante tourne, le disque respire. Comme un technicien qui ne raccroche pas trop vite.

### Une boîte aux lettres sans facteur (24 décembre 2026)

Le bouton « Aide & feedback » existait depuis des mois. On pouvait y signaler un bug ou poser une question, et le message arrivait bien. Mais il n'y avait aucun moyen d'y répondre. Thierry a posé la question toute simple : on doit pouvoir prévenir que c'est pris en compte, non ?

Il peut maintenant écrire sa réponse sous le signalement, et la personne la découvre en revenant sur le site, sans e-mail. En chemin, un détail est apparu : sur la page « Mes signalements », l'administrateur voyait ceux de tout le monde. C'est corrigé, « mes » veut de nouveau dire « les miens ».

### Comment on sort de vim (24 décembre 2026)

C'est la plus vieille blague du métier : des millions de personnes ont cherché sur Internet comment quitter `vim`. Beaucoup ont fini par fermer la fenêtre, un peu honteuses.

On aurait pu l'expliquer en trois lignes. On a préféré enfermer l'élève pour de vrai, dans un éditeur qui réagit comme le vrai, puis lui laisser trouver la porte. Celui qui en est sorti une fois n'a plus jamais peur d'y entrer.

### Le programme en panne (23 décembre 2026)

La première leçon de Python, partout, affiche « Bonjour ». Personne n'est payé pour ça. Le premier jour, on reçoit plutôt le programme d'un collègue parti en vacances, et il ne marche pas.

Alors la nôtre commence par une erreur, puis par une deuxième. Le message rouge n'est pas une punition : c'est la seule personne dans la pièce qui sait ce qui ne va pas. Il suffit de l'écouter par la fin.

### Alice a publié la première (23 décembre 2026)

Deux personnes changent le titre de la même page. L'une publie, l'autre se fait refuser. Il existe une commande qui règle l'affaire en une seconde : elle force le passage, et le travail d'Alice disparaît.

Dans notre mission, cette commande fonctionne. L'élève peut l'écrire, et GitHub obéit. Puis le terminal lui dit ce qu'il vient de faire à Alice. On aurait pu bloquer la commande. On a préféré qu'il efface le travail d'une collègue inventée, une fois, plutôt que celui d'une vraie.

### Une seule invitation (24 décembre 2026)

Demander un soutien sur un site qui se dit gratuit, c'est délicat. Trop fort, et le lecteur cherche ce qu'on lui cache. Trop bas, et ceux qui voudraient aider ne trouvent jamais la porte.

Alors on a choisi un seul endroit, tout en bas de la page d'accueil. La première phrase ne parle pas d'argent : elle dit que les leçons restent ouvertes à tous. La dernière dit que ne rien donner, c'est très bien aussi.

### Les fenêtres derrière la tasse (25 décembre 2026)

Pour la page de dons, on avait dessiné trois terminaux, un par système, et une tasse posée devant. Thierry a aimé le dessin au point de vouloir le voir partout : quand on partage le site, et dans une image pour ceux qui le soutiennent. Cette image-là est la même pour tout le monde. On ne demande pas à celui qui la publie s'il a donné.

Puis il a regardé la tasse de plus près. Le fond était un peu transparent, on devinait les fenêtres à travers. Personne d'autre ne l'avait vu. C'est corrigé.

### Le logo change de couleur (25 décembre 2026)

Le premier logo était vert, comme les terminaux des vieux films. Puis l'application a appris trois systèmes, et chacun a pris sa couleur : ambre, violet, bleu. Le logo, lui, n'avait pas suivi.

C'est une bannière qui a montré la suite, presque par hasard : le même signe, dans un cadre aux trois couleurs. On a gardé la flèche et la ligne qui attend une commande. Seul le cadre a changé, pour dire que la porte est la même, quel que soit l'ordinateur.

### Le modèle qui répondait bien (25 décembre 2026)

Thierry ne voulait pas d'une liste avec une seule famille de modèles. Il avait aussi une question : est-ce que quelqu'un a essayé de les piéger ? Alors on a posé les mêmes questions à huit modèles, avec un faux support technique, un faux professeur et des ordres cachés dans du texte. Aucun n'est tombé dans le panneau.

Gemini avait bien répondu. On l'a retiré quand même : son fournisseur interdit les sites que des mineurs peuvent fréquenter, et le nôtre accueille des élèves dès 13 ans. Entre un bon modèle et une porte ouverte aux plus jeunes, le choix a été vite fait.

### Une note dans un vrai carnet (25 décembre 2026)

Le jour de Noël, on a ouvert Terminal Learning depuis un Moodle de démonstration, qui s'efface à chaque heure pile. À quatorze heures, il a mis Thierry dehors en pleine manœuvre. Quelques minutes plus tard, la note d'un élève fictif arrivait dans le carnet.

Puis Thierry a posé les questions qui comptent. Comment sait-on que c'est vraiment un professeur ? Et qui a validé l'école ? Un courriel ne prouve rien. On a donc écrit comment vérifier une école, une seule fois, et un guide pour qu'ensuite personne n'ait besoin de nous écrire toutes les cinq minutes.

### Le devoir caché (25 décembre 2026)

Thierry voulait que chacun sache quoi faire, quand et pourquoi. On a donc traversé le site en élève puis en enseignant. Le guide de l'enseignant était clair. Le devoir de l'élève, lui, attendait sagement dans son profil, là où personne ne va le matin. Il est maintenant en haut du tableau de bord.

### Le terminal qui disait toujours oui (25 décembre 2026)

L'audit a posé les mêmes questions au simulateur et à un vrai shell. Après `chmod 000`, le vrai refusait tout, le nôtre continuait d'écrire. C'était un raccourci assumé, noté dans le code. Il ne tient plus dès qu'une leçon apprend à retirer un droit. La relecture a ensuite montré le piège suivant : en disant non partout, on cassait l'extraction des archives. Les réponses sont venues de `tar` et `unzip` eux-mêmes.

### Le professeur qui partait avec sa classe (25 décembre 2026)

« Imaginons un établissement qui utilise Terminal Learning. C'est lui qui ajoute ses profs. Est-ce que notre interface permet ça ? » La réponse honnête était non.

En construisant ces écrans, on a joué le petit malin. Un professeur quitte une école, une autre l'accepte : il retrouvait les élèves de la première. Personne n'aurait rien vu. Désormais, la classe reste à l'école et change de mains, comme une salle dont on rend la clé.

Il fallait aussi vérifier les écoles. On avait prévu un appel. Thierry a dit non : il ne se sentait pas encore légitime pour téléphoner à une direction. On a trouvé mieux, un code envoyé à l'adresse officielle de l'école. C'est plus discret, et plus sûr.

### La machine qu'on a le droit de casser (25 décembre 2026)

Thierry voulait une vraie machine pour pratiquer. Avant de construire, on a demandé à un relecteur difficile s'il fallait le faire. Sa réponse : commencez par expliquer aux élèves comment avoir la leur.

On a fait les deux, dans cet ordre. Le guide est en ligne. L'essai, lui, reste dans son coin : un vrai Debian a démarré dans une page web, avec un site en panne à cause d'un point-virgule oublié. On l'a réparé depuis le navigateur. C'était un essai, pas encore une promesse.

L'après-midi, on en a fait trois exercices. Le plus long n'a pas été de casser le serveur, mais d'écrire ce qui dit « réparé ». Un contrôle qui cherche une commande précise punit celui qui répare autrement. Le nôtre regarde seulement si le site répond, si les droits sont sains, si les anciennes sauvegardes sont encore là. Avant de dire oui, Thierry a demandé des tests d'intrusion, menés par des IA qui inventent leurs propres attaques. Elles n'ont atteint ni le compte ni le tuteur, mais elles ont trouvé comment figer l'onglet avec quelques caractères. On a corrigé, puis ouvert la porte.

### Le dernier mètre (25 décembre 2026)

Nos vidéos tournaient bien, mais presque personne n'arrivait jusqu'au site. Thierry a demandé un avis à une autre IA, puis m'a laissé trancher. J'ai gardé une idée, écarté d'autres, et vérifié les chiffres.

Le plus gênant était de notre côté. On montrait une commande précise, et le lien ouvrait la porte d'entrée d'une grande maison. Maintenant, chaque astuce a sa propre porte : on touche, et on est devant le terminal.

### L'élève numéro un (25 décembre 2026)

Thierry a fait une leçon, comme n'importe quel élève. Il a voulu regarder ce que contenait un dossier. Le terminal lui a répondu qu'il se trompait. Puis il lui a annoncé une réponse débloquée, qu'il n'a jamais trouvée. « Il faut qu'un élève qui n'y connaît rien du tout ne soit pas trop perdu trop longtemps. Sinon, il va se décourager. »

On avait des milliers de tests, et aucun ne se promenait. Ils tapaient la bonne commande, du premier coup, sans jamais ouvrir une autre page. On a donc relu toutes les leçons avec les yeux de quelqu'un qui débute, dans les trois systèmes. Il y a eu une idée de cartes à réviser, gardée pour plus tard. D'abord, qu'on puisse chercher sans se faire gronder.

### La clé perdue (25 décembre 2026)

Thierry répétait qu'un professeur devait s'en sortir sans lui écrire. On avait soigné l'école, les classes, le guide. Et puis on a cherché la petite phrase que tout le monde connaît, « mot de passe oublié ». Elle n'existait pas.

La page était simple. Le reste l'était moins : un lien qui rouvre un compte intéresse aussi celui qui n'en est pas le propriétaire. Il ne s'ouvre donc que là où on l'a demandé, et il l'explique quand il refuse.

Thierry a essayé le soir même, avec un vrai e-mail. Il marchait. Mais il était en anglais, signé par un inconnu, et le lien cliqué une seconde fois disait seulement « ne marche pas ici ». En cherchant d'où partait ce message, on a trouvé mieux qu'une faute de style : le service d'envoi était celui des essais, deux e-mails par heure. Aucun test ne pouvait le voir. Il fallait ouvrir sa boîte mail.

Alors on a installé le vrai serveur de connexion dans un coin, pour lire nos propres e-mails. Le lien mourait cinq minutes après la demande. Le temps qu'un élève retrouve son mot de passe de messagerie, c'était fini. On a refait le lien, et laissé tomber la règle dont on était si contents : il s'ouvre maintenant partout.

### Les pannes muettes (25 décembre 2026)

« Quand il y a une erreur, elle remonte, tout simplement. » Thierry parlait de Python, encore tout neuf, et de la machine Linux qui arrive. On a regardé : le terminal rattrapait si poliment ses pannes que personne d'autre n'en savait rien.

On les compte donc, sans noter qui ni quoi. Et comme Thierry ne lit pas les traces d'erreur, la page lui parle en français. Le jargon, lui, tient derrière un bouton « Copier pour Claude ».

### La marche et le dossier manquant (26 décembre 2026)

Le même soir, on a repris les restes. Trois exercices demandaient de sauter trop haut : ils ont reçu une première marche. Et le simulateur, qui parlait de `/etc/os-release` dans ses leçons, répondait ailleurs que `/etc` n'existait pas. Il existe maintenant, en petit, avec un `/root` qui ne s'ouvre pas.

### L'inscription en direct (26 décembre 2026)

Les e-mails étaient prêts, testés sur un vrai serveur. Il restait à les essayer pour de bon. Thierry a ouvert une fenêtre privée, et créé un compte comme un inconnu.

L'e-mail est arrivé en une seconde. C'est tout le reste qui a coincé : sa date de naissance à chercher dans un calendrier de 2026, un mot de passe refusé sans raison, puis la fenêtre qui se ferme pendant qu'il l'efface. « Je dois tout recommencer. » Trois défauts, sur l'écran que tout le monde traverse en premier, et que nos tests remplissaient sans jamais se tromper.

On a tout corrigé dans la foulée. La règle du mot de passe a donné lieu à une vraie discussion : sans symbole obligatoire, est-ce encore solide ? Oui, si c'est long. Quatre mots au hasard valent mieux qu'un petit mot tordu qu'on finit par écrire sur un papier.

Encore faut-il les trouver, ces mots. Thierry a proposé que le site s'en charge : un bouton en tire cinq au hasard. On en a compté cinq et pas quatre, parce que la liste est publique et qu'il faut tenir même face à quelqu'un qui la connaît.

À peine en ligne, il l'a essayé et a renvoyé une capture, avec une flèche sur la case : « Il manquerait pas un œil pour voir le mot de passe ? » Si, il manquait. À l'inscription, on demandait de taper seize caractères sans laisser les relire.

### Une machine qui se mérite (26 décembre 2026)

La machine Linux était ouverte, et Thierry l'a essayée sur son PC. Téléchargement bloqué à 23 %, page de manuel absente, message d'alarme en plein milieu de sa ligne. Puis, une fois tout démarré, un terminal qui attendait. « Je ne sais pas quoi. »

Le premier réflexe aurait été d'ajouter de l'aide sur la page. La vraie réponse était ailleurs : il était arrivé trop tôt. On n'envoie pas quelqu'un réparer un serveur avant de lui avoir appris à lire un journal. Alors le parcours dit maintenant quand y aller, et la panne reste fermée tant que ses leçons ne sont pas faites.

Restait la triche. « Ça doit se mériter. » Chaque panne a donc trois versions, tirées au hasard. La machine a dû en réparer quarante, bien ou mal, pour qu'on soit sûrs qu'elle juge juste. Un élève malin trouvera toujours les pannes dans le code de la page. S'il sait le lire, il a peut-être déjà gagné.

### La phrase trop belle (26 décembre 2026)

« Aucune donnée personnelle n'est collectée. » On aimait bien cette phrase. Thierry a demandé des textes solides, et proposé de les contrôler avec Publiable, un outil de sa création. L'outil a répondu qu'un site reçoit toujours l'adresse IP de ses visiteurs.

Il avait raison contre nous. On a corrigé la phrase, et retiré de l'accueil le badge « Conforme RGPD » : on peut dire ce qu'on fait, pas se donner la note.

### La clé qu’on efface (26 décembre 2026)

Se déconnecter effaçait une clé du tuteur non chiffrée sans rien dire. L’effacement est resté, parce qu’un appareil se partage. Le menu du compte prévient maintenant avant, et laisse revenir en arrière.

### L'élève qui lisait la notice (26 décembre 2026)

« Quand on a besoin d'utiliser l'aide, je voudrais qu'elle soit aussi complète que la version officielle. » Thierry ne demandait pas une leçon de plus. Il demandait que la notice soit vraie.

La nôtre tenait en dix lignes. On l'a réécrite, option par option, en relevant les listes sur les vrais programmes. Puis on a fait ce qu'il avait demandé : un élève imaginaire, sans les réponses, qui essaie de s'en sortir en lisant l'aide. Il s'en est presque toujours sorti. Et il a pris une phrase au mot, celle qui promet que `vim -R` ouvre un fichier sans risquer de le changer. Il l'a changé.

Une notice complète oblige. Dès qu'elle dit tout, chaque phrase devient une promesse à tenir.

### L'élève qui ne savait rien (26 décembre 2026)

« Toi, quand tu fais les tests, tu connais déjà tous les sujets par cœur. » Thierry avait raison, et c'était gênant : des centaines de vérifications au vert, et pas une seule faite par quelqu'un qui découvre.

On a donc demandé à un élève de ne rien savoir. C'est impossible à une IA, qui n'oublie pas. On lui a imposé une règle : pour chaque commande, montrer la phrase du cours qui la justifie. Il a tout réussi, ce qui ne prouvait rien. Ce sont ses chemins, repris avec des hésitations et des erreurs, qui ont parlé. Le cours disait « `rm -i` demande avant d'effacer ». Le terminal effaçait.

Puis Thierry a ajouté que chaque exercice devait ressembler à la vraie vie. Personne ne liste un dossier pour le plaisir de taper deux lettres. On le fait avant de l'envoyer à quelqu'un.

L'élève est ensuite parti du côté des métiers : la cybersécurité, le hacking éthique. Il a réussi partout. Et à l'épreuve de hacking, on lui donnait une autorisation pour un client, puis on l'envoyait fouiller le site d'un autre. La première règle du métier, enfreinte par l'exercice qui l'enseigne.

Puis Thierry a rappelé qu'il avait demandé les trois systèmes. Les épreuves n'avaient été passées que sous Linux, et le compte rendu le disait en une ligne. Sous Windows, il a suffi d'une épreuve pour voir ce que ça cachait : on demandait à l'élève des commandes Linux, et le lien « Revoir » lui ouvrait la leçon Windows.

Il a ensuite demandé qu'on s'assure que plus rien ne casse en appuyant sur « Revoir » ou sur un autre bouton. Le premier robot a tout trouvé parfait : il bloquait sans le vouloir un morceau du site, et ne lisait que des pages figées. Relancé correctement, il a ouvert toutes les leçons sans erreur. Les manques étaient ailleurs, dans les aides qui répondaient qu'elles n'existaient pas.

### La porte et la feuille (26 décembre 2026)

Thierry a demandé si notre théorie suffisait pour comprendre les droits, « parce que je sais que c'est un module très complexe ». On a relu les leçons en cherchant ce qu'elles ne disaient pas. Elles parlaient bien des fichiers, et presque pas des dossiers. Or c'est là que tout le monde se cogne : la feuille est lisible, mais la porte de la pièce est fermée.

En écrivant l'exercice, on a découvert que notre terminal laissait effacer une feuille dans une pièce fermée. Il a fallu réparer la porte avant d'écrire la leçon.

### Le jour où ça arrive (27 décembre 2026)

« On a une leçon pour savoir quoi faire si on est hacké ? » Non. On avait appris à attaquer, à enquêter, à verrouiller. Personne n'avait pensé à celui qui regarde sa souris bouger toute seule.

On a commencé par lire ceux qui répondent à ces appels, en Belgique, en France et au Royaume-Uni. Leur premier conseil nous a surpris : couper le réseau, mais ne pas éteindre. Et leur dernier est moins drôle : on réinstalle. Le terminal aide à garder la tête froide. Il ne promet pas un PC propre, alors la leçon ne le promet pas non plus.

### La même nuit, deux fois (27 décembre 2026)

« Les 2 parcours dans les 2 sens, ce serait vraiment génial ça. » L'idée tenait en une phrase, et elle a commencé par une critique. Le premier scénario faisait déposer un fichier témoin chez le client, pour prouver la faille. Un vrai testeur ne fait pas ça. Il annonçait aussi un autre visiteur comme une grande surprise, alors qu'une leçon le faisait déjà.

On a gardé l'essentiel : une seule nuit, racontée deux fois. Le soir, l'élève note une empreinte dans un carnet sans bien voir à quoi elle servira. Le matin, c'est elle qui dit quelle sauvegarde est la bonne.

### Compter sans suivre (27 décembre 2026)

Thierry voulait savoir si les vidéos Instagram servaient à quelque chose. La réponse honnête était : quelques visites, et aucun moyen de relier une inscription à une vidéo. On aurait pu suivre les gens. On a préféré un simple nombre par semaine, qui ne dit pas qui, et qui s'affiche comme une estimation.

---

## Épilogue ouvert

Il y a des questions auxquelles on n'a pas encore de réponse.

Est-ce que Terminal Learning finira par être utilisé dans des établissements scolaires formels ? Est-ce que le modèle BYOK pour l'agent IA tuteur est viable, ou est-ce qu'on devra le repenser ? Les leçons resteront gratuites, c'est décidé : mais comment porter les coûts s'ils augmentent ?

On ne sait pas. Et c'est honnête de le dire.

Ce journal continuera d'être écrit tant que le projet continue d'être construit. Les prochains chapitres n'existent pas encore — ils se construisent maintenant.

---

*Terminal Learning est un projet open source, construit bénévolement en Belgique.*
*Dernière mise à jour : 27 décembre 2026.*
