import {
  Terminal, BookOpen, Zap, Shield,
  ShieldCheck, Infinity, Lock, CheckCircle2,
} from 'lucide-react';
import { Github } from '@/app/components/icons/GithubIcon';
import type { SelectedEnvironment } from '../context/EnvironmentContext';

// ── Computed totals ───────────────────────────────────────────────────────────

// THI-118 — hardcoded to prevent the landing chunk from pulling in
// `commandCatalogue` / `curriculum` (≈ 41 kB gzip) on first paint. The
// landing page only needs the totals, not the full data. A drift test in
// `src/test/landingTotals.test.ts` re-imports both and fails if these
// constants get out of sync with the actual catalogue/curriculum.
export const TOTAL_LESSONS = 125;
export const TOTAL_COMMANDS = 108;
/** Count of environments with `status: 'active'` in `types/curriculum.ts`. */
export const ACTIVE_ENVIRONMENTS_COUNT = 3;

// ── Features ──────────────────────────────────────────────────────────────────

export const FEATURES = [
  {
    icon: Terminal,
    title: 'Un terminal pour pratiquer',
    description: 'Tape de vraies commandes dans un terminal simulé, qui répond comme celui de ton système. Rien ne risque de casser.',
  },
  {
    icon: BookOpen,
    title: `${TOTAL_COMMANDS}+ commandes documentées`,
    description: 'Chaque commande avec syntaxe, exemples, erreurs courantes et variantes par environnement.',
  },
  {
    icon: Zap,
    title: 'Progression sauvegardée',
    description: "Reprends exactement où tu t'es arrêté. Connexion optionnelle pour synchroniser entre appareils.",
  },
  {
    icon: Shield,
    title: '100% gratuit & open source',
    description: "Pas d'inscription obligatoire, pas de paywall, pas de tracking agressif. Juste apprendre.",
  },
];

// ── Roadmap ───────────────────────────────────────────────────────────────────

/**
 * Roadmap structure — pattern premium 2026 (Stripe / Linear / Vercel
 * changelog) avec sous-groupes sémantiques au lieu d'une flat list.
 *
 * - `group` : libellé court du pilier (ex: "Tuteur IA")
 * - `items` : 2-4 features livrées dans ce pilier, chaque item ≤ 1 ligne
 *   (les détails THI-XXX et versions vont en parenthèses fin de ligne)
 *
 * Refonte UX 24/05/2026 soir suite feedback @thierry (PR #295 → screenshot
 * asymétrie 16/8/7 + items 3-5 lignes pas premium 2026 → cette PR).
 */
export interface RoadmapGroup {
  group: string;
  items: readonly string[];
}

export const ROADMAP_AVAILABLE: readonly RoadmapGroup[] = [
  {
    group: 'Apprendre',
    items: [
      '19 modules progressifs, de la navigation à la cybersécurité',
      'Un terminal où pratiquer : pipes, redirections, scripts, Git',
      'Des scripts qui décident et qui répètent, en bash et en PowerShell',
      'Des fichiers de données nettoyés, filtrés et additionnés, sans tableur',
      'Un poste en panne à réparer : réseau, services, disque, sous Windows aussi',
      'Un système à administrer : logiciels, comptes, groupes, éditeurs nano et vim',
      'Trier, compter, découper et comparer du texte, avec de vraies questions',
      'Ton terminal à ton goût : raccourcis, invite, et un thème à tes couleurs',
      'La sécurité des deux côtés : attaquer, détecter, protéger un réseau',
      `Une référence de ${TOTAL_COMMANDS}+ commandes, chaque exemple essayable`,
      'Linux, macOS et Windows : chaque leçon s\'adapte à ton système',
    ],
  },
  {
    group: 'Parcours et classes',
    items: [
      '8 parcours, dont un pour débuter ses études : quoi faire, quand et pourquoi',
      'Tout le site et l\'application en français et en anglais',
      'Un espace enseignant sur demande : classes, code d\'invitation, devoirs, et un guide pour s\'en servir en classe',
      'Des épreuves sans indice pour valider les niveaux 1 et 2 de chaque parcours métier, et le niveau 3 de sept d\'entre eux',
      'Des leçons réussies vérifiées par le serveur, visibles par l\'enseignant',
      'Des évaluations de l\'enseignant et une attestation à partager',
    ],
  },
  {
    group: 'En confiance',
    items: [
      'Gratuit, sans publicité, sans compte obligatoire',
      'Un tuteur IA optionnel avec ta propre clé',
      'Accessible au clavier et sur mobile, données protégées (RGPD)',
      'Chaque changement vérifié par plus de 4\u00a0000 tests',
    ],
  },
];

export const ROADMAP_IN_PROGRESS: readonly RoadmapGroup[] = [
  {
    group: 'Des parcours métier qui valident',
    items: [
      'Le niveau 3, le plus exigeant, pour l\'Administration système',
      'Un certificat quand un niveau est réussi',
    ],
  },
  {
    group: 'Moodle pour les écoles',
    items: [
      'Lancer Terminal Learning depuis un cours Moodle, compte et classe reliés : ouvert, en phase d\'essai',
      'Les résultats renvoyés au carnet de notes de Moodle, en phase d\'essai aussi',
    ],
  },
  {
    group: 'Des bases au niveau intermédiaire',
    items: [
      'Une première leçon de vrai Python, dans le module Données et calculs',
      'Une mission sans indice à la fin de chaque module (déjà là : Fichiers, Lecture, Scripts, Données, Dépannage, Système, Journaux, Sécurité réseau)',
    ],
  },
  {
    group: 'À ton écoute',
    items: [
      'Une réponse écrite à chaque signalement, et un avis quand il est pris en compte',
      'Le même design soigné sur toutes les pages de l\'application',
    ],
  },
  {
    group: 'Un terminal toujours plus fidèle',
    items: [
      'Des réponses identiques à un vrai bash ou PowerShell',
      'Des exercices en plusieurs étapes, vérifiés sur ce que tu as fait',
    ],
  },
];

export const ROADMAP_PLANNED: readonly RoadmapGroup[] = [
  {
    group: 'Encore plus de langues',
    items: [
      'Néerlandais et allemand',
    ],
  },
  {
    group: 'Pour les écoles',
    items: [
      'D\'autres plateformes de cours (Canvas…)',
      'Badges de compétences reconnus',
    ],
  },
  {
    group: 'À l\'étude',
    items: [
      'Une vraie machine Linux dans ton navigateur, pour t\'exercer sur un vrai système (sans date)',
    ],
  },
];

// ── For teachers ─────────────────────────────────────────────────────────────

/** What the platform already offers a class. Planned items (LMS, badges) stay in ROADMAP_PLANNED.
 * `soon` marks what is not open yet: the landing shows a clock there, never a tick. */
export const FOR_TEACHERS = [
  {
    title: 'Dès aujourd\'hui, sans rien demander',
    soon: false,
    description: "Tes élèves ouvrent le site et pratiquent tout de suite : aucun compte, aucune installation. L’accès libre ouvre toutes les leçons d’un clic.",
  },
  {
    title: 'Un espace enseignant, sur demande',
    soon: false,
    description: "Demande-le depuis ton profil. Une fois validé, tu crées une classe, partages un code d'invitation, donnes un parcours métier en devoir et suis la progression de chaque élève.",
  },
  {
    title: 'Un espace établissement',
    soon: false,
    description: "Une école, une université ou un centre de formation valide ses propres enseignants et ne voit que ses classes. Il s'ouvre sur demande.",
  },
] as const;

// ── Supporters (Hall of Fame) ─────────────────────────────────────────────────

export const SUPPORTERS: string[] = [
  // Populated when Hall of Fame is active
];

// ── Trust badges ──────────────────────────────────────────────────────────────

// Points to the production URL intentionally — the badge is proof of the live site's rating.
const SECURITY_HEADERS_PROOF_URL = 'https://securityheaders.com/?q=https%3A%2F%2Fterminallearning.dev%2Fapp&followRedirects=on';

export const TRUST_BADGES = [
  { icon: ShieldCheck, label: 'Sécurité notée A+', href: SECURITY_HEADERS_PROOF_URL },
  { icon: Github, label: '100 % open source', href: 'https://github.com/thierryvm/TerminalLearning' },
  { icon: Infinity, label: 'Gratuit pour toujours', href: undefined },
  { icon: Lock, label: 'Conforme RGPD', href: undefined },
  { icon: CheckCircle2, label: '4\u00a0000+ tests · CI verte', href: 'https://github.com/thierryvm/TerminalLearning/actions' },
] as const;

// ── Level badge styles ────────────────────────────────────────────────────────

export const LEVEL_BADGE: Record<1 | 2 | 3 | 4 | 5, { label: string; text: string; border: string; bg: string }> = {
  1: { label: 'Niveau 1', text: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' },
  2: { label: 'Niveau 2', text: 'text-blue-400', border: 'border-blue-500/30', bg: 'bg-blue-500/10' },
  3: { label: 'Niveau 3', text: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' },
  4: { label: 'Niveau 4', text: 'text-orange-400', border: 'border-orange-500/30', bg: 'bg-orange-500/10' },
  5: { label: 'Niveau 5', text: 'text-red-400', border: 'border-red-500/30', bg: 'bg-red-500/10' },
};

// ── Module previews — lightweight summary for the Landing page ────────────────
// Keep in sync with curriculum.ts when adding/removing modules or lessons.

export interface ModulePreview {
  id: string;
  title: string;
  description: string;
  iconName: string;
  color: string;
  level: 1 | 2 | 3 | 4 | 5;
  firstLessonId: string;
  lessonCount: number;
}

export const MODULE_PREVIEWS: ModulePreview[] = [
  { id: 'navigation', title: 'Navigation', description: 'Maîtrise tes déplacements dans le système de fichiers', iconName: 'Compass', color: '#22c55e', level: 1, firstLessonId: 'orientation', lessonCount: 6 },
  { id: 'fichiers', title: 'Fichiers & Dossiers', description: 'Crée, copie, déplace et supprime fichiers et répertoires', iconName: 'FolderOpen', color: '#3b82f6', level: 1, firstLessonId: 'mkdir', lessonCount: 11 },
  { id: 'lecture', title: 'Lecture de fichiers', description: 'Affiche, recherche et analyse le contenu des fichiers', iconName: 'FileText', color: '#a855f7', level: 1, firstLessonId: 'cat', lessonCount: 9 },
  { id: 'permissions', title: 'Permissions', description: "Contrôle l'accès aux fichiers et répertoires", iconName: 'Shield', color: '#f59e0b', level: 2, firstLessonId: 'comprendre-permissions', lessonCount: 6 },
  { id: 'processus', title: 'Processus', description: "Gère les programmes en cours d'exécution", iconName: 'Cpu', color: '#ef4444', level: 2, firstLessonId: 'ps', lessonCount: 4 },
  { id: 'redirection', title: 'Redirection & Pipes', description: 'Chaîne les commandes et redirige les flux de données', iconName: 'GitMerge', color: '#06b6d4', level: 2, firstLessonId: 'redirection-sortie', lessonCount: 4 },
  { id: 'variables', title: 'Variables & Scripts', description: "Maîtrise les variables d'environnement, les fichiers de config et l'automatisation", iconName: 'Code2', color: '#f59e0b', level: 3, firstLessonId: 'env-vars', lessonCount: 7 },
  { id: 'scripts', title: 'Scripts & automatisation', description: "Conditions, boucles, arguments, renommage en série : fais travailler l'ordinateur à ta place", iconName: 'Repeat', color: '#facc15', level: 3, firstLessonId: 'conditions', lessonCount: 6 },
  { id: 'donnees', title: 'Données & calculs', description: "Remplacer, filtrer des colonnes, additionner : tire un rapport d'un fichier de données, sans tableur", iconName: 'Table', color: '#38bdf8', level: 3, firstLessonId: 'remplacer', lessonCount: 4 },
  { id: 'personnaliser', title: 'Personnaliser son terminal', description: 'Raccourcis, invite, thèmes, couleurs : un terminal à ton goût, sur Linux, macOS et Windows', iconName: 'Palette', color: '#818cf8', level: 3, firstLessonId: 'raccourcis', lessonCount: 4 },
  { id: 'reseau', title: 'Réseau & SSH', description: 'Teste la connectivité, effectue des requêtes HTTP et connecte-toi à des serveurs distants', iconName: 'Globe', color: '#06b6d4', level: 3, firstLessonId: 'ping', lessonCount: 6 },
  { id: 'depannage', title: 'Dépanner un poste', description: "Fiche du poste, panne réseau, service arrêté : les gestes d'un technicien, puis une vraie enquête sur une machine fictive", iconName: 'Wrench', color: '#fb7185', level: 3, firstLessonId: 'fiche-du-poste', lessonCount: 4 },
  { id: 'administrer', title: 'Administrer un système', description: "Logiciels, comptes, groupes, réglages avec nano et vim : le quotidien de qui s'occupe d'un serveur", iconName: 'Server', color: '#38bdf8', level: 3, firstLessonId: 'paquets', lessonCount: 6 },
  { id: 'git', title: 'Git Fondamentaux', description: "Maîtrise le contrôle de version avec Git — l'outil indispensable de tout développeur professionnel", iconName: 'GitBranch', color: '#f97316', level: 4, firstLessonId: 'git-init', lessonCount: 10 },
  { id: 'github-collaboration', title: 'GitHub & Collaboration', description: 'Synchronise ton travail avec des dépôts distants, ouvre des Pull Requests et collabore comme en entreprise', iconName: 'GitFork', color: '#8b5cf6', level: 4, firstLessonId: 'git-remote', lessonCount: 7 },
  { id: 'ia-dev', title: "L'IA comme outil dev", description: "Maîtrise l'IA comme amplificateur de tes compétences — du prompt au déploiement", iconName: 'Bot', color: '#a78bfa', level: 5, firstLessonId: 'ia-dev-intro', lessonCount: 12 },
  { id: 'securite-offensive', title: 'Sécurité offensive', description: 'Attaquer pour mieux défendre : chercher, prouver, corriger, durcir, écrire le rapport, sur des machines fictives', iconName: 'Crosshair', color: '#f43f5e', level: 5, firstLessonId: 'methode-pentest', lessonCount: 8 },
  { id: 'journaux', title: 'Journaux et détection', description: "Le côté du défenseur : lire un journal, repérer une intrusion, suivre l'attaquant et mener l'enquête, sur des machines fictives", iconName: 'ScrollText', color: '#0ea5e9', level: 5, firstLessonId: 'lire-un-journal', lessonCount: 5 },
  { id: 'securite-reseau', title: 'Sécurité réseau', description: "Ce qu'une machine montre au réseau : adresses, ports ouverts, domaines trompeurs, empreintes de serveurs et pare-feu, sur des machines fictives", iconName: 'Network', color: '#14b8a6', level: 5, firstLessonId: 'adresses-reseau', lessonCount: 6 },
];

// ── Stats bar ─────────────────────────────────────────────────────────────────

export const STATS = [
  { value: String(MODULE_PREVIEWS.length), label: 'Modules' },
  { value: String(TOTAL_LESSONS), label: 'Leçons' },
  { value: `${TOTAL_COMMANDS}+`, label: 'Commandes' },
  { value: String(ACTIVE_ENVIRONMENTS_COUNT), label: 'Environnements' },
];

// ── Competency levels per environment (hero section) ─────────────────────────

export const ENV_LEVELS: Record<SelectedEnvironment, {
  level: number;
  label: string;
  description: string;
  commands: string[];
}[]> = {
  linux: [
    {
      level: 1,
      label: 'Navigation & fichiers',
      description: "Tu te déplaces, crées, copies et lis des fichiers — tu n'es plus perdu dans un terminal.",
      commands: ['pwd', 'ls', 'ls -la', 'cd', 'mkdir', 'touch', 'cp', 'mv', 'rm', 'find', 'cat', 'head', 'echo'],
    },
    {
      level: 2,
      label: 'Système & recherche',
      description: 'Tu surveilles les processus, filtres les contenus et chaînes les commandes — usage développeur quotidien.',
      commands: ['chmod', 'chown', 'ps aux', 'grep', 'grep -r', 'top', 'kill', 'killall', '|', '>', '>>', 'wc -l'],
    },
    {
      level: 3,
      label: 'Automatisation & réseau',
      description: 'Tu écris des scripts, te connectes à distance et versionnes ton code avec Git.',
      commands: ['ssh', 'scp', 'curl', 'wget', 'ping', 'git', 'sudo', 'export', 'env', 'source', 'crontab -l', 'tee'],
    },
  ],
  macos: [
    {
      level: 1,
      label: 'Navigation & fichiers',
      description: 'Tu te déplaces dans le système de fichiers macOS et ouvres des apps depuis le terminal.',
      commands: ['pwd', 'ls', 'ls -la', 'cd', 'mkdir', 'touch', 'cp', 'mv', 'rm', 'find', 'cat', 'open', 'echo'],
    },
    {
      level: 2,
      label: 'Système & recherche',
      description: 'Tu contrôles les processus, cherches dans les fichiers et chaînes les commandes.',
      commands: ['chmod', 'chown', 'ps aux', 'top', 'kill', 'grep', 'grep -r', 'head', 'tail', 'wc -l', '|', '>'],
    },
    {
      level: 3,
      label: 'Réseau & automatisation',
      description: 'Tu te connectes à distance, télécharges des fichiers et versionnes ton code avec Git.',
      commands: ['ssh', 'scp', 'curl', 'wget', 'ping', 'git', 'export', 'env', 'source', 'tee'],
    },
  ],
  windows: [
    {
      level: 1,
      label: 'Navigation & fichiers',
      description: 'Tu navigues dans PowerShell, crées et lis des fichiers — les bases solides de Windows.',
      commands: ['Get-Location', 'Set-Location', 'Get-ChildItem', 'dir', 'mkdir', 'New-Item', 'Get-Content', 'Copy-Item', 'Move-Item', 'Remove-Item', 'Write-Output', 'type'],
    },
    {
      level: 2,
      label: 'Système & recherche',
      description: "Tu gères les processus, cherches dans les fichiers et contrôles les droits d'accès.",
      commands: ['Get-Process', 'Stop-Process', 'tasklist', 'Select-String', '|', 'Get-Item', 'Get-Acl', 'icacls', 'Set-ExecutionPolicy', 'whoami', 'ping'],
    },
    {
      level: 3,
      label: 'Développeur & automatisation',
      description: 'Tu télécharges des fichiers, lances des tâches en arrière-plan et versionnes ton code avec Git.',
      commands: ['Invoke-WebRequest', 'curl', 'ssh', 'git', '$env:PATH', 'Start-Job', 'Get-Help'],
    },
  ],
};
