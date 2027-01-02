/**
 * Parcours par métier (décision @thierry, 13 décembre 2026).
 *
 * Un parcours ne crée aucune leçon : c'est un chemin recommandé dans les
 * modules communs du curriculum, plus ce qui viendra ensuite (modules du plan
 * Phase 5d, missions) et des ressources externes gratuites pour les outils
 * que le simulateur ne reproduit pas (décision du 1er octobre 2026).
 *
 * Gardé par src/test/careerPaths.test.tsx : chaque module et chaque leçon cités
 * existent dans le curriculum, les slugs sont uniques, les liens externes sont en https.
 */

export interface CareerPathStep {
  /** Id d'un module existant de curriculum.ts. */
  moduleId: string;
  /** Leçons clés de ce module pour ce métier : liens directs vers la théorie. */
  lessons: string[];
  /** Pourquoi ce module compte pour ce métier, en une phrase. */
  why: string;
}

export interface ExternalResource {
  label: string;
  url: string;
  note: string;
}

export interface CareerPath {
  slug: string;
  title: string;
  /** Pour qui, en une ligne. */
  audience: string;
  intro: string;
  /** What to do, when and why, shown at the top of the page. */
  brief: { what: string; when: string; why: string };
  steps: CareerPathStep[];
  /** Modules en préparation (plan Phase 5d et suite), sans date promise. */
  upcoming: string[];
  /** La mission métier prévue, sur des données fictives. */
  mission: { title: string; pitch: string };
  next: ExternalResource[];
  /** Règles à connaître avant la première commande (cadre légal du hacking éthique). */
  charter?: { title: string; points: string[] };
}

const BANDIT: ExternalResource = {
  label: 'OverTheWire : Bandit',
  url: 'https://overthewire.org/wargames/bandit/',
  note: 'Un jeu en niveaux pour débutants, sur un vrai serveur en SSH.',
};

const UPSKILL: ExternalResource = {
  label: 'Linux Upskill Challenge',
  url: 'https://linuxupskillchallenge.org/',
  note: 'Un mois pour administrer un vrai serveur Linux, gratuit et open source.',
};

const SADSERVERS: ExternalResource = {
  label: 'SadServers',
  url: 'https://sadservers.com/',
  note: 'De vrais serveurs Linux en panne, à réparer dans ton navigateur (en anglais). Compte et partie gratuite, limitée par jour.',
};

const POWERSHELL_101: ExternalResource = {
  label: 'Microsoft Learn : PowerShell',
  url: 'https://learn.microsoft.com/training/modules/introduction-to-powershell',
  note: 'La documentation officielle pour aller plus loin sous Windows.',
};

export const CAREER_PATHS: readonly CareerPath[] = [
  {
    slug: 'developpeur',
    title: 'Développeur·se web et applications',
    audience: 'Tu codes ou tu veux coder, et le terminal te freine encore.',
    intro:
      'Un développeur passe ses journées entre son éditeur et le terminal : lancer un projet, chercher dans le code, versionner avec Git, collaborer sur GitHub. Ce parcours va droit à ces gestes.',
    brief: {
      what: 'Ouvre la première leçon, lis la théorie, puis fais l’exercice dans le terminal de la page. Refais ensuite les mêmes gestes dans un projet à toi.',
      when: 'En parallèle de ton apprentissage du code, une leçon à la fois et dans l’ordre. Quand une étape te semble facile, passe à la suivante, puis tente l’épreuve du niveau.',
      why: 'Lancer un projet, retrouver une erreur, partager ton code : ces gestes reviennent chaque jour. Ce parcours ne t’apprend pas à programmer : pour ça, suis en plus un des cours conseillés en bas de page.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['pwd', 'ls', 'cd'], why: 'Se repérer dans un projet sans souris.' },
      { moduleId: 'fichiers', lessons: ['mkdir', 'cp', 'mv', 'find'], why: 'Créer, déplacer et ranger les fichiers d’un projet.' },
      { moduleId: 'permissions', lessons: ['chmod'], why: 'Rendre un script exécutable sans ouvrir ses droits à tout le monde.' },
      { moduleId: 'processus', lessons: ['ps', 'kill'], why: 'Repérer un serveur local oublié et l’arrêter pour libérer son port.' },
      { moduleId: 'redirection', lessons: ['redirection-sortie', 'pipes'], why: 'Enchaîner les commandes et filtrer une sortie trop longue.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Relire une commande ou un script proposé par une IA avant de le lancer dans ton projet.' },
      { moduleId: 'variables', lessons: ['env-vars', 'dotenv', 'scripts'], why: 'Comprendre les variables d’environnement, protéger ses secrets et écrire un premier script.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles', 'arguments'], why: 'Écrire un script qui vérifie avant d’agir, traite plusieurs fichiers et dit s’il a réussi.' },
      { moduleId: 'donnees', lessons: ['remplacer'], why: 'Changer une adresse ou une version dans tout un fichier, et pouvoir revenir en arrière.' },
      { moduleId: 'personnaliser', lessons: ['raccourcis', 'invite', 'themes', 'theme-perso'], why: 'Créer ses raccourcis et voir sa branche Git à chaque commande, dans un terminal à son goût.' },
      { moduleId: 'reseau', lessons: ['curl', 'ssh'], why: 'Interroger une API sans navigateur et se connecter à un serveur avec une clé SSH.' },
      { moduleId: 'administrer', lessons: ['editeur-nano', 'editeur-vim'], why: 'Corriger un fichier directement sur un serveur, et sortir de vim quand Git l’ouvre sans prévenir.' },
      { moduleId: 'git', lessons: ['git-config', 'git-add-commit', 'git-status-log', 'git-diff-gitignore', 'git-undo', 'git-branch', 'git-merge', 'git-stash', 'git-history'], why: 'Versionner son travail, l’outil que tout recruteur attend.' },
      { moduleId: 'github-collaboration', lessons: ['git-remote', 'git-push-pull', 'git-fetch-clone', 'cloner-projet', 'envoi-refuse', 'pull-requests', 'relire-pull-request', 'conflicts', 'github-actions'], why: 'Pull Requests, travail en équipe et tests automatiques, comme en entreprise.' },
      { moduleId: 'ia-dev', lessons: ['ia-dev-securite', 'ia-dev-claude-cli'], why: 'Utiliser l’IA comme un outil, sans lui confier les yeux fermés.' },
    ],
    upcoming: [],
    mission: {
      title: 'Le build casse',
      pitch: 'Lire un journal d’erreurs fictif et retrouver le commit qui a tout cassé.',
    },
    next: [
      {
        label: 'The Odin Project',
        url: 'https://www.theodinproject.com/about',
        note: 'Un cursus complet et gratuit de développement web.',
      },
      {
        label: 'freeCodeCamp',
        url: 'https://www.freecodecamp.org/learn/responsive-web-design-v9/',
        note: 'Des certifications gratuites, en commençant par le web.',
      },
    ],
  },
  {
    slug: 'admin-systeme-devops',
    title: 'Administration système et DevOps',
    audience: 'Tu vises les serveurs, l’infrastructure ou l’automatisation.',
    intro:
      'Un administrateur système vit dans le terminal, souvent à distance, sans interface graphique. Droits, processus, réseau, SSH : ce parcours pose les réflexes du métier.',
    brief: {
      what: 'Fais les leçons dans l’ordre, sous Linux si tu peux : c’est le système de la plupart des serveurs, et celui des épreuves de ce métier.',
      when: 'Avant de toucher à un vrai serveur, puis en parallèle. Passe l’épreuve à la fin de chaque niveau, avant d’attaquer le suivant.',
      why: 'Sur un serveur, il n’y a souvent que le terminal, et une erreur se paie cher. Ici, tu peux te tromper sans rien casser. Pour viser un emploi, il te faudra aussi de la pratique sur de vraies machines : les liens en bas de page t’y mènent.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['ls-la', 'cd'], why: 'Se repérer sur un serveur qu’on ne voit pas.' },
      { moduleId: 'fichiers', lessons: ['cp', 'rm', 'arborescence', 'espace-disque', 'tar', 'find'], why: 'Manipuler des dossiers entiers, libérer un disque plein et sauvegarder avant de toucher.' },
      { moduleId: 'lecture', lessons: ['head-tail', 'grep', 'sort', 'uniq', 'diff'], why: 'Lire des journaux, compter ce qui revient et voir ce qui a changé dans une configuration.' },
      { moduleId: 'permissions', lessons: ['comprendre-permissions', 'chmod', 'droits-dossiers', 'sudo', 'chown', 'suid-sgid-sticky', 'security-permissions'], why: 'Qui a le droit de faire quoi : la base de la sécurité d’un serveur.' },
      { moduleId: 'processus', lessons: ['ps', 'kill', 'top', 'background'], why: 'Surveiller ce qui tourne et arrêter ce qui déraille.' },
      { moduleId: 'redirection', lessons: ['redirection-sortie', 'pipes', 'stderr', 'tee'], why: 'Filtrer une sortie et garder une trace dans un fichier.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Sur un serveur, rien ne revient de la corbeille : lire une commande trouvée en ligne avant de la coller.' },
      { moduleId: 'variables', lessons: ['path-variable', 'shell-config', 'scripts', 'cron'], why: 'Configurer l’environnement et automatiser les premières tâches.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles', 'arguments', 'lire-une-liste', 'mission-scripts'], why: 'Le quotidien du métier : un script qui refuse une mauvaise demande, traite toute une liste et rend un code que les autres outils lisent.' },
      { moduleId: 'donnees', lessons: ['remplacer', 'colonnes', 'calculer'], why: 'Corriger une configuration en une ligne, puis tirer un chiffre d’un long rapport.' },
      { moduleId: 'personnaliser', lessons: ['raccourcis', 'invite', 'themes'], why: 'Raccourcir ce qu’on tape toute la journée, et toujours voir sur quelle machine on se trouve.' },
      { moduleId: 'reseau', lessons: ['ping', 'curl', 'dns', 'ssh', 'scp'], why: 'Tester une connexion et travailler à distance en SSH.' },
      { moduleId: 'depannage', lessons: ['fiche-du-poste', 'panne-reseau', 'services'], why: 'Prendre l’état d’une machine, suivre une panne réseau et relancer un service avec systemctl.' },
      { moduleId: 'administrer', lessons: ['paquets', 'comptes', 'groupes', 'editeur-nano', 'editeur-vim', 'mission-systeme'], why: 'Le cœur du métier : installer et mettre à jour, ouvrir et fermer des comptes, partager un dossier, corriger un réglage à distance.' },
      { moduleId: 'securite-offensive', lessons: ['durcir-une-machine'], why: 'Fermer ce qui ne sert pas, sans te couper l’accès au serveur.' },
      { moduleId: 'journaux', lessons: ['lire-un-journal', 'connexions', 'force-brute'], why: 'Trouver le service arrêté cette nuit, et qui s’est connecté.' },
      { moduleId: 'securite-reseau', lessons: ['ports-exposes', 'empreinte-serveur', 'pare-feu'], why: 'Vérifier quels ports tes serveurs exposent, et régler le pare-feu sans te bloquer dehors.' },
    ],
    upcoming: [],
    mission: {
      title: 'Le serveur sature',
      pitch: 'Trouver ce qui remplit le disque et quel service s’est arrêté cette nuit.',
    },
    next: [UPSKILL, SADSERVERS, BANDIT],
  },
  {
    slug: 'data',
    title: 'Data et sciences',
    audience: 'Tu analyses des données, en entreprise ou en recherche.',
    intro:
      'Avant Python ou un tableur, le terminal permet d’ouvrir un fichier de plusieurs millions de lignes, de le filtrer et de le résumer en une commande. Ce parcours prépare ce terrain.',
    brief: {
      what: 'Fais les leçons dans l’ordre, puis rejoue les commandes sur une copie d’un de tes fichiers, un export CSV par exemple.',
      when: 'Avant d’apprendre Python ou SQL, ou dès qu’un fichier devient trop gros pour ton tableur. Passe l’épreuve quand tu sais filtrer et compter sans relire la leçon.',
      why: 'Tu sauras vérifier, nettoyer et résumer un fichier en quelques commandes, et recommencer le mois suivant sans tout refaire. Python, SQL et les statistiques s’apprennent ailleurs : les liens en bas de page t’y mènent.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['ls', 'cd'], why: 'Retrouver ses jeux de données.' },
      { moduleId: 'fichiers', lessons: ['mkdir', 'cp', 'arborescence', 'tar', 'zip', 'find'], why: 'Organiser données brutes et résultats, ouvrir et créer des archives.' },
      { moduleId: 'lecture', lessons: ['head-tail', 'grep', 'wc', 'sort', 'uniq', 'cut', 'diff', 'mission-lecture'], why: 'Explorer un fichier énorme, en sortir une colonne, la trier, la compter, et résumer un premier CSV.' },
      { moduleId: 'permissions', lessons: ['chmod'], why: 'Rendre exécutable le script qui rejoue une analyse.' },
      { moduleId: 'redirection', lessons: ['redirection-sortie', 'pipes'], why: 'Enchaîner filtre, tri et comptage avec des pipes.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Vérifier le chiffre ou la commande d’une IA à la source, et garder tes données de départ intactes.' },
      { moduleId: 'variables', lessons: ['scripts'], why: 'Préparer les premiers scripts qui rejouent une analyse.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles', 'arguments', 'lire-une-liste'], why: 'Rejouer la même analyse sur un nouveau fichier, ou sur cent, sans la retaper.' },
      { moduleId: 'donnees', lessons: ['remplacer', 'colonnes', 'calculer', 'mission-donnees', 'python'], why: 'Le cœur du métier sans tableur : nettoyer, filtrer, additionner, livrer un rapport juste, puis réparer un premier programme Python.' },
    ],
    upcoming: ['Données en CSV : aller plus loin'],
    mission: {
      title: 'Le rapport du lundi',
      pitch: 'Résumer un fichier CSV de ventes fictives en quelques commandes.',
    },
    next: [
      {
        label: 'Data Science at the Command Line',
        url: 'https://datascienceatthecommandline.com/',
        note: 'Le livre de référence, lisible gratuitement en ligne (en anglais).',
      },
      {
        label: 'Cours de Python de Fuchs et Poulain',
        url: 'https://python.sdv.u-pariscite.fr/',
        note: 'Un cours complet en français, des premières lignes jusqu’à pandas.',
      },
      {
        label: 'SQL.sh',
        url: 'https://sql.sh/',
        note: 'Les commandes SQL expliquées en français, avec des exercices.',
      },
      {
        label: 'SQLBolt',
        url: 'https://sqlbolt.com/',
        note: 'Des exercices SQL à faire dans le navigateur (en anglais).',
      },
    ],
  },
  {
    slug: 'cybersecurite',
    title: 'Cybersécurité (défensive)',
    audience: 'Tu veux protéger des systèmes et comprendre ce qui s’y passe.',
    intro:
      'La sécurité commence par savoir lire un système : qui a accès à quoi, ce qui tourne, qui s’est connecté. Ce parcours pose ces bases. Les outils d’attaque ne sont pas simulés ici : on te renvoie vers des plateformes faites pour ça.',
    brief: {
      what: 'Fais les leçons dans l’ordre, sous Linux si tu peux : les épreuves de ce métier se passent sous Linux. À chaque commande, demande-toi ce qu’elle t’apprend sur la machine.',
      when: 'Avant les plateformes de défis, qui supposent que tu sais déjà te servir du terminal. Passe l’épreuve à la fin de chaque niveau.',
      why: 'Pour repérer une intrusion, il faut d’abord savoir à quoi ressemble un système normal. C’est une base solide en défense, pas une formation complète : continue ensuite sur les labos indiqués en bas de page.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['ls-la', 'cd'], why: 'Se déplacer vite dans un système inconnu.' },
      { moduleId: 'fichiers', lessons: ['find'], why: 'Retrouver une sauvegarde oubliée ou un fichier anormalement gros.' },
      { moduleId: 'lecture', lessons: ['grep', 'head-tail', 'sort', 'uniq'], why: 'Fouiller des journaux et compter ce qui revient le plus.' },
      { moduleId: 'permissions', lessons: ['comprendre-permissions', 'chmod', 'droits-dossiers', 'sudo', 'suid-sgid-sticky', 'security-permissions'], why: 'Repérer un fichier trop ouvert et savoir qui peut devenir administrateur.' },
      { moduleId: 'processus', lessons: ['ps', 'kill'], why: 'Identifier un processus qui n’a rien à faire là.' },
      { moduleId: 'redirection', lessons: ['pipes', 'stderr'], why: 'Isoler les lignes suspectes d’un long journal.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Reconnaître le faux « prouvez que vous êtes humain », qui fait coller une commande piégée.' },
      { moduleId: 'variables', lessons: ['shell-history'], why: 'Relire ce que des commandes ont laissé derrière elles, mots de passe compris.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles', 'arguments', 'lire-une-liste'], why: 'Automatiser un contrôle, et comprendre ce que fait un script trouvé sur une machine.' },
      { moduleId: 'donnees', lessons: ['colonnes', 'calculer'], why: 'Garder les colonnes utiles d’un export, et compter par adresse ou par compte.' },
      { moduleId: 'reseau', lessons: ['dns', 'ssh'], why: 'Comprendre les connexions et les clés SSH.' },
      { moduleId: 'securite-offensive', lessons: ['reconnaissance', 'chasse-aux-secrets', 'encoder-hacher-chiffrer', 'elevation-privileges', 'durcir-une-machine', 'mission-atelier-soir'], why: 'Voir une machine avec les yeux d’un attaquant, puis fermer ce qu’il aurait trouvé. La dernière mission laisse des traces : tu les retrouveras juste après.' },
      { moduleId: 'journaux', lessons: ['lire-un-journal', 'connexions', 'force-brute', 'journal-web', 'mission-enquete', 'mission-atelier-matin'], why: 'Le cœur du métier : lire les journaux, repérer l’intrusion, reconstituer les faits, sceller les preuves, puis réparer.' },
      { moduleId: 'securite-reseau', lessons: ['adresses-reseau', 'ports-exposes', 'dns-domaines-trompeurs', 'empreinte-serveur', 'pare-feu', 'mission-reseau', 'pc-pirate'], why: 'Savoir ce que ta machine montre au réseau, vérifier à qui tu parles et fermer le reste. Puis reprendre la main sur un PC piraté.' },
    ],
    upcoming: ['Hygiène et sécurité du poste'],
    mission: {
      title: 'Qui s’est connecté cette nuit ?',
      pitch: 'Repérer des tentatives de connexion suspectes dans un journal fictif.',
    },
    next: [
      BANDIT,
      {
        label: 'picoCTF',
        url: 'https://picoctf.org/resources.html',
        note: 'Des défis de l’université Carnegie Mellon, pensés pour les élèves.',
      },
    ],
  },
  {
    slug: 'hacking-ethique',
    title: 'Hacking éthique (test d’intrusion)',
    audience: 'Tu veux apprendre à attaquer un système pour mieux le défendre.',
    intro:
      'Un testeur d’intrusion entre dans un système avec l’accord écrit de son propriétaire, trouve les failles avant les pirates, puis explique comment les fermer. Tout se joue dans le terminal : fouiller, trouver ce qui est caché, repérer un droit trop large ou un secret oublié. Ici, tout se passe sur des serveurs fictifs, et chaque faille trouvée doit aussi être réparée.',
    brief: {
      what: 'Lis d’abord la charte, juste en dessous. Fais ensuite les leçons dans l’ordre, sous Linux si tu peux : les épreuves de ce métier se passent sous Linux.',
      when: 'Avant les labos comme Root-Me ou TryHackMe. Garde le module de test d’intrusion pour la suite : il se sert de tout ce que tu apprends avant lui.',
      why: 'Trouver une faille ne suffit pas : il faut savoir la prouver, la corriger et l’expliquer. Pour en faire un métier, ajoute les labos en bas de page et une certification reconnue.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['ls-la', 'cd'], why: 'Voir les fichiers cachés, premier réflexe de toute reconnaissance.' },
      { moduleId: 'fichiers', lessons: ['find'], why: 'Retrouver en une commande ce qui traîne : un .env, une clé, une sauvegarde.' },
      { moduleId: 'lecture', lessons: ['cat', 'grep', 'sort', 'uniq'], why: 'Fouiller fichiers et journaux à la recherche d’un indice, puis trier ce qui en sort.' },
      { moduleId: 'permissions', lessons: ['comprendre-permissions', 'security-permissions', 'sudo', 'suid-sgid-sticky'], why: 'Un droit trop large est la porte d’entrée classique, un programme SUID root le raccourci vers le sommet, et sudo la clé du coffre.' },
      { moduleId: 'processus', lessons: ['ps'], why: 'Voir ce qui tourne, et sous quel compte.' },
      { moduleId: 'redirection', lessons: ['pipes', 'redirection-sortie'], why: 'Trier un gros volume de données et garder ton butin dans un fichier.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Lire un script trouvé en ligne avant de le lancer : il peut viser ta propre machine.' },
      { moduleId: 'variables', lessons: ['shell-history', 'dotenv', 'cron'], why: 'Les secrets laissés dans l’historique du shell ou un fichier .env, et la liste des tâches planifiées, qu’un attaquant lit toujours.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles', 'arguments', 'lire-une-liste'], why: 'Lire le script d’un autre pour y trouver l’erreur, et répéter une vérification sans la retaper.' },
      { moduleId: 'reseau', lessons: ['ssh', 'curl'], why: 'Comprendre les clés SSH et interroger un serveur web.' },
      { moduleId: 'git', lessons: ['git-add-commit', 'git-status-log', 'git-diff-gitignore', 'git-history'], why: 'Retrouver un mot de passe oublié dans l’historique d’un dépôt.' },
      { moduleId: 'securite-offensive', lessons: ['methode-pentest', 'reconnaissance', 'chasse-aux-secrets', 'encoder-hacher-chiffrer', 'elevation-privileges', 'web-ligne-de-commande', 'durcir-une-machine', 'rapport-pentest', 'mission-atelier-soir'], why: 'Un test complet, du mandat au rapport : reconnaissance, mots de passe oubliés, élévation de privilèges, site web, durcissement. Puis une mission sans commande donnée.' },
      { moduleId: 'journaux', lessons: ['lire-un-journal', 'connexions', 'force-brute', 'journal-web', 'mission-enquete', 'mission-atelier-matin'], why: 'Voir l’attaque depuis l’autre côté : les traces que tu laisses, et comment un défenseur te retrouve. La même affaire, le lendemain matin.' },
      { moduleId: 'securite-reseau', lessons: ['adresses-reseau', 'ports-exposes', 'dns-domaines-trompeurs', 'empreinte-serveur', 'pare-feu', 'mission-reseau', 'pc-pirate'], why: 'Lire une machine depuis le réseau, démasquer un faux expéditeur ou un faux serveur, puis refermer les portes. Et vivre un piratage du côté de la victime.' },
    ],
    upcoming: [],
    mission: {
      title: 'Le serveur de la PME',
      pitch: 'Avec l’autorisation écrite du client, capturer les drapeaux de son serveur, réparer chaque faille, puis rédiger le rapport.',
    },
    next: [
      BANDIT,
      {
        label: 'Root-Me',
        url: 'https://www.root-me.org/',
        note: 'Des centaines de défis classés par thème, en français et gratuits.',
      },
      {
        label: 'TryHackMe',
        url: 'https://tryhackme.com/',
        note: 'Des salles guidées et des parcours vers le métier, avec de vraies machines à attaquer.',
      },
      {
        label: 'PortSwigger Web Security Academy',
        url: 'https://portswigger.net/web-security',
        note: 'La référence gratuite pour les failles des sites web, avec des labos.',
      },
    ],
    charter: {
      title: 'La charte, avant la première commande',
      points: [
        'Entrer dans un système sans l’autorisation de son propriétaire est un délit, en Belgique comme en France, même « pour voir ».',
        'Un test se fait toujours avec une autorisation écrite et dans le périmètre convenu, ni plus ni moins.',
        'En Belgique, la loi du 26 avril 2024 (NIS2, en vigueur depuis le 18 octobre 2024) protège celui qui découvre une faille de bonne foi, à des conditions strictes : rester proportionné, la signaler à l’organisation et au Centre pour la Cybersécurité Belgique dans les 24 heures, puis en détail dans les 72 heures, et ne pas la rendre publique sans l’accord de ce Centre. Certains systèmes (police, renseignement, justice) exigent un accord avant tout test.',
        'Ici, tout se passe sur des serveurs fictifs, dans le simulateur. Pour t’exercer sur de vraies machines, utilise les plateformes prévues pour ça (voir « Et ensuite »).',
      ],
    },
  },
  {
    slug: 'support-informatique',
    title: 'Support informatique',
    audience: 'Tu dépannes des postes et tu aides les utilisateurs au quotidien.',
    intro:
      'Au support, le terminal va plus vite que dix fenêtres de paramètres : retrouver un fichier, voir ce qui ralentit un poste, tester la connexion. Ce parcours fonctionne aussi bien sous Windows (PowerShell) que sous Linux et macOS.',
    brief: {
      what: 'Choisis d’abord le système des postes que tu dépannes, Windows par exemple, puis fais les leçons dans l’ordre.',
      when: 'Une leçon entre deux tickets, ou avant de commencer en support. Quand tu sais refaire un geste sans relire la leçon, essaie-le sur ton propre poste, puis passe l’épreuve du niveau.',
      why: 'Tu trouves plus vite d’où vient la panne, et tu gardes une trace à joindre au ticket. Le contact avec les utilisateurs, lui, s’apprend sur le terrain.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['orientation', 'pwd', 'ls', 'command-anatomy', 'cd'], why: 'Prendre en main un poste inconnu et retrouver un fichier égaré.' },
      { moduleId: 'fichiers', lessons: ['cp', 'mv', 'arborescence', 'espace-disque', 'zip', 'find'], why: 'Copier, restaurer, ranger et faire de la place sans casser.' },
      { moduleId: 'lecture', lessons: ['cat', 'grep', 'diff'], why: 'Lire un fichier de configuration ou un journal, et trouver ce qui a changé.' },
      { moduleId: 'permissions', lessons: ['chmod', 'sudo'], why: 'Savoir quand une action demande les droits administrateur, et quand s’en passer.' },
      { moduleId: 'processus', lessons: ['ps', 'kill', 'top'], why: 'Trouver le programme qui fait ramer le poste.' },
      { moduleId: 'redirection', lessons: ['redirection-sortie'], why: 'Garder le résultat d’un diagnostic dans un fichier à joindre au ticket.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Expliquer à un collègue pourquoi il ne faut pas coller cette ligne, et vérifier celles que tu lances chez lui.' },
      { moduleId: 'variables', lessons: ['scripts'], why: 'Écrire et lancer un premier script, avant de lui faire répéter des gestes.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles', 'arguments'], why: 'Refaire le même contrôle sur chaque poste avec un script, au lieu de dix clics.' },
      { moduleId: 'donnees', lessons: ['colonnes'], why: 'Lire l’inventaire exporté par un autre logiciel, et n’en garder que les postes concernés.' },
      { moduleId: 'reseau', lessons: ['ping', 'dns'], why: 'Tester la connexion avant d’accuser la box.' },
      { moduleId: 'depannage', lessons: ['fiche-du-poste', 'panne-reseau', 'services', 'mission-poste'], why: 'Le cœur du métier : dresser la fiche d’un poste, suivre une panne réseau, relancer un service, puis dépanner seul et rendre compte.' },
      { moduleId: 'administrer', lessons: ['paquets', 'comptes'], why: 'Préparer un poste pour une arrivée : les logiciels d’une commande, et un compte à son nom.' },
      { moduleId: 'journaux', lessons: ['lire-un-journal'], why: 'Lire les derniers événements d’un poste pour savoir pourquoi un service est tombé.' },
    ],
    upcoming: [],
    mission: {
      title: 'Le PC de la compta rame',
      pitch: 'Diagnostiquer un poste fictif : disque, processus, réseau.',
    },
    next: [POWERSHELL_101],
  },
  {
    slug: 'creatifs-bureautique',
    title: 'Créatifs et bureautique',
    audience: 'Photographe, vidéaste, assistant·e : tu manipules beaucoup de fichiers.',
    intro:
      'Renommer des centaines de photos, trier des dossiers, ranger par type de fichier : le terminal fait en une commande ce qui prend une heure à la souris. On commence par les gestes de base, puis on les fait répéter à l’ordinateur. Pas besoin d’être développeur.',
    brief: {
      what: 'Fais les leçons dans l’ordre, puis essaie sur une copie d’un de tes dossiers, jamais sur tes seuls originaux.',
      when: 'Quand tu te surprends à refaire vingt fois le même geste à la souris. Une leçon à la fois suffit, tu n’as rien à préparer.',
      why: 'Tu gagnes du temps sur ce qui se répète : renommer, trier, ranger. Ce n’est pas un nouveau métier, c’est un outil de plus dans le tien.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['ls', 'cd'], why: 'Se déplacer dans ses dossiers sans l’explorateur.' },
      { moduleId: 'fichiers', lessons: ['mkdir', 'cp', 'mv', 'rm', 'arborescence', 'espace-disque', 'zip', 'find', 'mission-fichiers'], why: 'Copier, renommer, retrouver et ranger ses fichiers, puis les livrer dans une archive propre.' },
      { moduleId: 'lecture', lessons: ['cat', 'wc', 'sort'], why: 'Vérifier le contenu d’un fichier texte, puis trier une liste et ses doublons.' },
      { moduleId: 'permissions', lessons: ['chmod'], why: 'Autoriser l’exécution d’un script avant de le lancer.' },
      { moduleId: 'redirection', lessons: ['redirection-sortie', 'pipes'], why: 'Créer une liste de fichiers et la garder.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Voir quels fichiers une commande va toucher, avant qu’elle ne touche à tes originaux.' },
      { moduleId: 'variables', lessons: ['scripts'], why: 'Écrire et lancer un premier script, avant de lui faire répéter des gestes.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles', 'arguments', 'renommer'], why: 'Copier ou renommer deux cents photos d’un coup, après un essai à blanc.' },
      { moduleId: 'donnees', lessons: ['remplacer', 'colonnes', 'calculer'], why: 'Corriger une liste de clients, en sortir deux colonnes et faire un total, sans ouvrir de tableur.' },
    ],
    upcoming: [],
    mission: {
      title: '200 photos à renommer avant midi',
      pitch: 'Renommer et ranger un dossier de photos fictives en quelques commandes.',
    },
    next: [
      {
        label: 'Documentation de FFmpeg',
        url: 'https://ffmpeg.org/ffmpeg.html',
        note: 'L’outil de référence pour convertir audio et vidéo en ligne de commande.',
      },
    ],
  },
  {
    slug: 'enseignants-etudiants',
    title: 'Débuter ses études en informatique',
    audience: 'Tu commences des études ou une formation en informatique, et le terminal est nouveau pour toi.',
    intro:
      'Tu apprends ici les gestes d’un premier cours de terminal, sous Linux, macOS ou Windows. À la fin, tu sais ranger et retrouver des fichiers au clavier, lire des droits d’accès, enchaîner des commandes et écrire un premier script.',
    brief: {
      what: 'Ouvre la première leçon, lis la théorie, puis fais l’exercice dans le terminal de la page. Rien ne peut abîmer ton ordinateur.',
      when: 'Une leçon à la fois, dans l’ordre, avant la rentrée ou pendant tes cours. Quand les leçons te semblent faciles, passe l’épreuve du niveau.',
      why: 'Le jour du TP, tu écoutes le cours au lieu de chercher où taper. Et l’épreuve te montre ce que tu sais faire sans qu’on te donne les commandes.',
    },
    steps: [
      { moduleId: 'navigation', lessons: ['orientation', 'pwd', 'ls', 'command-anatomy', 'cd'], why: 'Le premier contact, sans peur de casser quelque chose.' },
      { moduleId: 'fichiers', lessons: ['mkdir', 'touch', 'cp', 'mv', 'rm', 'find', 'mission-fichiers'], why: 'Les gestes de base, répétés jusqu’à devenir des réflexes.' },
      { moduleId: 'lecture', lessons: ['cat', 'grep', 'sort'], why: 'Lire un fichier, y chercher un mot et trier une liste.' },
      { moduleId: 'permissions', lessons: ['comprendre-permissions', 'chmod'], why: 'Comprendre les droits, notion qui revient dans tous les cours.' },
      { moduleId: 'processus', lessons: ['ps'], why: 'Voir ce que fait vraiment un ordinateur.' },
      { moduleId: 'redirection', lessons: ['pipes'], why: 'L’idée des pipes, au cœur de la philosophie Unix.' },
      { moduleId: 'verifier', lessons: ['effacer-large', 'ecraser', 'commande-a-coller', 'ia-dev-capacites', 'ia-dev-limites', 'ia-dev-valider'], why: 'Te servir d’une IA pour apprendre, sans la croire sur parole.' },
      { moduleId: 'variables', lessons: ['scripts'], why: 'Passer d’une commande tapée à un premier programme.' },
      { moduleId: 'scripts', lessons: ['conditions', 'boucles'], why: 'Le choix et la répétition, les deux idées au cœur de tout cours de programmation.' },
    ],
    upcoming: ['Défi de la semaine pour les classes'],
    mission: {
      title: 'Une mission par semaine',
      pitch: 'Un défi court, le même pour toute la classe, sans indice.',
    },
    next: [BANDIT],
  },
];

export function findCareerPath(slug: string): CareerPath | undefined {
  return CAREER_PATHS.find((p) => p.slug === slug);
}
