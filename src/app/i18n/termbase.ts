/**
 * Imposed vocabulary: when the French text of a lesson, a command page or a
 * career path uses one of these terms, its English translation must use the
 * English term opposite. One French term, one English term, everywhere: a
 * learner who reads "directory" in a lesson finds "directory" in the reference.
 *
 * Checked by src/test/i18n/ on every pair of French and English texts. A new
 * language adds a column here and gets the same checks.
 *
 * English spelling is British (initialise, analyse, organise), as on the home page.
 */
export interface Term {
  /** French forms, as a regular expression source (whole words). */
  fr: string;
  /** English forms accepted for it, as a regular expression source (whole words). */
  en: string;
}

export const TERMBASE: readonly Term[] = [
  // File system
  { fr: 'répertoires?', en: 'director(?:y|ies)' },
  { fr: 'dossiers?', en: 'folders?' },
  { fr: 'fichiers?', en: 'files?' },
  { fr: 'fichiers? cachés?', en: 'hidden files?' },
  { fr: 'chemins? (?:absolus?|relatifs?)', en: '(?:absolute|relative) paths?' },
  { fr: 'système de fichiers', en: 'file ?system' },
  // Shell
  { fr: 'terminal', en: 'terminal' },
  { fr: 'commandes?', en: 'commands?' },
  { fr: 'ligne de commande', en: 'command line' },
  { fr: 'options?', en: 'options?|flags?' },
  { fr: 'arguments?', en: 'arguments?' },
  { fr: 'pipes?|tubes?', en: 'pipes?|pip(?:ed|ing)' },
  { fr: 'redirections?', en: 'redirections?|redirect(?:s|ed|ing)?' },
  { fr: 'sortie', en: 'output' },
  { fr: 'scripts?', en: 'scripts?' },
  { fr: "variables? d['’]environnement", en: 'environment variables?' },
  { fr: 'arrière-plan', en: 'background' },
  // System
  { fr: 'processus', en: 'process(?:es)?' },
  { fr: 'permissions?', en: 'permissions?' },
  // « les droits root », « les droits administrateur »: English says rights there too.
  { fr: 'les droits', en: 'permissions?|rights' },
  // « code source propriétaire » (adjective) is proprietary code, not an owner.
  { fr: 'propriétaires?', en: 'owners?|ownership|proprietary' },
  { fr: 'privilèges?', en: 'privileges?' },
  { fr: 'mots? de passe', en: 'passwords?' },
  { fr: 'journal|journaux', en: 'logs?' },
  // Network
  { fr: 'réseaux?', en: 'networks?|networking' },
  { fr: 'serveurs?', en: 'servers?|serverless' },
  { fr: 'à distance|distante?s?', en: 'remote(?:ly)?' },
  { fr: 'clés? SSH', en: 'SSH keys?' },
  // Git
  { fr: 'dépôts?', en: 'repositor(?:y|ies)|repos?' },
  { fr: 'branches?', en: 'branch(?:es)?' },
  { fr: 'fusion(?:s|ner|nez|ne)?', en: 'merg(?:e|es|ed|ing)' },
  { fr: 'conflits?', en: 'conflicts?' },
  // The platform
  { fr: 'modules?', en: 'modules?' },
  { fr: 'leçons?', en: 'lessons?' },
  { fr: 'parcours', en: 'paths?' },
  { fr: 'simulateur', en: 'simulator' },
];

/** Names that are never translated: a French text that has one keeps it in English (capitals aside). */
export const NEVER_TRANSLATED: readonly string[] = [
  'Terminal Learning', 'Linux', 'macOS', 'Windows', 'PowerShell', 'Git', 'GitHub', 'SSH', 'Bash', 'zsh',
  'Pull Request', 'Claude Code', 'CSV', 'DNS', 'HTTP', 'CI/CD', 'DevOps', 'Unix', 'Python',
];
