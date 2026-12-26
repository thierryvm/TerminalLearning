import type { ManualLanguage } from './types';

/** The titles and fixed sentences of the pages. */
export const HEADINGS = {
  fr: {
    name: 'NOM', brief: 'EN BREF', examples: 'EXEMPLES', synopsis: 'SYNTAXE', options: 'TOUTES LES OPTIONS', status: 'CODE DE RETOUR', see: 'VOIR AUSSI', about: 'À PROPOS DE CETTE PAGE',
    here: '✓ : fonctionne dans ce terminal d\'entraînement. Les autres sont là pour le jour où vous serez sur une vraie machine.',
    keysHere: '✓ : fonctionne dans cet éditeur d\'entraînement. Les autres sont celles du vrai programme.',
    source: (version: string, url: string) => `Toutes les options de ${version}, expliquées par Terminal Learning. Le manuel officiel, en anglais : ${url}`,
    keysSource: (version: string, url: string) => `Raccourcis de ${version}, expliqués par Terminal Learning. La documentation officielle, en anglais : ${url}`,
    more: (command: string) => `Pour lire le manuel complet page par page : ${command}`,
    macHelp: (name: string) => `Sur un Mac, --help ne montre que la syntaxe de ${name}. Son manuel complet : man ${name}`,
    winRemarks: (name: string) => [
      `Les exemples : Get-Help ${name} -Examples`,
      `Chaque paramètre expliqué : Get-Help ${name} -Detailed`,
      `Tout, page par page : help ${name} -Full`,
    ],
    winSource: (url: string) => `Les paramètres de PowerShell 7.7, expliqués par Terminal Learning. L'aide officielle : ${url}`,
    winNew: 'Sur un PC neuf, lancez une fois Update-Help pour télécharger l\'aide complète.',
    online: (url: string) => `Sur un vrai PC, cette option ouvre votre navigateur ici : ${url}`,
    noParameter: (name: string, parameter: string) => `Get-Help: Aucun paramètre de ${name} ne porte le nom ${parameter}.`,
    also: 'Autres noms',
    yes: 'oui', no: 'non',
    required: 'Obligatoire', position: 'Sans son nom', positionAt: (n: number) => `oui, en position ${n + 1}`, pipeline: 'Reçoit le pipe', byName: 'oui, une propriété du même nom', byValue: 'oui',
  },
  en: {
    name: 'NAME', brief: 'IN SHORT', examples: 'EXAMPLES', synopsis: 'SYNOPSIS', options: 'ALL THE OPTIONS', status: 'EXIT STATUS', see: 'SEE ALSO', about: 'ABOUT THIS PAGE',
    here: '✓: works in this practice terminal. The others are there for the day you are on a real machine.',
    keysHere: '✓: works in this practice editor. The others are those of the real program.',
    source: (version: string, url: string) => `All the options of ${version}, explained by Terminal Learning. The official manual: ${url}`,
    keysSource: (version: string, url: string) => `Shortcuts of ${version}, explained by Terminal Learning. The official documentation: ${url}`,
    more: (command: string) => `To read the full manual page by page: ${command}`,
    macHelp: (name: string) => `On a Mac, --help only shows the syntax of ${name}. Its full manual: man ${name}`,
    winRemarks: (name: string) => [
      `The examples: Get-Help ${name} -Examples`,
      `Each parameter explained: Get-Help ${name} -Detailed`,
      `Everything, page by page: help ${name} -Full`,
    ],
    winSource: (url: string) => `The parameters of PowerShell 7.7, explained by Terminal Learning. The official help: ${url}`,
    winNew: 'On a new PC, run Update-Help once to download the full help.',
    online: (url: string) => `On a real PC, this option opens your browser here: ${url}`,
    noParameter: (name: string, parameter: string) => `Get-Help: No parameter of ${name} is called ${parameter}.`,
    also: 'Other names',
    yes: 'yes', no: 'no',
    required: 'Required', position: 'Without its name', positionAt: (n: number) => `yes, in position ${n + 1}`, pipeline: 'Takes the pipe', byName: 'yes, a property of the same name', byValue: 'yes',
  },
} satisfies Record<ManualLanguage, unknown>;
