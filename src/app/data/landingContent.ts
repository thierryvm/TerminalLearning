import type { ComponentType } from 'react';
import {
  Terminal, BookOpen, Zap, Shield,
  ShieldCheck, Github, Infinity, Lock, CheckCircle2,
  Compass, FolderOpen, FileText, Cpu, GitMerge, GitBranch, GitFork, Globe,
  Monitor, Code2, Bot,
} from 'lucide-react';
import type { SelectedEnvironment } from '../context/EnvironmentContext';

// ── Computed totals ───────────────────────────────────────────────────────────

// THI-118 — hardcoded to prevent the landing chunk from pulling in
// `commandCatalogue` / `curriculum` (≈ 41 kB gzip) on first paint. The
// landing page only needs the totals, not the full data. A drift test in
// `src/test/landingTotals.test.ts` re-imports both and fails if these
// constants get out of sync with the actual catalogue/curriculum.
export const TOTAL_LESSONS = 66;
export const TOTAL_COMMANDS = 82;
/** Count of environments with `status: 'active'` in `types/curriculum.ts`. */
export const ACTIVE_ENVIRONMENTS_COUNT = 3;

// ── Features ──────────────────────────────────────────────────────────────────

export const FEATURES = [
  {
    icon: Terminal,
    title: 'Émulateur terminal réel',
    description: 'Pratique les commandes dans un vrai terminal interactif — pas de la théorie, de la pratique.',
    color: 'text-emerald-400',
    border: 'border-emerald-500/20',
    bg: 'bg-emerald-500/5',
  },
  {
    icon: BookOpen,
    title: `${TOTAL_COMMANDS}+ commandes documentées`,
    description: 'Chaque commande avec syntaxe, exemples, erreurs courantes et variantes par environnement.',
    color: 'text-blue-400',
    border: 'border-blue-500/20',
    bg: 'bg-blue-500/5',
  },
  {
    icon: Zap,
    title: 'Progression sauvegardée',
    description: "Reprends exactement où tu t'es arrêté. Connexion optionnelle pour synchroniser entre appareils.",
    color: 'text-amber-400',
    border: 'border-amber-500/20',
    bg: 'bg-amber-500/5',
  },
  {
    icon: Shield,
    title: '100% gratuit & open source',
    description: "Pas d'inscription obligatoire, pas de paywall, pas de tracking agressif. Juste apprendre.",
    color: 'text-purple-400',
    border: 'border-purple-500/20',
    bg: 'bg-purple-500/5',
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
      '11 modules progressifs, de la navigation à l\'IA pour développer',
      'Un terminal où pratiquer : pipes, redirections, scripts, Git',
      `Une référence de ${TOTAL_COMMANDS}+ commandes, chaque exemple essayable`,
      'Linux, macOS et Windows : chaque leçon s\'adapte à ton système',
    ],
  },
  {
    group: 'En confiance',
    items: [
      'Gratuit, sans publicité, sans compte obligatoire',
      'Un tuteur IA optionnel avec ta propre clé',
      'Accessible au clavier et sur mobile, données protégées (RGPD)',
      'Chaque changement vérifié par plus de 3\u00a0000 tests',
    ],
  },
];

export const ROADMAP_IN_PROGRESS: readonly RoadmapGroup[] = [
  {
    group: 'Espaces enseignants et écoles',
    items: [
      'Des classes avec code d\'invitation pour tes élèves',
      'Un espace établissement pour valider ses enseignants',
    ],
  },
  {
    group: 'Des bases au niveau intermédiaire',
    items: [
      'Chercher, trier et découper du texte (find, sort, cut… déjà là ; diff arrive)',
      'Archives, disque, sed, awk, et les éditeurs nano et vim',
      'Enquêter dans des journaux, écrire ses premiers scripts',
      'Une mission finale sans indice, puis des pistes pour la suite',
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
    group: 'Personnaliser son terminal',
    items: [
      'Alias, invite de commande et couleurs à ton goût',
    ],
  },
  {
    group: 'En plusieurs langues',
    items: [
      'Anglais, néerlandais et allemand',
    ],
  },
  {
    group: 'Pour les écoles',
    items: [
      'Le suivi détaillé de la progression de chaque élève',
      'Intégration aux plateformes de cours (Moodle, Canvas…)',
      'Badges de compétences reconnus',
    ],
  },
];

// ── For teachers ─────────────────────────────────────────────────────────────

/** What the platform already offers a class. Planned items (per-student progress, LMS) stay in ROADMAP_PLANNED.
 * `soon` marks what is not open yet: the landing shows a clock there, never a tick. */
export const FOR_TEACHERS = [
  {
    title: 'Dès aujourd\'hui, sans rien demander',
    soon: false,
    description: "Tes élèves ouvrent le site et pratiquent tout de suite : aucun compte, aucune installation, toutes les leçons accessibles.",
  },
  {
    title: 'Bientôt : un espace enseignant',
    soon: true,
    description: "Créer une classe, partager un code d'invitation et voir qui l'a rejointe. Le suivi de la progression de chaque élève suivra.",
  },
  {
    title: 'Bientôt : un espace établissement',
    soon: true,
    description: "Une école, une université ou un centre de formation validera ses propres enseignants et ne verra que ses classes.",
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
  { icon: CheckCircle2, label: '3 000+ tests · CI verte', href: 'https://github.com/thierryvm/TerminalLearning/actions' },
] as const;

// ── Module icons map ──────────────────────────────────────────────────────────

export const MODULE_ICONS: Record<string, ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>> = {
  Compass,
  FolderOpen,
  FileText,
  Shield,
  Cpu,
  Code2,
  GitMerge,
  GitBranch,
  GitFork,
  Globe,
  Bot,
};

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
  { id: 'navigation', title: 'Navigation', description: 'Maîtrisez vos déplacements dans le système de fichiers', iconName: 'Compass', color: '#22c55e', level: 1, firstLessonId: 'orientation', lessonCount: 6 },
  { id: 'fichiers', title: 'Fichiers & Dossiers', description: 'Créez, copiez, déplacez et supprimez fichiers et répertoires', iconName: 'FolderOpen', color: '#3b82f6', level: 1, firstLessonId: 'mkdir', lessonCount: 5 },
  { id: 'lecture', title: 'Lecture de fichiers', description: 'Affichez, recherchez et analysez le contenu des fichiers', iconName: 'FileText', color: '#a855f7', level: 1, firstLessonId: 'cat', lessonCount: 4 },
  { id: 'permissions', title: 'Permissions', description: "Contrôlez l'accès aux fichiers et répertoires", iconName: 'Shield', color: '#f59e0b', level: 2, firstLessonId: 'comprendre-permissions', lessonCount: 5 },
  { id: 'processus', title: 'Processus', description: "Gérez les programmes en cours d'exécution", iconName: 'Cpu', color: '#ef4444', level: 2, firstLessonId: 'ps', lessonCount: 4 },
  { id: 'redirection', title: 'Redirection & Pipes', description: 'Chaînez les commandes et redirigez les flux de données', iconName: 'GitMerge', color: '#06b6d4', level: 2, firstLessonId: 'redirection-sortie', lessonCount: 4 },
  { id: 'variables', title: 'Variables & Scripts', description: "Maîtrisez les variables d'environnement, les fichiers de config et l'automatisation", iconName: 'Code2', color: '#f59e0b', level: 3, firstLessonId: 'env-vars', lessonCount: 6 },
  { id: 'reseau', title: 'Réseau & SSH', description: 'Testez la connectivité, effectuez des requêtes HTTP et connectez-vous à des serveurs distants', iconName: 'Globe', color: '#06b6d4', level: 3, firstLessonId: 'ping', lessonCount: 6 },
  { id: 'git', title: 'Git Fondamentaux', description: "Maîtrisez le contrôle de version avec Git — l'outil indispensable de tout développeur professionnel", iconName: 'GitBranch', color: '#f97316', level: 4, firstLessonId: 'git-init', lessonCount: 7 },
  { id: 'github-collaboration', title: 'GitHub & Collaboration', description: 'Synchronisez avec des dépôts distants, ouvrez des Pull Requests et collaborez comme en entreprise', iconName: 'GitFork', color: '#8b5cf6', level: 4, firstLessonId: 'git-remote', lessonCount: 7 },
  { id: 'ia-dev', title: "L'IA comme outil dev", description: "Maîtrisez l'IA comme amplificateur de vos compétences — du prompt au déploiement", iconName: 'Bot', color: '#a78bfa', level: 5, firstLessonId: 'ia-dev-intro', lessonCount: 12 },
];

// ── Stats bar ─────────────────────────────────────────────────────────────────

export const STATS = [
  { value: String(MODULE_PREVIEWS.length), label: 'Modules', icon: BookOpen },
  { value: String(TOTAL_LESSONS), label: 'Leçons', icon: FileText },
  { value: `${TOTAL_COMMANDS}+`, label: 'Commandes', icon: Terminal },
  { value: String(ACTIVE_ENVIRONMENTS_COUNT), label: 'Environnements', icon: Monitor },
];

// ── Competency levels per environment (hero section) ─────────────────────────

export const ENV_LEVELS: Record<SelectedEnvironment, {
  level: number;
  label: string;
  description: string;
  commands: string[];
  color: string;
  bg: string;
  border: string;
}[]> = {
  linux: [
    {
      level: 1,
      label: 'Navigation & fichiers',
      description: "Tu te déplaces, crées, copies et lis des fichiers — tu n'es plus perdu dans un terminal.",
      commands: ['pwd', 'ls', 'ls -la', 'cd', 'mkdir', 'touch', 'cp', 'mv', 'rm', 'cat', 'head', 'echo'],
      color: 'text-emerald-400', bg: 'bg-emerald-500/5', border: 'border-emerald-500/20',
    },
    {
      level: 2,
      label: 'Système & recherche',
      description: 'Tu surveilles les processus, filtres les contenus et chaînes les commandes — usage développeur quotidien.',
      commands: ['chmod', 'chown', 'ps aux', 'grep', 'grep -r', 'top', 'kill', 'killall', '|', '>', '>>', 'wc -l'],
      color: 'text-blue-400', bg: 'bg-blue-500/5', border: 'border-blue-500/20',
    },
    {
      level: 3,
      label: 'Automatisation & réseau',
      description: 'Tu écris des scripts, te connectes à distance et versionnes ton code avec Git.',
      commands: ['ssh', 'scp', 'curl', 'wget', 'ping', 'git', 'sudo', 'export', 'env', 'source', 'crontab -l', 'tee'],
      color: 'text-purple-400', bg: 'bg-purple-500/5', border: 'border-purple-500/20',
    },
  ],
  macos: [
    {
      level: 1,
      label: 'Navigation & fichiers',
      description: 'Tu te déplaces dans le système de fichiers macOS et ouvres des apps depuis le terminal.',
      commands: ['pwd', 'ls', 'ls -la', 'cd', 'mkdir', 'touch', 'cp', 'mv', 'rm', 'cat', 'open', 'echo'],
      color: 'text-emerald-400', bg: 'bg-emerald-500/5', border: 'border-emerald-500/20',
    },
    {
      level: 2,
      label: 'Système & recherche',
      description: 'Tu contrôles les processus, cherches dans les fichiers et chaînes les commandes.',
      commands: ['chmod', 'chown', 'ps aux', 'top', 'kill', 'grep', 'grep -r', 'head', 'tail', 'wc -l', '|', '>'],
      color: 'text-violet-400', bg: 'bg-violet-500/5', border: 'border-violet-500/20',
    },
    {
      level: 3,
      label: 'Réseau & automatisation',
      description: 'Tu te connectes à distance, télécharges des fichiers et versionnes ton code avec Git.',
      commands: ['ssh', 'scp', 'curl', 'wget', 'ping', 'git', 'export', 'env', 'source', 'tee'],
      color: 'text-purple-400', bg: 'bg-purple-500/5', border: 'border-purple-500/20',
    },
  ],
  windows: [
    {
      level: 1,
      label: 'Navigation & fichiers',
      description: 'Tu navigues dans PowerShell, crées et lis des fichiers — les bases solides de Windows.',
      commands: ['Get-Location', 'Set-Location', 'Get-ChildItem', 'dir', 'mkdir', 'New-Item', 'Get-Content', 'Copy-Item', 'Move-Item', 'Remove-Item', 'Write-Output', 'type'],
      color: 'text-emerald-400', bg: 'bg-emerald-500/5', border: 'border-emerald-500/20',
    },
    {
      level: 2,
      label: 'Système & recherche',
      description: "Tu gères les processus, cherches dans les fichiers et contrôles les droits d'accès.",
      commands: ['Get-Process', 'Stop-Process', 'tasklist', 'Select-String', '|', 'Get-Item', 'Get-Acl', 'icacls', 'Set-ExecutionPolicy', 'whoami', 'ping'],
      color: 'text-sky-400', bg: 'bg-sky-500/5', border: 'border-sky-500/20',
    },
    {
      level: 3,
      label: 'Développeur & automatisation',
      description: 'Tu télécharges des fichiers, lances des tâches en arrière-plan et versionnes ton code avec Git.',
      commands: ['Invoke-WebRequest', 'curl', 'ssh', 'git', '$env:PATH', 'Start-Job', 'Get-Help'],
      color: 'text-purple-400', bg: 'bg-purple-500/5', border: 'border-purple-500/20',
    },
  ],
};
