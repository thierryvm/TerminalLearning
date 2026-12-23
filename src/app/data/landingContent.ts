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
export const TOTAL_LESSONS = 68;
export const TOTAL_COMMANDS = 81;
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
    group: 'Curriculum',
    items: [
      '11 modules progressifs (navigation → IA pour dev)',
      'Terminal interactif : pipes, redirections, scripts',
      `Référence enrichie (${TOTAL_COMMANDS}+ commandes), exemples expliqués à essayer dans le terminal`,
      'Parcours guidé par niveaux + Dashboard de progression',
    ],
  },
  {
    group: 'Multi-OS',
    items: [
      'Linux / macOS / Windows — sélection + adaptation par OS',
      'Chemins Windows natifs dans PowerShell (\\, C:\\Users)',
      'Partage natif (Web Share API)',
      'Guide d\'installation de l\'app (iOS / Android / ordinateur)',
    ],
  },
  {
    group: 'Tuteur IA',
    items: [
      'Multi-rôles cloisonnés (élève / enseignant / institution / super-admin)',
      'Ta propre clé (BYOK) : OpenRouter, Anthropic, Gemini',
      'Onboarding clé chiffrée (AES-GCM opt-in) + consent RGPD',
      'Audit IA security 9.2/10 (24 mai 2026)',
    ],
  },
  {
    group: 'Plateforme B2B',
    items: [
      'Espace enseignant — classes, code invitation, dashboard élèves',
      'Espace institution_admin — approbation enseignants + isolation cross-institution',
      'Panel super-admin — santé de la base, activité, signalements',
      'Signalement de bug intégré (capture d\'écran incluse)',
    ],
  },
  {
    group: 'Qualité',
    items: [
      'Accessibilité WCAG 2.2 (cibles tactiles 44 px, focus visible, safe-area iOS)',
      'Sécurité durcie (CSP SHA-256, rate limiting, endpoints gated)',
      'Âge minimum vérifié à l\'inscription (RGPD mineurs)',
      'Git réaliste : vraies branches, fusions et conflits',
      'Chaque changement vérifié : 2 900+ tests + 21 agents d\'audit',
    ],
  },
];

export const ROADMAP_IN_PROGRESS: readonly RoadmapGroup[] = [
  {
    group: 'Grand check-up qualité',
    items: [
      'Terminal fidèle à un vrai shell (bash et PowerShell)',
      'Chaque exemple de leçon identique à ce que le terminal affiche',
      'Messages d\'erreur PowerShell réalistes',
      'Chaque commande des leçons exécutable dans le terminal (find, sort, diff, tar…)',
    ],
  },
  {
    group: 'Curriculum',
    items: [
      'Exercices en plusieurs étapes, vérifiés sur l\'état du terminal (déjà : les gestes de base de Git et la résolution d\'un conflit)',
      'Une variante PowerShell pour chaque leçon',
    ],
  },
  {
    group: 'Des bases au niveau intermédiaire',
    items: [
      'Chercher, trier, compter et découper : sort, uniq, cut, find, xargs et les jokers (*, ?, [...]) ont leurs leçons ; diff arrive',
      'Archives et disque, sed et awk, les éditeurs nano et vim',
      'Enquêter dans des journaux, écrire ses premiers scripts',
      'Une mission finale sans indice, puis une page « Et après ? » vers des labos gratuits pour chaque métier',
    ],
  },
];

export const ROADMAP_PLANNED: readonly RoadmapGroup[] = [
  {
    group: 'Personnaliser son terminal',
    items: [
      'Profil, alias et fonctions ($PROFILE, .bashrc, .zshrc)',
      'Une invite qui montre le dossier, la branche Git, la version de Node',
      'Couleurs, Starship et Oh My Posh, et ta config à emporter',
    ],
  },
  {
    group: 'Internationalisation',
    items: [
      'FR / NL / EN / DE — Belgique tri-lingue',
      'Traductions tuteur IA staff + curriculum',
    ],
  },
  {
    group: 'Gamification & UX',
    items: [
      'Badges & Open Badges 3.0 (CEFR + EQF)',
      'Révisions intelligentes',
    ],
  },
  {
    group: 'Écoles & tuteur IA',
    items: [
      'Intégration LMS (LTI 1.3 : Moodle, Canvas…)',
      'Tuteur IA V1.5 — modèles filtrés par rôle, isolation Web Worker',
    ],
  },
  {
    group: 'Après le parcours principal',
    items: [
      'Mode histoire : suivre un personnage, chaque leçon devient une scène',
      'Un premier module en pilote, avant d\'illustrer tout le parcours',
    ],
  },
];

// ── Supporters (Hall of Fame) ─────────────────────────────────────────────────

export const SUPPORTERS: string[] = [
  // Populated when Hall of Fame is active
];

// ── Trust badges ──────────────────────────────────────────────────────────────

// Points to the production URL intentionally — the badge is proof of the live site's rating.
const SECURITY_HEADERS_PROOF_URL = 'https://securityheaders.com/?q=https%3A%2F%2Fterminallearning.dev%2Fapp&followRedirects=on';

export const TRUST_BADGES = [
  { icon: ShieldCheck, label: 'A+ Security Rating', href: SECURITY_HEADERS_PROOF_URL },
  { icon: Github, label: '100% Open Source', href: 'https://github.com/thierryvm/TerminalLearning' },
  { icon: Infinity, label: 'Free Forever', href: undefined },
  { icon: Lock, label: 'GDPR Compliant', href: undefined },
  { icon: CheckCircle2, label: '2 900+ tests · CI verte', href: 'https://github.com/thierryvm/TerminalLearning/actions' },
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
  { id: 'fichiers', title: 'Fichiers & Dossiers', description: 'Créez, copiez, déplacez et supprimez fichiers et répertoires', iconName: 'FolderOpen', color: '#3b82f6', level: 1, firstLessonId: 'mkdir', lessonCount: 6 },
  { id: 'lecture', title: 'Lecture de fichiers', description: 'Affichez, recherchez et analysez le contenu des fichiers', iconName: 'FileText', color: '#a855f7', level: 1, firstLessonId: 'cat', lessonCount: 4 },
  { id: 'permissions', title: 'Permissions', description: "Contrôlez l'accès aux fichiers et répertoires", iconName: 'Shield', color: '#f59e0b', level: 2, firstLessonId: 'comprendre-permissions', lessonCount: 5 },
  { id: 'processus', title: 'Processus', description: "Gérez les programmes en cours d'exécution", iconName: 'Cpu', color: '#ef4444', level: 2, firstLessonId: 'ps', lessonCount: 4 },
  { id: 'redirection', title: 'Redirection & Pipes', description: 'Chaînez les commandes et redirigez les flux de données', iconName: 'GitMerge', color: '#06b6d4', level: 2, firstLessonId: 'redirection-sortie', lessonCount: 5 },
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
      commands: ['chmod', 'chown', 'ps aux', 'grep', 'grep -r', 'find', 'sort', 'uniq', 'cut', 'top', 'kill', 'killall', '|', '>', '>>', 'wc -l'],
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
      commands: ['chmod', 'chown', 'ps aux', 'top', 'kill', 'grep', 'grep -r', 'find', 'sort', 'uniq', 'cut', 'head', 'tail', 'wc -l', '|', '>'],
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
      commands: ['Get-Process', 'Stop-Process', 'tasklist', 'Select-String', 'Sort-Object', 'Group-Object', '|', 'Get-Item', 'Get-Acl', 'icacls', 'Set-ExecutionPolicy', 'whoami', 'ping'],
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
