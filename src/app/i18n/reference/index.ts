import type { CategoryMeta, EnrichedCommand, OfficialDoc } from '../../types/curriculum';
import type { Locale } from '../locale';
import type { CategoryEn, CommandEn } from './types';
import { navigation, fichiers, lecture, search } from './basics';
import { systeme, permissions, processus, redirection, archives } from './system';
import { variables, reseau, git, githubCollaboration } from './advanced';

/**
 * English of the command Reference, one entry per category of
 * data/commandCatalogue.ts, under the same id. A test (reference.test.tsx)
 * fails as soon as a command, an example or an error has no English.
 */
export const REFERENCE_EN: Record<string, CategoryEn> = {
  navigation,
  fichiers,
  lecture,
  search,
  systeme,
  permissions,
  processus,
  redirection,
  archives,
  variables,
  reseau,
  git,
  'github-collaboration': githubCollaboration,
};

/** The few French words of the labels of the official documentation links. */
const DOC_WORDS: [RegExp, string][] = [
  [/\(officiel\)/g, '(official)'],
  [/manpage officielle/g, 'official manpage'],
  [/— manuel$/g, '— manual'],
];

export function localizeDocLabel(label: string, locale: Locale): string {
  if (locale !== 'en') return label;
  return DOC_WORDS.reduce((text, [french, english]) => text.replace(french, english), label);
}

function localizeDocs(docs: OfficialDoc[] | undefined, locale: Locale): OfficialDoc[] | undefined {
  return docs?.map((doc) => ({ ...doc, label: localizeDocLabel(doc.label, locale) }));
}

/**
 * The placeholders of a command form (`rm fichier.txt`, `sudo commande`): the
 * only French words of a line that is otherwise code. One English word per
 * French word, everywhere; a test holds the hand-written English syntax lines
 * to this table.
 */
export const PLACEHOLDERS: Readonly<Record<string, string>> = {
  'fichier-config': 'config-file',
  nomcommande: 'commandname',
  fichiers: 'files',
  fichier: 'file',
  dossier: 'folder',
  commande: 'command',
  chemin: 'path',
  motif: 'pattern',
  ancien: 'old',
  nouveau: 'new',
  texte: 'text',
  nom: 'name',
  NOM: 'NAME',
  paquet: 'package',
  valeur: 'value',
  serveur: 'server',
  séparateur: 'separator',
  champs: 'fields',
  utilisateur: 'user',
  longueur: 'length',
  octets: 'bytes',
  niveau: 'level',
  nombre: 'number',
  lignes: 'lines',
  ligne: 'line',
  compte: 'account',
  groupe: 'group',
  hote: 'host',
  domaine: 'domain',
  clé: 'key',
  branche: 'branch',
};

const PLACEHOLDER = new RegExp(
  `(?<![\\p{L}])(?:${Object.keys(PLACEHOLDERS).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`,
  'gu',
);

/** A command form with its placeholders in English: options, names and symbols stay as typed. */
export function localizePlaceholders(form: string): string {
  return form.replace(PLACEHOLDER, (word) => PLACEHOLDERS[word] ?? word);
}

/**
 * The English text laid over the French command. What a learner really types
 * stays as it is: the example command lines (they run in the simulator, on
 * its French practice files) and every option. Only the placeholders of the
 * generic forms (syntax, variants by system) are put in English.
 */
function overlay<T extends EnrichedCommand>(cmd: T, en: CommandEn | undefined): T {
  if (!en) return cmd;
  return {
    ...cmd,
    name: en.name ?? cmd.name,
    syntax: en.syntax ?? cmd.syntax,
    variants: cmd.variants.map((variant) => ({ ...variant, command: localizePlaceholders(variant.command) })),
    summary: en.summary,
    commonErrors: cmd.commonErrors.map((error, i) => en.errors[i] ?? error),
    examples: cmd.examples.map((example, i) => ({ ...example, explanation: en.examples[i] ?? example.explanation })),
    officialDocs: localizeDocs(cmd.officialDocs, 'en'),
  };
}

/** A command of the catalogue in the reader's language. */
export function localizeCommand<T extends EnrichedCommand>(categoryId: string, cmd: T, locale: Locale): T {
  if (locale !== 'en') return cmd;
  return overlay(cmd, REFERENCE_EN[categoryId]?.commands[cmd.id]);
}

/** The name of a category in the reader's language. */
export function localizeCategoryLabel(category: Pick<CategoryMeta, 'id' | 'label'>, locale: Locale): string {
  if (locale !== 'en') return category.label;
  return REFERENCE_EN[category.id]?.label ?? category.label;
}

/** A whole category (label, exercise ideas, commands) in the reader's language. */
export function localizeCategory(category: CategoryMeta, locale: Locale): CategoryMeta {
  if (locale !== 'en') return category;
  const en = REFERENCE_EN[category.id];
  if (!en) return category;
  return {
    ...category,
    label: en.label,
    exerciseIdeas: category.exerciseIdeas.map((idea, i) => en.ideas[i] ?? idea),
    commands: category.commands.map((cmd) => overlay(cmd, en.commands[cmd.id])),
  };
}

/** A command of the Reference pages, with the name of its category, in the reader's language. */
export function localizeFlatCommand<T extends EnrichedCommand & { categoryId: string; categoryLabel: string }>(
  cmd: T,
  locale: Locale,
): T {
  if (locale !== 'en') return cmd;
  return {
    ...localizeCommand(cmd.categoryId, cmd, locale),
    categoryLabel: REFERENCE_EN[cmd.categoryId]?.label ?? cmd.categoryLabel,
  };
}
