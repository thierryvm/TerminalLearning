import type { Locale } from '../locale';

/**
 * The words of the Reference pages themselves (headings, labels, notices), in
 * each language. The text of the commands is in data/commandCatalogue.ts
 * (French) and in ./index.ts (English).
 */
export interface ReferenceCopy {
  title: string;
  count: (n: number) => string;
  searchPlaceholder: string;
  all: string;
  available: (os: string) => string;
  unavailable: (os: string) => string;
  fullPage: (name: string) => string;
  noResult: (search: string) => string;
  onYourEnvironment: (os: string) => string;
  compatibility: string;
  recommendedFor: string;
  syntax: string;
  notSimulated: string;
  examples: string;
  variants: string;
  commonErrors: string;
  officialSources: string;
  opensInNewTab: (label: string) => string;
  allCommands: string;
  shownFor: (os: string) => string;
  notFoundTitle: string;
  practise: string;
}

export const REFERENCE_COPY: Record<Locale, ReferenceCopy> = {
  fr: {
    title: 'Référence des commandes',
    count: (n) => `${n} commande${n > 1 ? 's' : ''} sur ton environnement`,
    searchPlaceholder: 'Rechercher une commande...',
    all: 'Tous',
    available: (os) => `Disponible sur ${os}`,
    unavailable: (os) => `Indisponible sur ${os}`,
    fullPage: (name) => `Fiche complète de ${name}`,
    noResult: (search) => `Aucune commande trouvée pour “${search}”`,
    onYourEnvironment: (os) => `Sur ton environnement (${os})`,
    compatibility: 'Compatibilité',
    recommendedFor: 'Recommandé pour',
    syntax: 'Syntaxe',
    notSimulated:
      "Cette commande n'est pas encore simulée dans le terminal des leçons : essaie-la dans le terminal de ton ordinateur.",
    examples: 'Exemples',
    variants: 'Variantes par système',
    commonErrors: 'Erreurs courantes',
    officialSources: 'Sources officielles',
    opensInNewTab: (label) => `${label} (ouvre dans un nouvel onglet)`,
    allCommands: 'Toutes les commandes',
    shownFor: (os) => `Affiché pour ${os}. Change d'environnement dans le menu pour voir les autres variantes.`,
    notFoundTitle: 'Commande introuvable — Terminal Learning',
    practise: 'Apprendre et s\'exercer dans le terminal',
  },
  en: {
    title: 'Command reference',
    count: (n) => `${n} command${n === 1 ? '' : 's'} in your environment`,
    searchPlaceholder: 'Search for a command...',
    all: 'All',
    available: (os) => `Available on ${os}`,
    unavailable: (os) => `Not available on ${os}`,
    fullPage: (name) => `Full page for ${name}`,
    noResult: (search) => `No command found for “${search}”`,
    onYourEnvironment: (os) => `In your environment (${os})`,
    compatibility: 'Compatibility',
    recommendedFor: 'Recommended for',
    syntax: 'Syntax',
    notSimulated:
      "This command is not simulated yet in the lesson terminal: try it in your computer's terminal.",
    examples: 'Examples',
    variants: 'Variants by system',
    commonErrors: 'Common mistakes',
    officialSources: 'Official sources',
    opensInNewTab: (label) => `${label} (opens in a new tab)`,
    allCommands: 'All commands',
    shownFor: (os) => `Shown for ${os}. Change environment in the menu to see the other variants.`,
    notFoundTitle: 'Command not found — Terminal Learning',
    practise: 'Learn and practise in the terminal',
  },
};
