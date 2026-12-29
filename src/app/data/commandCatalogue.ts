import type { CategoryMeta, EnrichedCommand, EnvironmentId, OfficialDoc } from '../types/curriculum';
import { COMMAND_EXAMPLES, NOT_SIMULATED } from './commandExamples';

/** A command as written below; examples, simulation status and docs are merged in afterwards. */
type BaseCommand = Omit<EnrichedCommand, 'examples' | 'notSimulatedOn' | 'officialDocs'>;
type BaseCategory = Omit<CategoryMeta, 'commands'> & { commands: BaseCommand[] };

/**
 * Structured command catalogue for Terminal Learning.
 *
 * Source: terminal-learning-catalogue-commandes-v2.json
 * Each category contains enriched commands with multi-environment
 * variants, prerequisites, unlocking logic, and exercise ideas.
 *
 * Categories map 1:1 to curriculum modules via their `id`.
 */
const baseCatalogue: BaseCategory[] = [
  // ─── LEVEL 1 — FUNDAMENTALS ───────────────────────────────

  {
    id: 'navigation',
    label: 'Navigation',
    level: 1,
    prerequisites: [],
    unlocks: ['fichiers', 'lecture', 'search'],
    exerciseIdeas: [
      'Se déplacer dans une arborescence simple',
      'Revenir au dossier parent',
      'Lister les fichiers cachés',
      'Aller au dossier personnel',
    ],
    commands: [
      {
        id: 'pwd',
        name: 'pwd',
        category: 'navigation',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-Location', shell: 'PowerShell' },
          { environment: 'windows', command: 'cd', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'pwd',
        summary: 'Afficher le dossier courant',
        commonErrors: [],
      },
      {
        id: 'ls',
        name: 'ls',
        category: 'navigation',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-ChildItem', shell: 'PowerShell' },
          { environment: 'windows', command: 'dir', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'ls [options] [chemin]',
        summary: "Lister le contenu d'un dossier",
        commonErrors: [
          "Confondre ls et dir selon l'environnement",
          "Taper ls -la dans PowerShell : ce paramètre n'existe pas, Get-ChildItem -Force affiche les éléments cachés",
        ],
      },
      {
        id: 'cd',
        name: 'cd',
        category: 'navigation',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'cd chemin',
        summary: 'Changer de dossier',
        commonErrors: ['Chemin relatif/absolu incorrect'],
      },
      {
        id: 'clear_cls',
        name: 'clear / cls',
        category: 'navigation',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'clear' },
          { environment: 'macos', command: 'clear' },
          { environment: 'windows', command: 'cls' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'clear | cls',
        summary: 'Nettoyer le terminal',
        commonErrors: [],
      },
      {
        id: 'tree',
        name: 'tree',
        category: 'navigation',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'tree /F', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'tree [-L niveau] [-a] [-d] [chemin]',
        summary: "Afficher l'arborescence des répertoires",
        commonErrors: [
          'tree non préinstallé sur certaines distributions Linux (apt install tree) ni sur macOS (brew install tree)',
        ],
      },
    ],
  },

  {
    id: 'fichiers',
    label: 'Fichiers & Dossiers',
    level: 1,
    prerequisites: ['navigation'],
    unlocks: ['permissions', 'git', 'docker'],
    exerciseIdeas: [
      'Créer une structure de projet',
      'Déplacer un fichier dans le bon dossier',
      'Renommer plusieurs fichiers',
      'Supprimer un fichier avec confirmation',
    ],
    commands: [
      {
        id: 'mkdir',
        name: 'mkdir',
        category: 'fichiers',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'mkdir dossier',
        summary: 'Créer un dossier',
        commonErrors: [],
      },
      {
        id: 'touch',
        name: 'touch',
        category: 'fichiers',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'New-Item fichier.txt -ItemType File', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'touch fichier.txt',
        summary: 'Créer un fichier vide',
        commonErrors: [],
      },
      {
        id: 'cp',
        name: 'cp / Copy-Item / copy',
        category: 'fichiers',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'cp source dest' },
          { environment: 'macos', command: 'cp source dest' },
          { environment: 'windows', command: 'Copy-Item source dest', shell: 'PowerShell' },
          { environment: 'windows', command: 'copy source dest', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'cp source destination',
        summary: 'Copier un fichier ou dossier',
        commonErrors: ['Oublier -r pour un dossier sous Unix'],
      },
      {
        id: 'mv',
        name: 'mv / Move-Item / move / ren',
        category: 'fichiers',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'mv source dest' },
          { environment: 'macos', command: 'mv source dest' },
          { environment: 'windows', command: 'Move-Item source dest', shell: 'PowerShell' },
          { environment: 'windows', command: 'move source dest', shell: 'CMD' },
          { environment: 'windows', command: 'ren ancien nouveau', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'mv source destination',
        summary: 'Déplacer ou renommer',
        commonErrors: [],
      },
      {
        id: 'rm',
        name: 'rm / Remove-Item / del',
        category: 'fichiers',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'rm fichier.txt' },
          { environment: 'macos', command: 'rm fichier.txt' },
          { environment: 'windows', command: 'Remove-Item fichier.txt', shell: 'PowerShell' },
          { environment: 'windows', command: 'del fichier.txt', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'rm fichier.txt',
        summary: 'Supprimer un fichier',
        commonErrors: [
          'Confondre suppression fichier et dossier',
          'Utiliser rm -rf sans comprendre',
          "Taper rm -rf dans PowerShell : rm y est Remove-Item, qui ne connaît pas -rf. Écrire Remove-Item dossier -Recurse",
        ],
      },
      {
        id: 'rmdir',
        name: 'rmdir',
        category: 'fichiers',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'rmdir dossier', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'rmdir dossier',
        summary: 'Supprimer un dossier vide',
        commonErrors: [
          "S'étonner de « Directory not empty » : rmdir ne supprime que les dossiers vides. Vider le dossier d'abord, ou utiliser rm -r en relisant la commande.",
        ],
      },
      {
        id: 'nano',
        name: 'nano / edit',
        category: 'fichiers',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'edit notes.txt', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'nano [+ligne] fichier',
        summary: 'Modifier un fichier sans quitter le terminal',
        commonErrors: [
          'Chercher la touche ^ : dans la barre du bas, ^X veut dire Ctrl et X.',
          'Oublier sudo devant un fichier du système : nano l’ouvre, mais refuse d’enregistrer.',
          'macOS : nano y lance pico, un éditeur très proche. brew install nano donne le vrai.',
        ],
      },
      {
        id: 'vim',
        name: 'vim',
        category: 'fichiers',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'winget install vim.vim', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'vim [+ligne] fichier',
        summary: 'L’éditeur présent sur presque tous les serveurs',
        commonErrors: [
          'Taper du texte dès l’ouverture : vim attend des commandes. Appuie d’abord sur i pour écrire.',
          'Ne pas savoir sortir : Échap, puis :wq pour enregistrer et quitter, ou :q! pour tout abandonner.',
          'E45 readonly : le fichier appartient au système. Quitte avec :q!, puis rouvre-le avec sudo.',
        ],
      },
    ],
  },

  {
    id: 'lecture',
    label: 'Lecture de fichiers',
    level: 1,
    prerequisites: ['navigation', 'fichiers'],
    unlocks: ['search', 'logs', 'ssh_vps'],
    exerciseIdeas: [
      'Lire un fichier long sans tout imprimer',
      "Afficher le début d'un log",
      'Suivre un log en direct',
    ],
    commands: [
      {
        id: 'cat',
        name: 'cat / Get-Content / type',
        category: 'lecture',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'cat fichier.txt' },
          { environment: 'macos', command: 'cat fichier.txt' },
          { environment: 'windows', command: 'Get-Content fichier.txt', shell: 'PowerShell' },
          { environment: 'windows', command: 'type fichier.txt', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'cat fichier.txt',
        summary: "Afficher le contenu d'un fichier",
        commonErrors: [],
      },
      {
        id: 'less_more',
        name: 'less / more',
        category: 'lecture',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'less fichier.txt' },
          { environment: 'macos', command: 'less fichier.txt' },
          { environment: 'windows', command: 'more fichier.txt', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'less fichier.txt',
        summary: 'Lire un fichier page par page',
        commonErrors: [
          "Croire le terminal bloqué quand l'écran finit par (END) ou deux points : c'est less qui attend une touche. q pour quitter.",
          'Ouvrir un fichier qui n\'est pas du texte (une photo, un programme) : less demande s\'il doit continuer (may be a binary file). n pour refuser, puis ouvrir le fichier avec le bon programme.',
        ],
      },
      {
        id: 'head_tail',
        name: 'head / tail',
        category: 'lecture',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-Content fichier.txt -TotalCount 10', shell: 'PowerShell' },
          { environment: 'windows', command: 'Get-Content fichier.txt -Tail 10', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'head -n 10 fichier.txt | tail -n 10 fichier.txt',
        summary: "Voir le début ou la fin d'un fichier",
        commonErrors: [],
      },
      {
        id: 'base64',
        name: 'base64',
        category: 'lecture',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'base64 -d fichier.txt' },
          { environment: 'macos', command: 'base64 -d -i fichier.txt' },
        ],
        compatibility: ['linux', 'macos'],
        syntax: 'base64 [-d] [fichier]',
        summary: 'Encoder ou décoder du texte en base64',
        commonErrors: [
          'Croire que base64 cache un secret : c’est un encodage, pas un chiffrement. N’importe qui le décode avec -d.',
          'macOS : la version d’Apple lit un fichier avec -i (base64 -d -i fichier.txt). Ce terminal montre la version GNU de Linux, où -i veut dire autre chose.',
          'Windows : pas de base64 dans PowerShell, on passe par [Convert]::FromBase64String.',
        ],
      },
      {
        id: 'sha256sum',
        name: 'sha256sum',
        category: 'lecture',
        level: 2,
        recommendedFor: ['linux'],
        variants: [
          { environment: 'linux', command: 'sha256sum fichier.txt' },
        ],
        compatibility: ['linux'],
        syntax: 'sha256sum [-c] fichier...',
        summary: 'Calculer l’empreinte SHA-256 d’un fichier',
        commonErrors: [
          'Confondre empreinte et chiffrement : une empreinte ne se « déchiffre » pas, elle sert à vérifier qu’un fichier n’a pas changé.',
          'macOS : shasum -a 256 fichier.txt ; Windows : Get-FileHash fichier.txt. Les trois formes sont simulées ici.',
        ],
      },
      {
        id: 'strings',
        name: 'strings',
        category: 'lecture',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'strings programme' },
          { environment: 'macos', command: 'strings programme' },
        ],
        compatibility: ['linux', 'macos'],
        syntax: 'strings [-n longueur] fichier',
        summary: 'Afficher le texte lisible caché dans un fichier binaire',
        commonErrors: [
          'Lancer cat sur un programme : l’écran se remplit de signes illisibles. strings ne montre que les suites d’au moins 4 caractères lisibles.',
          'Oublier les accents : strings coupe le texte à chaque lettre accentuée.',
        ],
      },
      {
        id: 'xxd',
        name: 'xxd / Format-Hex',
        category: 'lecture',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'xxd fichier' },
          { environment: 'macos', command: 'xxd fichier' },
          { environment: 'windows', command: 'Format-Hex fichier', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'xxd [-l octets] [-p] [-r] fichier',
        summary: 'Afficher les octets d’un fichier en hexadécimal',
        commonErrors: [
          'Se fier à l’extension : ce sont les premiers octets qui disent le vrai type d’un fichier (89 50 4E 47 pour une image PNG, 4D 5A pour un programme Windows).',
        ],
      },
    ],
  },

  // Phase 5 planned module — present in catalogue (CommandReference page) but not yet in curriculum.ts
  {
    id: 'search',
    label: 'Recherche & Inspection',
    level: 1,
    prerequisites: ['lecture'],
    unlocks: ['logs', 'processes', 'network'],
    exerciseIdeas: [
      'Trouver un fichier .txt',
      'Rechercher un mot dans plusieurs fichiers',
      "Compter les lignes d'un fichier",
    ],
    commands: [
      {
        id: 'grep',
        name: 'grep / Select-String',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'grep motif fichier.txt' },
          { environment: 'macos', command: 'grep motif fichier.txt' },
          { environment: 'windows', command: 'Select-String -Pattern motif -Path fichier.txt', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'grep motif fichier.txt',
        summary: 'Chercher un motif dans un fichier',
        commonErrors: ['Motif non cité', 'Mauvais chemin'],
      },
      {
        id: 'find',
        name: 'find / where',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: "find . -name '*.txt'" },
          { environment: 'macos', command: "find . -name '*.txt'" },
          { environment: 'windows', command: 'Get-ChildItem -Recurse -Filter *.txt', shell: 'PowerShell' },
          { environment: 'windows', command: 'where.exe nomcommande', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'find [dossier...] [tests] [actions]',
        summary: 'Trouver des fichiers ou commandes',
        commonErrors: [
          "Oublier les guillemets autour du motif : sans eux, le shell remplace *.txt par les fichiers du dossier courant avant que find le voie. Écrire find . -name \"*.txt\".",
          'Sur macOS, find exige un dossier de départ : find . -name "*.txt", et non find -name "*.txt".',
          "Taper find dans PowerShell : c'est find.exe, l'outil de recherche de texte de Windows. Pour chercher des fichiers : Get-ChildItem -Recurse -Filter *.txt.",
          "Compter sur l'ordre des résultats : find les donne dans l'ordre du disque, qui change d'une machine à l'autre. Ajouter | sort pour un ordre stable.",
        ],
      },
      {
        id: 'xargs',
        name: 'xargs',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-ChildItem -Recurse -Filter *.md | ForEach-Object { Get-Content $_ }', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'commande | xargs [options] commande [arguments]',
        summary: "Lancer une commande avec les lignes reçues d'un pipe",
        commonErrors: [
          'Passer des noms de fichiers qui contiennent des espaces : xargs coupe sur les espaces. Utiliser find … -exec commande {} + à la place.',
        ],
      },
      {
        id: 'diff',
        name: 'diff',
        category: 'search',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Compare-Object (Get-Content a.txt) (Get-Content b.txt)', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'diff [options] fichier1 fichier2',
        summary: 'Comparer deux fichiers ligne par ligne',
        commonErrors: [
          "Lire 2d1 comme une erreur : c'est une consigne. 2d1 veut dire « supprimer la ligne 2 du premier fichier pour obtenir le second » ; < montre une ligne du premier fichier, > une ligne du second.",
          "Croire que diff a échoué parce que le code de sortie vaut 1 : 0 = identiques, 1 = différents, 2 = vrai problème (fichier introuvable, option inconnue).",
          "Écrire Compare-Object a.txt b.txt dans PowerShell : il compare alors les deux noms, pas le contenu. Écrire Compare-Object (Get-Content a.txt) (Get-Content b.txt).",
        ],
      },
      {
        id: 'wc',
        name: 'wc',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          {
            environment: 'windows',
            command: '(Get-Content fichier.txt | Measure-Object -Line -Word -Character)',
            shell: 'PowerShell',
          },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'wc fichier.txt',
        summary: 'Compter lignes, mots et caractères',
        commonErrors: [],
      },
      {
        id: 'sort',
        name: 'sort',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-Content fichier.txt | Sort-Object', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'sort [options] [fichier...]',
        summary: 'Trier des lignes',
        commonErrors: [
          'Trier des nombres sans -n : sort compare les caractères un à un, donc 10 passe avant 9.',
          "Écrire sort fichier.txt dans PowerShell : sort y est Sort-Object, qui attend des lignes par un pipe. Écrire Get-Content fichier.txt | Sort-Object.",
        ],
      },
      {
        id: 'uniq',
        name: 'uniq',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-Content fichier.txt | Sort-Object | Get-Unique', shell: 'PowerShell' },
          { environment: 'windows', command: 'Get-Content fichier.txt | Group-Object', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'uniq [options] [fichier]',
        summary: 'Fusionner ou compter les lignes répétées',
        commonErrors: [
          "Utiliser uniq sur un fichier non trié : uniq ne fusionne que des lignes voisines. Trier d'abord : sort fichier.txt | uniq.",
        ],
      },
      {
        id: 'cut',
        name: 'cut',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: "Get-Content fichier.csv | ForEach-Object { $_.Split(',')[0] }", shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'cut -d séparateur -f champs [fichier...]',
        summary: 'Garder certaines colonnes de chaque ligne',
        commonErrors: [
          "Oublier -d : sans lui, cut coupe sur la tabulation, pas sur l'espace ni sur la virgule.",
          'Compter les lettres avec -c : GNU cut compte des octets, et une lettre accentuée en occupe deux.',
        ],
      },
      {
        id: 'tr',
        name: 'tr',
        category: 'search',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: "(Get-Content fichier.txt) -replace ';', ','", shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: "commande | tr 'ancien' 'nouveau'",
        summary: 'Remplacer ou supprimer des caractères',
        commonErrors: [
          "Donner un fichier à tr (tr ';' ',' notes.txt) : il ne lit que ce qu'on lui passe. Écrire cat notes.txt | tr ';' ','.",
          "Vouloir changer un mot : tr 'oui' 'non' change chaque o, chaque u et chaque i, où qu'ils soient. Pour un mot, prendre sed.",
        ],
      },
      {
        id: 'sed',
        name: 'sed',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: "(Get-Content fichier.txt) -replace 'ancien', 'nouveau'", shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: "sed 's/ancien/nouveau/g' fichier",
        summary: 'Remplacer ou supprimer du texte dans chaque ligne',
        commonErrors: [
          'Oublier le g final : seul le premier de chaque ligne est remplacé.',
          'Écrire le résultat dans le fichier lu (sed … f > f) : le shell le vide avant la lecture. Utiliser -i.bak.',
          "Taper sed -i sans suffixe sur macOS : il attend une fin de nom pour la copie, même vide (-i '').",
        ],
      },
      {
        id: 'awk',
        name: 'awk',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: "Import-Csv fichier.csv | Select-Object nom, prix", shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: "awk -F séparateur 'condition { action }' fichier",
        summary: 'Choisir des colonnes, filtrer des lignes et calculer',
        commonErrors: [
          'Oublier la ligne de titre : NR > 1 la saute, sinon elle compte comme une ligne de données.',
          "Mettre le programme entre guillemets doubles : le shell remplace $1 avant qu'awk ne le lise.",
          'Lire un CSV dont les valeurs sont entre guillemets : awk coupe aussi à l’intérieur.',
        ],
      },
      {
        id: 'import_csv',
        name: 'Import-Csv / Export-Csv',
        category: 'search',
        level: 1,
        recommendedFor: ['windows'],
        variants: [
          { environment: 'linux', command: "awk -F, '{ print $1 }' fichier.csv" },
          { environment: 'macos', command: "awk -F, '{ print $1 }' fichier.csv" },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'Import-Csv fichier.csv [-Delimiter séparateur]',
        summary: 'Lire un fichier CSV comme un tableau, puis en écrire un',
        commonErrors: [
          'Oublier -Delimiter pour un fichier à points-virgules : tout tient dans une seule colonne.',
          'Comparer un montant sans [int] ou [double] : dans un CSV, tout est du texte.',
          'Enregistrer avec > : le fichier contient le dessin de l’écran, pas un CSV.',
        ],
      },
      {
        id: 'python',
        name: 'python',
        category: 'search',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'python3 fichier.py' },
          { environment: 'macos', command: 'python3 fichier.py' },
          { environment: 'windows', command: 'python fichier.py', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'python3 fichier.py [arguments]',
        summary: 'Lancer un programme Python',
        commonErrors: [
          'Lire le message d’erreur par le début : la dernière ligne dit ce qui ne va pas.',
          'Additionner une case de CSV sans int() : dans un CSV, tout est du texte.',
          'Décaler une ligne sans le vouloir : les espaces du début disent ce qui est dans la boucle.',
        ],
      },
    ],
  },

  {
    id: 'systeme',
    label: 'Système',
    level: 1,
    prerequisites: [],
    unlocks: [],
    exerciseIdeas: [
      'Afficher du texte et des variables',
      'Consulter la date système',
      "Lire l'historique des commandes",
      "Consulter le manuel d'une commande",
    ],
    commands: [
      {
        id: 'echo',
        name: 'echo / Write-Output',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'echo "texte"' },
          { environment: 'macos', command: 'echo "texte"' },
          { environment: 'windows', command: 'Write-Output "texte"', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'echo [texte]',
        summary: "Afficher du texte dans le terminal (supporte l'interpolation $VAR)",
        commonErrors: [
          'Windows : echo fonctionne aussi, mais $HOME devient $env:USERPROFILE',
          'Write-Output écrit dans le pipeline ; Write-Host écrit directement à la console (sans pipeline)',
        ],
      },
      {
        id: 'date',
        name: 'date / Get-Date',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-Date', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'date [+format]',
        summary: "Afficher la date et l'heure courantes",
        commonErrors: [
          'Windows : Get-Date -Format "yyyy-MM-dd HH:mm" pour le formatage',
        ],
      },
      {
        id: 'uname',
        name: 'uname',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'uname -a' },
          { environment: 'macos', command: 'uname -a' },
        ],
        compatibility: ['linux', 'macos'],
        syntax: 'uname [-a]',
        summary: 'Afficher des informations sur le système (noyau, architecture)',
        commonErrors: [
          'Windows : pas de uname natif — utiliser $PSVersionTable.OS ou (Get-ComputerInfo)',
        ],
      },
      {
        id: 'df',
        name: 'df / Get-PSDrive',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'df -h .' },
          { environment: 'macos', command: 'df -h .' },
          { environment: 'windows', command: 'Get-PSDrive C', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'df [-h] [dossier]',
        summary: 'Afficher la place libre sur le disque',
        commonErrors: ['Oublier -h : les tailles s\'affichent alors en blocs, difficiles à lire'],
      },
      {
        id: 'du',
        name: 'du / Measure-Object',
        category: 'systeme',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'du -sh dossier' },
          { environment: 'macos', command: 'du -sh dossier' },
          { environment: 'windows', command: '(Get-ChildItem dossier -Recurse | Measure-Object Length -Sum).Sum / 1MB', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'du [-h] [-s] [dossier]',
        summary: 'Mesurer la place que prend un dossier',
        commonErrors: ['Oublier -s : du affiche alors une ligne par sous-dossier'],
      },
      {
        id: 'uptime',
        name: 'uptime / Get-Uptime',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'Get-Uptime', shell: 'PowerShell 7' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'uptime',
        summary: 'Savoir depuis quand la machine tourne sans redémarrer',
        commonErrors: [
          'Lire la charge comme un pourcentage : 1.00 veut dire qu’un cœur du processeur est occupé en permanence.',
          'Croire que « Arrêter » remet le compteur à zéro sous Windows : avec le démarrage rapide, seul « Redémarrer » le fait.',
          'Get-Uptime n’existe que dans PowerShell 7. Dans Windows PowerShell 5.1, lis (Get-ComputerInfo).OsUptime.',
        ],
      },
      {
        id: 'free',
        name: 'free',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux'],
        variants: [
          { environment: 'macos', command: 'sysctl -n hw.memsize' },
          { environment: 'windows', command: 'Get-ComputerInfo CsTotalPhysicalMemory', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'free [-h]',
        summary: 'Connaître la mémoire de la machine et ce qu’il en reste',
        commonErrors: [
          'S’inquiéter d’une colonne free presque vide : Linux occupe la mémoire libre avec des copies de fichiers. Regarde available.',
          'Oublier -h : les chiffres sont alors en kibioctets.',
          'Lire hw.memsize comme des gigaoctets : macOS et Windows donnent la mémoire en octets.',
        ],
      },
      {
        id: 'getcomputerinfo',
        name: 'Get-ComputerInfo',
        category: 'systeme',
        level: 1,
        recommendedFor: ['windows'],
        variants: [
          { environment: 'windows', command: 'Get-ComputerInfo', shell: 'PowerShell' },
        ],
        compatibility: ['windows'],
        syntax: 'Get-ComputerInfo',
        summary: 'Afficher des informations détaillées sur le système Windows',
        commonErrors: [],
      },
      {
        id: 'history',
        name: 'history / Get-History',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'Get-History', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'history [n]',
        summary: "Afficher l'historique des commandes",
        commonErrors: [],
      },
      {
        id: 'man',
        name: 'man / Get-Help',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-Help commande -Examples', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'man commande',
        summary: "Afficher le manuel détaillé d'une commande",
        commonErrors: [
          'Windows : Get-Help <commande> (et Get-Help -Examples pour des exemples)',
        ],
      },
      {
        id: 'alias',
        name: 'alias / Set-Alias',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Set-Alias -Name nom -Value commande', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: "alias nom='commande'",
        summary: 'Créer un raccourci pour une commande',
        commonErrors: [
          'Temporaire : à mettre dans ~/.bashrc / ~/.zshrc pour la rendre permanente',
        ],
      },
      {
        id: 'open',
        name: 'open',
        category: 'systeme',
        level: 1,
        recommendedFor: ['macos'],
        variants: [
          { environment: 'macos', command: 'open fichier' },
        ],
        compatibility: ['macos'],
        syntax: 'open fichier|dossier|URL',
        summary: "Ouvrir un fichier, dossier ou URL avec l'application par défaut (macOS)",
        commonErrors: ['Linux : équivalent xdg-open · Windows : start'],
      },
      {
        id: 'pbcopy_pbpaste',
        name: 'pbcopy / pbpaste',
        category: 'systeme',
        level: 1,
        recommendedFor: ['macos'],
        variants: [
          { environment: 'macos', command: 'commande | pbcopy' },
        ],
        compatibility: ['macos'],
        syntax: 'commande | pbcopy  /  pbpaste',
        summary: 'Copier vers / coller depuis le presse-papiers système (macOS)',
        commonErrors: ['Linux : xclip ou xsel · Windows : Set-Clipboard / Get-Clipboard'],
      },
      {
        id: 'apt',
        name: 'apt',
        category: 'systeme',
        level: 1,
        recommendedFor: ['linux'],
        variants: [
          { environment: 'macos', command: 'brew install paquet' },
          { environment: 'windows', command: 'winget install paquet', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'apt update|install|upgrade|remove|search [paquet]',
        summary: 'Installer, mettre à jour ou retirer un logiciel',
        commonErrors: [
          'Installer sans avoir lancé apt update : la liste est périmée, le paquet reste introuvable ou trop ancien.',
          'Confondre update et upgrade : le premier rafraîchit la liste, le second installe les nouvelles versions.',
          'Oublier sudo : chercher et lire est permis à tous, installer non.',
        ],
      },
      {
        id: 'brew',
        name: 'brew',
        category: 'systeme',
        level: 1,
        recommendedFor: ['macos'],
        variants: [
          { environment: 'macos', command: 'brew install paquet' },
        ],
        compatibility: ['macos'],
        syntax: 'brew install|update|list [paquet]',
        summary: 'Homebrew — gestionnaire de paquets macOS',
        commonErrors: [
          'Linux : brew fonctionne aussi (brew.sh), mais apt / dnf / pacman sont les gestionnaires natifs',
        ],
      },
      {
        id: 'winget',
        name: 'winget',
        category: 'systeme',
        level: 1,
        recommendedFor: ['windows'],
        variants: [
          { environment: 'windows', command: 'winget install paquet', shell: 'CMD' },
        ],
        compatibility: ['windows'],
        syntax: 'winget install|list [paquet]',
        summary: 'Windows Package Manager — gestionnaire de paquets Windows',
        commonErrors: [],
      },
      {
        id: 'journalctl',
        name: 'journalctl',
        category: 'systeme',
        level: 3,
        recommendedFor: ['linux', 'windows'],
        variants: [
          { environment: 'linux', command: 'journalctl -u ssh' },
          { environment: 'windows', command: 'Get-WinEvent -LogName System -MaxEvents 10', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'windows'],
        syntax: 'journalctl [-u service] [-p niveau] [--since moment] [-n lignes]',
        summary: 'Lire les journaux du système',
        commonErrors: [
          'Oublier sudo : sans lui, tu ne vois que les lignes de tes propres programmes.',
          'Lire tout le journal d’un coup : filtre par service (-u), par gravité (-p err) ou par date (--since "1 hour ago").',
          'macOS n’a pas journalctl : son journal se lit avec log show.',
        ],
      },
    ],
  },

  // ─── LEVEL 2 — DAILY USE ─────────────────────────────────

  {
    id: 'permissions',
    label: 'Permissions & Utilisateurs',
    level: 2,
    prerequisites: ['navigation', 'fichiers', 'lecture'],
    unlocks: ['shell_scripts', 'ssh_vps', 'docker', 'security_basics'],
    exerciseIdeas: [
      'Rendre un script exécutable',
      'Comprendre 755 et 644',
      'Voir qui possède un fichier',
      'Corriger des permissions incorrectes',
    ],
    commands: [
      {
        id: 'chmod',
        name: 'chmod',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'icacls fichier /grant User:F', shell: 'CMD' },
          { environment: 'windows', command: 'Set-Acl', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'chmod mode fichier',
        summary: "Modifier les permissions d'un fichier",
        commonErrors: ['Confondre octal et symbolique', 'Oublier -R pour un dossier'],
      },
      {
        id: 'chown',
        name: 'chown',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'icacls fichier /setowner User', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'chown utilisateur:groupe fichier',
        summary: "Changer le propriétaire d'un fichier",
        commonErrors: ['Oublier sudo', 'Mauvais format utilisateur:groupe'],
      },
      {
        id: 'adduser',
        name: 'adduser / New-LocalUser',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'windows'],
        variants: [
          { environment: 'macos', command: 'sudo sysadminctl -addUser lea -fullName "Lea Petit" -password -' },
          { environment: 'windows', command: 'New-LocalUser lea -FullName "Lea Petit"', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'adduser compte',
        summary: 'Créer un compte sur la machine',
        commonErrors: [
          'Confondre avec useradd : sans option, useradd ne crée ni dossier personnel ni mot de passe.',
          'Partager un compte entre plusieurs personnes : les journaux ne disent plus qui a fait quoi.',
          'Écrire le mot de passe dans la commande : il reste lisible dans l’historique. Laisse la commande le demander.',
        ],
      },
      {
        id: 'usermod',
        name: 'usermod',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'windows'],
        variants: [
          { environment: 'macos', command: 'sudo dseditgroup -o edit -a lea -t user compta' },
          { environment: 'windows', command: 'Add-LocalGroupMember compta lea', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'usermod -aG groupe compte',
        summary: 'Mettre un compte dans un groupe, ou l’en retirer',
        commonErrors: [
          'Écrire -G sans -a : le compte perd tous ses autres groupes, sudo compris. Toujours -aG.',
          'S’étonner que rien ne change : le nouveau groupe compte à la prochaine connexion de la personne.',
          'Ajouter quelqu’un au groupe sudo ou Administrators « pour que ça marche » : il devient maître de la machine.',
        ],
      },
      {
        id: 'passwd',
        name: 'passwd',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Disable-LocalUser lea', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'passwd [-l | -u] [compte]',
        summary: 'Changer un mot de passe, bloquer un compte',
        commonErrors: [
          'Croire que passwd -l ferme tout : une clé SSH ouvre encore la porte. Ajoute sudo usermod -e 1 pour faire expirer le compte.',
          'S’inquiéter de ne rien voir en tapant : le mot de passe ne s’affiche jamais, même en étoiles.',
          'Supprimer le compte de quelqu’un qui part le jour même : bloque-le d’abord, ses fichiers serviront peut-être.',
        ],
      },
      {
        id: 'whoami',
        name: 'whoami',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'whoami',
        summary: "Afficher l'utilisateur courant",
        commonErrors: [],
      },
      {
        id: 'id',
        name: 'id',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'whoami /groups', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'id [utilisateur]',
        summary: "Afficher l'identité et les groupes",
        commonErrors: [],
      },
      {
        id: 'sudo',
        name: 'sudo / Start-Process -Verb RunAs',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'sudo commande' },
          { environment: 'macos', command: 'sudo commande' },
          { environment: 'windows', command: 'Start-Process powershell -Verb RunAs', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'sudo commande [args]',
        summary: 'Exécuter une commande avec les droits administrateur (root)',
        commonErrors: [
          'Windows : pas de sudo natif — relancer le terminal en Administrateur (Start-Process -Verb RunAs)',
        ],
      },
      {
        id: 'umask',
        name: 'umask',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [],
        compatibility: ['linux', 'macos'],
        syntax: 'umask [mode]',
        summary: 'Afficher ou définir le masque de permissions par défaut des nouveaux fichiers',
        commonErrors: [
          "Pas d'équivalent direct sur Windows — les permissions des nouveaux fichiers sont héritées du dossier parent",
        ],
      },
      {
        id: 'getacl',
        name: 'Get-Acl',
        category: 'permissions',
        level: 2,
        recommendedFor: ['windows'],
        variants: [
          { environment: 'windows', command: 'Get-Acl fichier', shell: 'PowerShell' },
        ],
        compatibility: ['windows'],
        syntax: 'Get-Acl fichier',
        summary: "Afficher les permissions (ACL) d'un fichier ou répertoire sous Windows",
        commonErrors: [],
      },
      {
        id: 'who',
        name: 'who / query user',
        category: 'permissions',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'who' },
          { environment: 'macos', command: 'who' },
          { environment: 'windows', command: 'query user', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'who [-H] [-b]',
        summary: 'Voir qui est connecté à la machine en ce moment',
        commonErrors: [
          'Confondre who et whoami : whoami donne ton compte, who liste toutes les sessions ouvertes.',
          'Windows : query user existe sur les éditions Pro et Serveur, pas sur l’édition Famille.',
        ],
      },
      {
        id: 'last',
        name: 'last',
        category: 'permissions',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'last' },
          { environment: 'macos', command: 'last' },
          { environment: 'windows', command: 'Get-WinEvent -FilterHashtable @{ LogName=\'Security\'; Id=4624 }', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'last [-n nombre] [compte]',
        summary: 'Relire l’historique des connexions',
        commonErrors: [
          'Croire que l’absence de trace prouve l’absence d’intrusion : un attaquant devenu root peut effacer ce fichier (/var/log/wtmp).',
          'Windows : le journal Security demande un terminal ouvert en administrateur.',
        ],
      },
    ],
  },

  {
    id: 'processus',
    label: 'Processus & Tâches',
    level: 2,
    prerequisites: ['navigation', 'fichiers', 'lecture'],
    unlocks: ['ssh_vps', 'docker', 'sysadmin'],
    exerciseIdeas: [
      'Lister les processus',
      "Suivre l'activité CPU",
      'Arrêter un processus bloqué',
      "Gérer une tâche en arrière-plan",
    ],
    commands: [
      {
        id: 'ps',
        name: 'ps / tasklist / Get-Process',
        category: 'processus',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'ps aux' },
          { environment: 'macos', command: 'ps aux' },
          { environment: 'windows', command: 'tasklist', shell: 'CMD' },
          { environment: 'windows', command: 'Get-Process', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'ps [options]',
        summary: 'Lister les processus en cours',
        commonErrors: [],
      },
      {
        id: 'kill',
        name: 'kill / taskkill / Stop-Process',
        category: 'processus',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'kill PID' },
          { environment: 'macos', command: 'kill PID' },
          { environment: 'windows', command: 'taskkill /PID 2048', shell: 'CMD' },
          { environment: 'windows', command: 'Stop-Process -Id 2048', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'kill [signal] PID',
        summary: 'Arrêter un processus',
        commonErrors: ['Mauvais PID', 'Oublier sudo pour un processus système'],
      },
      {
        id: 'top_htop',
        name: 'top / htop',
        category: 'processus',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'tasklist', shell: 'CMD' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'top | htop',
        summary: "Monitorer l'activité système en temps réel",
        commonErrors: [],
      },
      {
        id: 'systemctl',
        name: 'systemctl / launchctl / Get-Service',
        category: 'processus',
        level: 2,
        recommendedFor: ['linux', 'windows'],
        variants: [
          { environment: 'macos', command: 'sudo launchctl list' },
          { environment: 'windows', command: 'Get-Service Spooler', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'systemctl action service',
        summary: 'Voir l’état d’un service, le relancer, l’activer au démarrage',
        commonErrors: [
          'Démarrer un service sans l’activer : il ne reviendra pas au prochain démarrage de la machine.',
          'Oublier sudo, ou un PowerShell ouvert en administrateur : lire est permis à tous, agir non.',
          'Relancer sans lire pourquoi il s’est arrêté : la même panne revient le lendemain.',
          'Vouloir démarrer un service Windows désactivé : change d’abord son type de démarrage avec Set-Service.',
        ],
      },
      {
        id: 'jobs',
        name: 'jobs / Get-Job',
        category: 'processus',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Get-Job', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'jobs',
        summary: 'Afficher les tâches en arrière-plan du shell courant',
        commonErrors: [],
      },
      {
        id: 'bg',
        name: 'bg / Start-Job',
        category: 'processus',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Start-Job { script }', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'bg [%n]',
        summary: 'Reprendre une tâche suspendue en arrière-plan (après Ctrl+Z)',
        commonErrors: [],
      },
      {
        id: 'fg',
        name: 'fg / Receive-Job',
        category: 'processus',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Receive-Job -Id n -Wait', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'fg [%n]',
        summary: 'Ramener une tâche en avant-plan',
        commonErrors: [],
      },
    ],
  },

  {
    id: 'redirection',
    label: 'Pipes & Redirections',
    level: 2,
    prerequisites: ['navigation', 'fichiers', 'lecture'],
    unlocks: ['shell_scripts', 'logs_observability'],
    exerciseIdeas: [
      "Rediriger la sortie d'une commande vers un fichier",
      'Chaîner plusieurs commandes',
      'Séparer les erreurs',
      'Produire un petit rapport texte',
    ],
    commands: [
      {
        id: 'redirect_output',
        name: '> et >>',
        category: 'redirection',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'Out-File', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'commande > fichier | commande >> fichier',
        summary: 'Rediriger la sortie vers un fichier',
        commonErrors: ['Confondre > (écrase) et >> (ajoute)'],
      },
      {
        id: 'pipes',
        name: '|',
        category: 'redirection',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'commande1 | commande2',
        summary: 'Chaîner les commandes entre elles',
        commonErrors: ['Confondre | et >'],
      },
      {
        id: 'tee',
        name: 'tee',
        category: 'redirection',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'Tee-Object', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'commande | tee fichier',
        summary: 'Écrire dans un fichier ET afficher à l\'écran',
        commonErrors: [],
      },
      {
        id: 'redirect_stderr',
        name: '2>',
        category: 'redirection',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'commande 2>$null', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'commande 2> fichier',
        summary: "Rediriger la sortie d'erreur (stderr) vers un fichier",
        commonErrors: ['Windows : $null remplace /dev/null (commande 2>$null)'],
      },
      {
        id: 'redirect_stderr_stdout',
        name: '2>&1',
        category: 'redirection',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'commande *>&1', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'commande > fichier 2>&1',
        summary: 'Fusionner stderr dans stdout — capturer tout dans un seul fichier',
        commonErrors: ['PowerShell : *>&1 redirige tous les streams vers stdout'],
      },
    ],
  },

  {
    id: 'archives',
    label: 'Archives & Compression',
    level: 2,
    prerequisites: ['fichiers'],
    unlocks: ['ssh_vps', 'docker'],
    exerciseIdeas: [
      'Créer une archive',
      'Extraire une archive',
      'Comparer zip et tar.gz',
    ],
    commands: [
      {
        id: 'tar',
        name: 'tar',
        category: 'archives',
        level: 2,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'windows', command: 'tar -czf archive.tar.gz dossier', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'tar [options] archive.tar.gz fichiers',
        summary: 'Créer ou extraire une archive tar',
        commonErrors: ['Confondre -c (créer) et -x (extraire)', 'Oublier -z pour gzip'],
      },
      {
        id: 'zip_unzip',
        name: 'zip / unzip',
        category: 'archives',
        level: 2,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'windows', command: 'Compress-Archive -Path src -DestinationPath dest.zip', shell: 'PowerShell' },
          { environment: 'windows', command: 'Expand-Archive -Path src.zip -DestinationPath dest', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'zip archive.zip fichiers | zip -r archive.zip dossier | unzip archive.zip',
        summary: 'Créer ou extraire une archive zip',
        commonErrors: ['Oublier -r pour un dossier'],
      },
    ],
  },

  // ─── LEVEL 3 — INTERMEDIATE ──────────────────────────────

  {
    id: 'variables',
    label: 'Variables & Scripts',
    level: 3,
    prerequisites: ['navigation', 'fichiers', 'lecture', 'permissions', 'redirection'],
    unlocks: ['reseau', 'git'],
    exerciseIdeas: [
      "Créer et lire une variable d'environnement",
      'Afficher le $PATH',
      'Rendre un script exécutable et le lancer',
      'Lister les tâches cron planifiées',
    ],
    commands: [
      {
        id: 'export',
        name: 'export / $env:',
        category: 'variables',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'export VAR=valeur' },
          { environment: 'macos', command: 'export VAR=valeur' },
          { environment: 'windows', command: '$env:VAR = "valeur"', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'export VAR=valeur',
        summary: "Définir une variable d'environnement (paire clé/valeur lue par les programmes)",
        commonErrors: [
          'Temporaire : perdue à la fermeture du terminal — la rendre permanente dans ~/.bashrc / ~/.zshrc',
          'Pas d\'espaces autour du = en bash (VAR=valeur, pas VAR = valeur)',
        ],
      },
      {
        id: 'env',
        name: 'env / Get-ChildItem Env:',
        category: 'variables',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'env' },
          { environment: 'macos', command: 'env' },
          { environment: 'windows', command: 'Get-ChildItem Env:', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'env',
        summary: "Lister toutes les variables d'environnement actives",
        commonErrors: [],
      },
      {
        id: 'source',
        name: 'source / .',
        category: 'variables',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'source ~/.bashrc' },
          { environment: 'macos', command: 'source ~/.zshrc' },
          { environment: 'windows', command: '. $PROFILE', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'source fichier-config',
        summary: 'Recharger un fichier de configuration shell sans relancer le terminal',
        commonErrors: [
          'Fichier de config selon le shell : ~/.bashrc (bash), ~/.zshrc (zsh), $PROFILE (PowerShell)',
        ],
      },
      {
        id: 'run_script',
        name: './script.sh',
        category: 'variables',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'chmod +x script.sh && ./script.sh' },
          { environment: 'macos', command: 'chmod +x script.sh && ./script.sh' },
          { environment: 'windows', command: 'bash script.sh', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'chmod +x script.sh && ./script.sh',
        summary: 'Rendre un script bash exécutable et le lancer (shebang #!/bin/bash en 1re ligne)',
        commonErrors: [
          'Oublier chmod +x : "Permission denied"',
          'Oublier le ./ : le shell ne cherche pas dans le répertoire courant par sécurité',
        ],
      },
      {
        id: 'crontab',
        name: 'crontab',
        category: 'variables',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'crontab -l' },
          { environment: 'macos', command: 'crontab -l' },
          { environment: 'windows', command: 'Get-ScheduledTask', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'crontab -l | crontab -e | crontab -r',
        summary: 'Planifier des tâches récurrentes avec cron (équivalent Windows : Planificateur de tâches)',
        commonErrors: [
          'crontab -r supprime TOUTES les tâches (pas de confirmation)',
          'Vérifier la syntaxe sur crontab.guru avant la prod',
          'cron ne lit pas ton .bashrc et ne connaît qu\'un PATH réduit : écrire le chemin complet des commandes et des fichiers',
        ],
      },
      {
        id: 'printenv',
        name: 'printenv',
        category: 'variables',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [],
        compatibility: ['linux', 'macos'],
        syntax: 'printenv [NOM]',
        summary: "Afficher la valeur d'une ou de toutes les variables d'environnement",
        commonErrors: [
          "Windows : utiliser $env:NOM ou [Environment]::GetEnvironmentVariable('NOM')",
        ],
      },
    ],
  },

  {
    id: 'reseau',
    label: 'Réseau & SSH',
    level: 3,
    prerequisites: ['variables'],
    unlocks: ['github-collaboration'],
    exerciseIdeas: [
      'Tester la connectivité vers un hôte',
      'Interroger une API avec curl',
      'Résoudre un nom de domaine',
      'Générer une paire de clés SSH',
    ],
    commands: [
      {
        id: 'ping',
        name: 'ping',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'ping -c 4 google.com' },
          { environment: 'macos', command: 'ping -c 4 google.com' },
          { environment: 'windows', command: 'ping -n 4 google.com', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'ping hote',
        summary: "Tester l'accessibilité d'un hôte et mesurer la latence (paquets ICMP)",
        commonErrors: [
          'Linux/macOS pinguent en continu (Ctrl+C pour arrêter) — utiliser -c N pour limiter',
          'Windows : -n N (pas -c). Windows envoie 4 paquets par défaut',
        ],
      },
      {
        id: 'curl',
        name: 'curl / Invoke-WebRequest',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'curl https://api.github.com' },
          { environment: 'macos', command: 'curl https://api.github.com' },
          { environment: 'windows', command: 'Invoke-WebRequest -Uri https://api.github.com', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'curl [options] url',
        summary: 'Envoyer des requêtes HTTP/HTTPS (tester des APIs, déboguer des endpoints)',
        commonErrors: [
          'Windows PowerShell 5.1 : curl y est un alias d\'Invoke-WebRequest (taper curl.exe pour le vrai curl) ; PowerShell 7 lance directement curl.exe',
          'Oublier -L pour suivre les redirections',
        ],
      },
      {
        id: 'wget',
        name: 'wget / Invoke-WebRequest',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'wget https://example.com/fichier.zip' },
          { environment: 'macos', command: 'wget https://example.com/fichier.zip' },
          { environment: 'windows', command: 'Invoke-WebRequest -Uri https://example.com/fichier.zip -OutFile fichier.zip', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'wget [options] url',
        summary: 'Télécharger des fichiers depuis le web (reprend les téléchargements interrompus)',
        commonErrors: [
          'wget non préinstallé sur macOS (brew install wget) ni Windows (utiliser Invoke-WebRequest / iwr)',
        ],
      },
      {
        id: 'dns',
        name: 'nslookup / dig / Resolve-DnsName',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'dig +short google.com' },
          { environment: 'macos', command: 'dig +short google.com' },
          { environment: 'windows', command: 'Resolve-DnsName google.com', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'nslookup domaine | dig domaine',
        summary: 'Résoudre un nom de domaine en adresse IP (diagnostic DNS)',
        commonErrors: [
          'nslookup partout ; dig sur Linux/macOS (Chocolatey sur Windows) ; Resolve-DnsName natif PowerShell',
        ],
      },
      {
        id: 'ssh',
        name: 'ssh / ssh-keygen',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'ssh user@serveur.example.com' },
          { environment: 'macos', command: 'ssh user@serveur.example.com' },
          { environment: 'windows', command: 'ssh user@serveur.example.com', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'ssh user@hote',
        summary: 'Se connecter à un serveur distant de manière chiffrée (OpenSSH natif Win10+)',
        commonErrors: [
          'Préférer ed25519 à rsa pour les nouvelles clés',
          'Ne jamais partager la clé privée (~/.ssh/id_ed25519) — seule la .pub se dépose sur les serveurs',
        ],
      },
      {
        id: 'scp',
        name: 'scp',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'scp fichier.txt user@serveur:/home/user/' },
          { environment: 'macos', command: 'scp fichier.txt user@serveur:/home/user/' },
          { environment: 'windows', command: 'scp fichier.txt user@serveur:/home/user/', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'scp source user@hote:destination',
        summary: 'Copier des fichiers entre machines via SSH (scp natif Win10+)',
        commonErrors: [
          '-P majuscule pour scp (port), -p minuscule pour ssh — asymétrie historique',
          'Pour gros volumes ou transferts récurrents, préférer rsync -avz',
        ],
      },
      {
        id: 'ss',
        name: 'ss / Get-NetTCPConnection',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'windows'],
        variants: [
          { environment: 'linux', command: 'ss -tlnp' },
          { environment: 'windows', command: 'Get-NetTCPConnection -State Listen', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'windows'],
        syntax: 'ss [-t] [-u] [-l] [-n] [-p]',
        summary: 'Voir les ports ouverts et les connexions en cours',
        commonErrors: [
          'Lire 0.0.0.0 comme une adresse : cela veut dire « toutes les cartes réseau », donc visible de l’extérieur. 127.0.0.1 n’est visible que de la machine.',
          'Oublier sudo avec -p : les programmes des autres comptes ne sont pas nommés.',
          'netstat est l’ancienne commande : elle n’est plus installée d’office sur Linux.',
        ],
      },
      {
        id: 'lsof',
        name: 'lsof -i',
        category: 'reseau',
        level: 3,
        recommendedFor: ['linux', 'macos'],
        variants: [
          { environment: 'linux', command: 'lsof -i :3000' },
          { environment: 'macos', command: 'lsof -i :3000' },
        ],
        compatibility: ['linux', 'macos'],
        syntax: 'lsof -i [:port] [-P] [-n]',
        summary: 'Trouver le programme qui occupe un port',
        commonErrors: [
          'Lancer lsof sans -i : la liste compte des milliers de fichiers.',
          'Croire que rien n’écoute quand rien ne s’affiche : sans sudo, lsof ne montre que tes programmes.',
        ],
      },
      {
        id: 'ip',
        name: 'ip / ifconfig / ipconfig',
        category: 'reseau',
        level: 5,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'ip -br a' },
          { environment: 'macos', command: 'ifconfig' },
          { environment: 'windows', command: 'ipconfig', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'ip [-br] a  |  ip route',
        summary: 'Lire les adresses de la machine et sa passerelle',
        commonErrors: [
          'Donner 127.0.0.1 à un collègue : cette adresse désigne toujours la machine sur laquelle on se trouve.',
          'Oublier le VPN : une machine branchée à deux réseaux a deux adresses.',
        ],
      },
      {
        id: 'ssh_keyscan',
        name: 'ssh-keyscan',
        category: 'reseau',
        level: 5,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'ssh-keyscan -t ed25519 serveur.example.com' },
          { environment: 'macos', command: 'ssh-keyscan -t ed25519 serveur.example.com' },
          { environment: 'windows', command: 'ssh-keyscan -t ed25519 serveur.example.com', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'ssh-keyscan [-t type] serveur',
        summary: 'Copier la clé publique que montre un serveur SSH',
        commonErrors: [
          'Faire confiance à la clé sans la comparer : ssh-keyscan rapporte ce que le serveur prétend être. Compare l’empreinte avec celle reçue par un autre chemin.',
        ],
      },
      {
        id: 'ufw',
        name: 'ufw / New-NetFirewallRule',
        category: 'reseau',
        level: 5,
        recommendedFor: ['linux', 'windows'],
        variants: [
          { environment: 'linux', command: 'sudo ufw allow 8080/tcp' },
          { environment: 'windows', command: 'New-NetFirewallRule -DisplayName "Bloquer 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Block', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'windows'],
        syntax: 'ufw status | allow port | delete allow port | enable',
        summary: 'Régler le pare-feu : quels ports l’extérieur peut atteindre',
        commonErrors: [
          'Allumer le pare-feu d’un serveur distant sans avoir autorisé SSH : tu te retrouves dehors.',
          'Ouvrir un port « pour tester », puis l’oublier.',
          'macOS n’a pas ufw : son pare-feu se règle dans Réglages Système > Réseau > Coupe-feu.',
        ],
      },
      {
        id: 'nmcli',
        name: 'nmcli / Disable-NetAdapter',
        category: 'reseau',
        level: 5,
        recommendedFor: ['linux', 'macos', 'windows'],
        variants: [
          { environment: 'linux', command: 'nmcli networking off' },
          { environment: 'macos', command: 'networksetup -setairportpower en0 off' },
          { environment: 'windows', command: 'Disable-NetAdapter -Name "Ethernet"', shell: 'PowerShell' },
        ],
        compatibility: ['linux', 'macos', 'windows'],
        syntax: 'nmcli networking on|off | device',
        summary: 'Couper le réseau de sa machine, ou le rallumer',
        commonErrors: [
          'Couper le réseau d’un serveur distant : tu perds la main, et il faut aller le rallumer sur place.',
          'Couper le Wi-Fi en oubliant le câble : la machine reste reliée. nmcli networking off coupe les deux.',
          'Croire que c’est suffisant après un piratage : l’intrus est toujours dans la machine, il attend le retour du réseau.',
        ],
      },
    ],
  },

  // ─── LEVEL 4 — GIT & COLLABORATION ────────────────────────
  // Git is identical across Linux/macOS/Windows → no per-OS variants.

  {
    id: 'git',
    label: 'Git Fondamentaux',
    level: 4,
    prerequisites: ['variables'],
    unlocks: ['github-collaboration'],
    exerciseIdeas: [
      'Initialiser un dépôt et faire un premier commit',
      'Configurer son identité Git',
      'Consulter le statut et l\'historique',
      'Créer une branche et la fusionner',
    ],
    commands: [
      {
        id: 'git_init', name: 'git init', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git init [chemin]', summary: 'Initialiser un nouveau dépôt Git',
        commonErrors: ['Lancer git init dans le mauvais dossier (vérifier avec pwd)'],
      },
      {
        id: 'git_config', name: 'git config', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git config [--global] clé valeur', summary: 'Configurer Git (identité, préférences)',
        commonErrors: ['Oublier --global → config limitée au dépôt courant'],
      },
      {
        id: 'git_add', name: 'git add', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git add <fichiers> | git add -A | git add -u | git add -p', summary: 'Indexer des modifications pour le prochain commit',
        commonErrors: ['git add . indexe TOUT — vérifier git status avant'],
      },
      {
        id: 'git_commit', name: 'git commit', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git commit -m "message"', summary: 'Enregistrer un instantané des fichiers indexés',
        commonErrors: ['Commit sans git add préalable → rien n\'est enregistré', 'Message vide ou non descriptif'],
      },
      {
        id: 'git_status', name: 'git status', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git status', summary: 'Afficher l\'état du dépôt (fichiers modifiés, indexés)',
        commonErrors: [],
      },
      {
        id: 'git_log', name: 'git log', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git log [options]', summary: 'Afficher l\'historique des commits',
        commonErrors: ['Sortie longue : taper q pour quitter le pager'],
      },
      {
        id: 'git_diff', name: 'git diff', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git diff [options]', summary: 'Comparer les modifications (working dir, index, commits)',
        commonErrors: ['git diff seul ne montre PAS les fichiers déjà indexés (utiliser --staged)'],
      },
      {
        id: 'gitignore', name: '.gitignore', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: '# un motif par ligne dans le fichier .gitignore', summary: 'Exclure des fichiers du suivi Git',
        commonErrors: ['.gitignore n\'affecte PAS les fichiers déjà suivis (git rm --cached d\'abord)'],
      },
      {
        id: 'git_branch', name: 'git branch', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git branch [-a] [-m] [-d] [nom]', summary: 'Lister, créer ou supprimer des branches',
        commonErrors: ['git branch crée la branche mais ne bascule pas dessus (git switch / checkout)'],
      },
      {
        id: 'git_merge', name: 'git merge', category: 'git', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git merge <branche>', summary: 'Fusionner une branche dans la branche courante',
        commonErrors: ['Conflits de merge : résoudre, git add, puis git commit'],
      },
    ],
  },

  {
    id: 'github-collaboration',
    label: 'GitHub & Collaboration',
    level: 4,
    prerequisites: ['git', 'reseau'],
    unlocks: [],
    exerciseIdeas: [
      'Lier un dépôt local à GitHub',
      'Pousser et récupérer des modifications',
      'Cloner un dépôt existant',
      'Rebaser une branche sur main',
    ],
    commands: [
      {
        id: 'git_remote', name: 'git remote', category: 'github-collaboration', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git remote [add <nom> <url>]', summary: 'Gérer les dépôts distants (remotes)',
        commonErrors: ['Confondre le nom du remote (origin) et le nom de la branche (main)'],
      },
      {
        id: 'git_push', name: 'git push', category: 'github-collaboration', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git push [remote] [branche]', summary: 'Envoyer les commits locaux vers le dépôt distant',
        commonErrors: ['Premier push : utiliser -u pour lier la branche locale au remote'],
      },
      {
        id: 'git_pull', name: 'git pull', category: 'github-collaboration', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git pull [--rebase] [remote] [branche]', summary: 'Récupérer ET fusionner les modifications distantes',
        commonErrors: ['git pull = git fetch + git merge — peut créer des conflits'],
      },
      {
        id: 'git_fetch', name: 'git fetch', category: 'github-collaboration', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git fetch [remote]', summary: 'Récupérer les modifications distantes SANS les fusionner',
        commonErrors: ['Contrairement à pull, fetch ne modifie pas votre branche de travail'],
      },
      {
        id: 'git_clone', name: 'git clone', category: 'github-collaboration', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git clone [-b branche] <url> [dossier]', summary: 'Cloner un dépôt distant en local',
        commonErrors: ['HTTPS vs SSH : le clone SSH nécessite une clé configurée'],
      },
      {
        id: 'git_rebase', name: 'git rebase', category: 'github-collaboration', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git rebase <branche>', summary: 'Réappliquer des commits sur une autre base (historique linéaire)',
        commonErrors: ['Ne jamais rebaser une branche déjà partagée/poussée publiquement'],
      },
      {
        id: 'git_cherry_pick', name: 'git cherry-pick', category: 'github-collaboration', level: 4,
        recommendedFor: ['linux', 'macos', 'windows'], variants: [], compatibility: ['linux', 'macos', 'windows'],
        syntax: 'git cherry-pick <commit>', summary: 'Ré-appliquer un commit précis sur la branche courante',
        commonErrors: ['Récupérer le hash via git log --oneline', 'Peut créer un conflit si le commit touche des lignes déjà modifiées'],
      },
    ],
  },
];

/**
 * Official documentation links per command id.
 *
 * ⚠️ OFFICIAL / canonical sources ONLY (no third-party, no community mirrors).
 * Every URL below was verified live (HTTP 200) on 2026-05-31. The allowed
 * domains are enforced by `src/test/commandReferenceSource.test.ts`.
 *
 * Hosts used:
 *  - man7.org              → Linux man-pages (coreutils, util-linux, procps…)
 *  - manpages.debian.org   → Debian official man-pages (tree, dig, zip…)
 *  - www.gnu.org           → GNU manuals (Bash builtins/redirections, Wget, Tar)
 *  - man.openbsd.org       → OpenSSH official man-pages
 *  - curl.se               → curl official man-page
 *  - docs.brew.sh          → Homebrew official docs (macOS)
 *  - learn.microsoft.com   → Microsoft Learn (PowerShell / winget — Windows)
 *
 * macOS note: Apple does not host its CLI man-pages online cleanly, so macOS
 * relies on the shared upstream reference (man7 / OpenSSH / GNU) for POSIX
 * tools, plus Homebrew for mac-specific tooling. `open` / `pbcopy` have no
 * clean official online doc → intentionally left without a link rather than
 * pointing to a third-party mirror.
 */
const M1 = 'https://man7.org/linux/man-pages/man1/';
const M8 = 'https://man7.org/linux/man-pages/man8/';
const PS = 'https://learn.microsoft.com/en-us/powershell/module/';
const BASH = 'https://www.gnu.org/software/bash/manual/bash.html';
const DEB = 'https://manpages.debian.org/';
const OBSD = 'https://man.openbsd.org/';
const GIT = 'https://git-scm.com/docs/';

const OFFICIAL_DOCS: Record<string, OfficialDoc[]> = {
  lsof: [
    { label: 'man7.org — lsof (Linux)', url: `${M8}lsof.8.html` },
  ],
  ip: [
    { label: 'man7.org — ip (Linux)', url: `${M8}ip.8.html` },
    { label: 'Microsoft Learn — ipconfig (Windows)', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig' },
  ],
  ssh_keyscan: [
    { label: 'OpenBSD — ssh-keyscan', url: `${OBSD}ssh-keyscan.1` },
  ],
  ufw: [
    { label: 'Debian — ufw (Linux)', url: `${DEB}ufw` },
    { label: 'Microsoft Learn — New-NetFirewallRule (Windows)', url: `${PS}netsecurity/new-netfirewallrule` },
  ],
  nmcli: [
    { label: 'Debian — nmcli (Linux)', url: `${DEB}nmcli` },
    { label: 'Microsoft Learn — Disable-NetAdapter (Windows)', url: `${PS}netadapter/disable-netadapter` },
  ],
  ss: [
    { label: 'man7.org — ss (Linux)', url: `${M8}ss.8.html` },
    { label: 'Microsoft Learn — Get-NetTCPConnection (Windows)', url: `${PS}nettcpip/get-nettcpconnection` },
  ],
  journalctl: [
    { label: 'man7.org (Linux)', url: `${M1}journalctl.1.html` },
    { label: 'Microsoft Learn — Get-WinEvent (Windows)', url: `${PS}microsoft.powershell.diagnostics/get-winevent` },
  ],
  last: [
    { label: 'man7.org (Linux)', url: `${M1}last.1.html` },
    { label: 'Microsoft Learn — Get-WinEvent (Windows)', url: `${PS}microsoft.powershell.diagnostics/get-winevent` },
  ],
  who: [
    { label: 'man7.org (Linux)', url: `${M1}who.1.html` },
  ],
  xxd: [
    { label: 'Debian — xxd (Linux)', url: `${DEB}xxd` },
    { label: 'Microsoft Learn — Format-Hex (Windows)', url: `${PS}microsoft.powershell.utility/format-hex` },
  ],
  strings: [
    { label: 'man7.org (Linux)', url: `${M1}strings.1.html` },
  ],
  // navigation
  pwd: [
    { label: 'man7.org (Linux)', url: `${M1}pwd.1.html` },
    { label: 'Microsoft Learn — Get-Location (Windows)', url: `${PS}microsoft.powershell.management/get-location` },
  ],
  ls: [
    { label: 'man7.org (Linux)', url: `${M1}ls.1.html` },
    { label: 'Microsoft Learn — Get-ChildItem (Windows)', url: `${PS}microsoft.powershell.management/get-childitem` },
  ],
  cd: [
    { label: 'GNU Bash — builtin cd', url: BASH },
    { label: 'Microsoft Learn — Set-Location (Windows)', url: `${PS}microsoft.powershell.management/set-location` },
  ],
  clear_cls: [
    { label: 'man7.org — clear (Linux)', url: `${M1}clear.1.html` },
    { label: 'Microsoft Learn — Clear-Host (Windows)', url: `${PS}microsoft.powershell.core/clear-host` },
  ],
  tree: [{ label: 'manpages.debian.org — tree (Linux)', url: `${DEB}tree` }],
  // fichiers
  mkdir: [{ label: 'man7.org (Linux)', url: `${M1}mkdir.1.html` }],
  touch: [{ label: 'man7.org (Linux)', url: `${M1}touch.1.html` }],
  cp: [
    { label: 'man7.org (Linux)', url: `${M1}cp.1.html` },
    { label: 'Microsoft Learn — Copy-Item (Windows)', url: `${PS}microsoft.powershell.management/copy-item` },
  ],
  mv: [
    { label: 'man7.org (Linux)', url: `${M1}mv.1.html` },
    { label: 'Microsoft Learn — Move-Item (Windows)', url: `${PS}microsoft.powershell.management/move-item` },
  ],
  rm: [
    { label: 'man7.org (Linux)', url: `${M1}rm.1.html` },
    { label: 'Microsoft Learn — Remove-Item (Windows)', url: `${PS}microsoft.powershell.management/remove-item` },
  ],
  // lecture
  cat: [
    { label: 'man7.org (Linux)', url: `${M1}cat.1.html` },
    { label: 'Microsoft Learn — Get-Content (Windows)', url: `${PS}microsoft.powershell.management/get-content` },
  ],
  less_more: [
    { label: 'man7.org — less (Linux)', url: `${M1}less.1.html` },
    { label: 'Microsoft Learn — more (Windows)', url: 'https://learn.microsoft.com/windows-server/administration/windows-commands/more' },
  ],
  head_tail: [
    { label: 'man7.org — head (Linux)', url: `${M1}head.1.html` },
    { label: 'man7.org — tail (Linux)', url: `${M1}tail.1.html` },
  ],
  // search
  grep: [
    { label: 'man7.org (Linux)', url: `${M1}grep.1.html` },
    { label: 'Microsoft Learn — Select-String (Windows)', url: `${PS}microsoft.powershell.utility/select-string` },
  ],
  find: [{ label: 'man7.org (Linux)', url: `${M1}find.1.html` }],
  xargs: [
    { label: 'man7.org (Linux)', url: `${M1}xargs.1.html` },
    { label: 'Microsoft Learn — ForEach-Object (Windows)', url: `${PS}microsoft.powershell.core/foreach-object` },
  ],
  rmdir: [
    { label: 'man7.org (Linux)', url: `${M1}rmdir.1.html` },
    { label: 'Microsoft Learn — Remove-Item (Windows)', url: `${PS}microsoft.powershell.management/remove-item` },
  ],
  diff: [
    { label: 'man7.org (Linux)', url: `${M1}diff.1.html` },
    { label: 'Microsoft Learn — Compare-Object (Windows)', url: `${PS}microsoft.powershell.utility/compare-object` },
    { label: 'Microsoft Learn — Where-Object (Windows)', url: `${PS}microsoft.powershell.core/where-object` },
  ],
  wc: [{ label: 'man7.org (Linux)', url: `${M1}wc.1.html` }],
  base64: [{ label: 'man7.org (Linux)', url: `${M1}base64.1.html` }],
  sha256sum: [
    { label: 'man7.org (Linux)', url: `${M1}sha256sum.1.html` },
    { label: 'Microsoft Learn — Get-FileHash (Windows)', url: `${PS}microsoft.powershell.utility/get-filehash` },
  ],
  sort: [
    { label: 'man7.org (Linux)', url: `${M1}sort.1.html` },
    { label: 'Microsoft Learn — Sort-Object (Windows)', url: `${PS}microsoft.powershell.utility/sort-object` },
  ],
  uniq: [
    { label: 'man7.org (Linux)', url: `${M1}uniq.1.html` },
    { label: 'Microsoft Learn — Get-Unique (Windows)', url: `${PS}microsoft.powershell.utility/get-unique` },
    { label: 'Microsoft Learn — Group-Object (Windows)', url: `${PS}microsoft.powershell.utility/group-object` },
  ],
  cut: [
    { label: 'man7.org (Linux)', url: `${M1}cut.1.html` },
    { label: 'Microsoft Learn — ForEach-Object (Windows)', url: `${PS}microsoft.powershell.core/foreach-object` },
  ],
  tr: [
    { label: 'man7.org (Linux)', url: `${M1}tr.1.html` },
    { label: 'Microsoft Learn — -replace (Windows)', url: `${PS}microsoft.powershell.core/about/about_comparison_operators` },
  ],
  sed: [
    { label: 'GNU sed — manuel', url: 'https://www.gnu.org/software/sed/manual/sed.html' },
    { label: 'Microsoft Learn — -replace (Windows)', url: `${PS}microsoft.powershell.core/about/about_comparison_operators` },
  ],
  awk: [
    { label: 'GNU awk — manuel', url: 'https://www.gnu.org/software/gawk/manual/gawk.html' },
    { label: 'man7.org — awk (POSIX)', url: `${M1}awk.1p.html` },
  ],
  import_csv: [
    { label: 'Microsoft Learn — Import-Csv (Windows)', url: `${PS}microsoft.powershell.utility/import-csv` },
    { label: 'Microsoft Learn — Export-Csv (Windows)', url: `${PS}microsoft.powershell.utility/export-csv` },
  ],
  python: [
    { label: 'Python — python3', url: 'https://docs.python.org/fr/3/using/cmdline.html' },
    { label: 'Python — csv', url: 'https://docs.python.org/fr/3/library/csv.html' },
  ],
  // systeme
  echo: [
    { label: 'man7.org (Linux)', url: `${M1}echo.1.html` },
    { label: 'Microsoft Learn — Write-Output (Windows)', url: `${PS}microsoft.powershell.utility/write-output` },
  ],
  date: [
    { label: 'man7.org (Linux)', url: `${M1}date.1.html` },
    { label: 'Microsoft Learn — Get-Date (Windows)', url: `${PS}microsoft.powershell.utility/get-date` },
  ],
  df: [
    { label: 'man7.org (Linux)', url: `${M1}df.1.html` },
    { label: 'Microsoft Learn — Get-PSDrive (Windows)', url: `${PS}microsoft.powershell.management/get-psdrive` },
  ],
  du: [
    { label: 'man7.org (Linux)', url: `${M1}du.1.html` },
    { label: 'Microsoft Learn — Measure-Object (Windows)', url: `${PS}microsoft.powershell.utility/measure-object` },
  ],
  apt: [{ label: 'Debian — apt (Linux)', url: 'https://manpages.debian.org/stable/apt/apt.8.en.html' }],
  adduser: [
    { label: 'Debian — adduser (Linux)', url: 'https://manpages.debian.org/stable/adduser/adduser.8.en.html' },
    { label: 'Microsoft Learn — New-LocalUser (Windows)', url: `${PS}microsoft.powershell.localaccounts/new-localuser` },
  ],
  usermod: [
    { label: 'man7.org (Linux)', url: 'https://man7.org/linux/man-pages/man8/usermod.8.html' },
    { label: 'Microsoft Learn — Add-LocalGroupMember (Windows)', url: `${PS}microsoft.powershell.localaccounts/add-localgroupmember` },
  ],
  passwd: [
    { label: 'man7.org (Linux)', url: `${M1}passwd.1.html` },
    { label: 'Microsoft Learn — Disable-LocalUser (Windows)', url: `${PS}microsoft.powershell.localaccounts/disable-localuser` },
  ],
  nano: [{ label: 'GNU nano', url: 'https://www.gnu.org/software/nano/' }],
  vim: [{ label: 'man7.org (Linux)', url: `${M1}vim.1.html` }],
  uptime: [
    { label: 'man7.org (Linux)', url: `${M1}uptime.1.html` },
    { label: 'Microsoft Learn — Get-Uptime (Windows)', url: `${PS}microsoft.powershell.utility/get-uptime` },
  ],
  free: [{ label: 'man7.org (Linux)', url: `${M1}free.1.html` }],
  systemctl: [
    { label: 'man7.org (Linux)', url: `${M1}systemctl.1.html` },
    { label: 'Microsoft Learn — Get-Service (Windows)', url: `${PS}microsoft.powershell.management/get-service` },
    { label: 'Microsoft Learn — Set-Service (Windows)', url: `${PS}microsoft.powershell.management/set-service` },
  ],
  uname: [{ label: 'man7.org (Linux)', url: `${M1}uname.1.html` }],
  getcomputerinfo: [{ label: 'Microsoft Learn — Get-ComputerInfo (Windows)', url: `${PS}microsoft.powershell.management/get-computerinfo` }],
  history: [
    { label: 'GNU Bash — builtin history', url: BASH },
    { label: 'Microsoft Learn — Get-History (Windows)', url: `${PS}microsoft.powershell.core/get-history` },
  ],
  man: [
    { label: 'man7.org — man (Linux)', url: `${M1}man.1.html` },
    { label: 'Microsoft Learn — Get-Help (Windows)', url: `${PS}microsoft.powershell.core/get-help` },
  ],
  alias: [
    { label: 'GNU Bash — builtin alias', url: BASH },
    { label: 'Microsoft Learn — Set-Alias (Windows)', url: `${PS}microsoft.powershell.utility/set-alias` },
  ],
  brew: [{ label: 'Homebrew — manpage (macOS)', url: 'https://docs.brew.sh/Manpage' }],
  winget: [{ label: 'Microsoft Learn — winget (Windows)', url: 'https://learn.microsoft.com/en-us/windows/package-manager/winget/' }],
  // permissions
  chmod: [{ label: 'man7.org (Linux)', url: `${M1}chmod.1.html` }],
  chown: [{ label: 'man7.org (Linux)', url: `${M1}chown.1.html` }],
  whoami: [{ label: 'man7.org (Linux)', url: `${M1}whoami.1.html` }],
  id: [{ label: 'man7.org (Linux)', url: `${M1}id.1.html` }],
  sudo: [
    { label: 'man7.org — sudo (Linux)', url: `${M8}sudo.8.html` },
    { label: 'Microsoft Learn — Start-Process -Verb RunAs (Windows)', url: `${PS}microsoft.powershell.management/start-process` },
  ],
  umask: [{ label: 'GNU Bash — builtin umask', url: BASH }],
  getacl: [{ label: 'Microsoft Learn — Get-Acl (Windows)', url: `${PS}microsoft.powershell.security/get-acl` }],
  // processus
  ps: [
    { label: 'man7.org (Linux)', url: `${M1}ps.1.html` },
    { label: 'Microsoft Learn — Get-Process (Windows)', url: `${PS}microsoft.powershell.management/get-process` },
  ],
  kill: [
    { label: 'man7.org (Linux)', url: `${M1}kill.1.html` },
    { label: 'Microsoft Learn — Stop-Process (Windows)', url: `${PS}microsoft.powershell.management/stop-process` },
  ],
  top_htop: [{ label: 'man7.org — top (Linux)', url: `${M1}top.1.html` }],
  jobs: [
    { label: 'GNU Bash — builtin jobs', url: BASH },
    { label: 'Microsoft Learn — Get-Job (Windows)', url: `${PS}microsoft.powershell.core/get-job` },
  ],
  bg: [
    { label: 'GNU Bash — builtin bg', url: BASH },
    { label: 'Microsoft Learn — Start-Job (Windows)', url: `${PS}microsoft.powershell.core/start-job` },
  ],
  fg: [
    { label: 'GNU Bash — builtin fg', url: BASH },
    { label: 'Microsoft Learn — Receive-Job (Windows)', url: `${PS}microsoft.powershell.core/receive-job` },
  ],
  // redirection
  redirect_output: [{ label: 'GNU Bash — Redirections', url: BASH }],
  pipes: [{ label: 'GNU Bash — Pipelines', url: BASH }],
  tee: [{ label: 'man7.org (Linux)', url: `${M1}tee.1.html` }],
  redirect_stderr: [{ label: 'GNU Bash — Redirections', url: BASH }],
  redirect_stderr_stdout: [{ label: 'GNU Bash — Redirections', url: BASH }],
  // archives
  tar: [
    { label: 'GNU Tar — manuel', url: 'https://www.gnu.org/software/tar/manual/tar.html' },
    { label: 'man7.org — tar (Linux)', url: `${M1}tar.1.html` },
  ],
  zip_unzip: [
    { label: 'manpages.debian.org — zip (Linux)', url: `${DEB}zip` },
    { label: 'manpages.debian.org — unzip (Linux)', url: `${DEB}unzip` },
    { label: 'Microsoft Learn — Compress-Archive (Windows)', url: `${PS}microsoft.powershell.archive/compress-archive` },
  ],
  // variables
  export: [
    { label: 'GNU Bash — builtin export', url: BASH },
    { label: 'Microsoft Learn — about_Environment_Variables (Windows)', url: `${PS}microsoft.powershell.core/about/about_environment_variables` },
  ],
  env: [
    { label: 'man7.org — env (Linux)', url: `${M1}env.1.html` },
    { label: 'Microsoft Learn — about_Environment_Variables (Windows)', url: `${PS}microsoft.powershell.core/about/about_environment_variables` },
  ],
  source: [{ label: 'GNU Bash — builtin source (.)', url: BASH }],
  run_script: [{ label: 'GNU Bash — Shell Scripts', url: BASH }],
  crontab: [{ label: 'man7.org — crontab (Linux)', url: `${M1}crontab.1.html` }],
  printenv: [{ label: 'man7.org (Linux)', url: `${M1}printenv.1.html` }],
  // reseau
  ping: [{ label: 'man7.org — ping (Linux)', url: `${M8}ping.8.html` }],
  curl: [
    { label: 'curl.se — manpage officielle', url: 'https://curl.se/docs/manpage.html' },
    { label: 'Microsoft Learn — Invoke-WebRequest (Windows)', url: `${PS}microsoft.powershell.utility/invoke-webrequest` },
  ],
  wget: [
    { label: 'GNU Wget — manuel', url: 'https://www.gnu.org/software/wget/manual/wget.html' },
    { label: 'Microsoft Learn — Invoke-WebRequest (Windows)', url: `${PS}microsoft.powershell.utility/invoke-webrequest` },
  ],
  dns: [
    { label: 'manpages.debian.org — dig (Linux)', url: `${DEB}dig` },
    { label: 'manpages.debian.org — nslookup (Linux)', url: `${DEB}nslookup` },
    { label: 'Microsoft Learn — Resolve-DnsName (Windows)', url: `${PS}dnsclient/resolve-dnsname` },
  ],
  ssh: [
    { label: 'OpenSSH — ssh', url: `${OBSD}ssh` },
    { label: 'OpenSSH — ssh-keygen', url: `${OBSD}ssh-keygen` },
  ],
  scp: [{ label: 'OpenSSH — scp', url: `${OBSD}scp` }],
  // git (identique cross-OS — doc officielle unique git-scm.com)
  git_init: [{ label: 'git-scm.com — git init (officiel)', url: `${GIT}git-init` }],
  git_config: [{ label: 'git-scm.com — git config (officiel)', url: `${GIT}git-config` }],
  git_add: [{ label: 'git-scm.com — git add (officiel)', url: `${GIT}git-add` }],
  git_commit: [{ label: 'git-scm.com — git commit (officiel)', url: `${GIT}git-commit` }],
  git_status: [{ label: 'git-scm.com — git status (officiel)', url: `${GIT}git-status` }],
  git_log: [{ label: 'git-scm.com — git log (officiel)', url: `${GIT}git-log` }],
  git_diff: [{ label: 'git-scm.com — git diff (officiel)', url: `${GIT}git-diff` }],
  gitignore: [{ label: 'git-scm.com — gitignore (officiel)', url: `${GIT}gitignore` }],
  git_branch: [{ label: 'git-scm.com — git branch (officiel)', url: `${GIT}git-branch` }],
  git_merge: [{ label: 'git-scm.com — git merge (officiel)', url: `${GIT}git-merge` }],
  git_remote: [{ label: 'git-scm.com — git remote (officiel)', url: `${GIT}git-remote` }],
  git_push: [{ label: 'git-scm.com — git push (officiel)', url: `${GIT}git-push` }],
  git_pull: [{ label: 'git-scm.com — git pull (officiel)', url: `${GIT}git-pull` }],
  git_fetch: [{ label: 'git-scm.com — git fetch (officiel)', url: `${GIT}git-fetch` }],
  git_clone: [{ label: 'git-scm.com — git clone (officiel)', url: `${GIT}git-clone` }],
  git_rebase: [{ label: 'git-scm.com — git rebase (officiel)', url: `${GIT}git-rebase` }],
  git_cherry_pick: [{ label: 'git-scm.com — git cherry-pick (officiel)', url: `${GIT}git-cherry-pick` }],
};

/**
 * Canonical catalogue: base data merged with explained examples, simulation
 * status and verified official docs.
 * Single source of truth consumed by /app/reference, the landing counter,
 * and the curriculum consistency tests.
 */
export const commandCatalogue: CategoryMeta[] = baseCatalogue.map((category) => ({
  ...category,
  commands: category.commands.map((cmd) => ({
    ...cmd,
    examples: COMMAND_EXAMPLES[cmd.id] ?? [],
    notSimulatedOn: NOT_SIMULATED[cmd.id] ?? [],
    officialDocs: OFFICIAL_DOCS[cmd.id] ?? [],
  })),
}));

// --- Helpers ---

export function getCategoryById(id: string): CategoryMeta | undefined {
  return commandCatalogue.find((c) => c.id === id);
}

export function getCommandById(commandId: string): EnrichedCommand | undefined {
  return commandCatalogue
    .flatMap((category) => category.commands)
    .find((cmd) => cmd.id === commandId);
}

export function getCommandsForEnvironment(
  categoryId: string,
  env: EnvironmentId,
): EnrichedCommand[] {
  const category = getCategoryById(categoryId);
  if (!category) return [];
  return category.commands.filter((c) => c.compatibility.includes(env));
}

export type { EnrichedCommand, EnvironmentId };
