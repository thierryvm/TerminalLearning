/**
 * Checks shared by every translated part of the site (src/app/i18n/).
 * They compare a French text with its translation and answer four questions:
 * is anything missing, is any French left, did a technical element change,
 * and is the imposed vocabulary respected?
 */
import { NEVER_TRANSLATED, TERMBASE } from '../../app/i18n/termbase';

export interface Pair {
  /** Where the text lives, for the failure message. */
  key: string;
  fr: string;
  en: string;
}

const SAMPLE = 7;

/** Every text of a dictionary by its path. A function entry is called with sample values. */
export function flatten(value: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  const visit = (v: unknown, key: string) => {
    if (typeof v === 'string') out.set(key, v);
    else if (typeof v === 'function') {
      const args = Array.from({ length: v.length }, () => SAMPLE);
      let text: unknown;
      try {
        text = (v as (...a: unknown[]) => unknown)(...args);
      } catch {
        text = (v as (...a: unknown[]) => unknown)(...args.map(String));
      }
      visit(text, key);
    } else if (Array.isArray(v)) v.forEach((item, i) => visit(item, `${key}[${i}]`));
    else if (v && typeof v === 'object') {
      for (const [k, child] of Object.entries(v)) visit(child, key ? `${key}.${k}` : k);
    }
  };
  visit(value, prefix);
  return out;
}

/** The texts of two dictionaries side by side. Throws if one has a key the other lacks. */
export function pairsOf(fr: unknown, en: unknown, prefix = ''): Pair[] {
  const a = flatten(fr, prefix);
  const b = flatten(en, prefix);
  const missing = [...a.keys()].filter((k) => !b.has(k)).map((k) => `en lacks ${k}`);
  const extra = [...b.keys()].filter((k) => !a.has(k)).map((k) => `fr lacks ${k}`);
  if (missing.length || extra.length) throw new Error([...missing, ...extra].join('\n'));
  return [...a.entries()].map(([key, text]) => ({ key, fr: text, en: b.get(key) as string }));
}

const word = (source: string, flags = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${source})(?![\\p{L}\\p{N}_-])`, flags);

/** Inline code, addresses and file paths: never prose, so never checked as prose. */
function prose(text: string): string {
  return text
    .replace(/`[^`]*`/g, '§')
    .replace(/https?:\/\/\S+/g, '§')
    .replace(/(?<![\p{L}])[~.]?\/[\w./-]+/gu, '§');
}

const FRENCH_WORDS = [
  'le', 'les', 'des', 'une', 'et', 'ou', 'où', 'avec', 'dans', 'sur', 'vers', 'chez', 'entre', 'depuis',
  'tu', 'tes', 'vous', 'votre', 'vos', 'nous', 'notre', 'leur', 'leurs', 'cette', 'ces', 'qui', 'que',
  'sont', 'très', 'être', 'avoir', 'faire', 'mais', 'donc', 'comme', 'aussi', 'puis', 'ici', 'voici',
  'tous', 'toutes', 'chaque', 'bientôt', 'gratuit', 'gratuite', 'gratuits', 'gratuitement',
  'fichier', 'fichiers', 'dossier', 'dossiers', 'répertoire', 'répertoires', 'commande', 'commandes',
  'leçon', 'leçons', 'parcours', 'exercice', 'exercices', 'accueil', 'métier', 'métiers',
];
const FRENCH_WORD = word(FRENCH_WORDS.join('|'), 'giu');
const FRENCH_LETTER = /[\p{L}'’-]*[àâäçéèêëîïôöùûüÿœæ][\p{L}'’-]*/giu;
/** French typography: a space before : ; ? ! and guillemets. */
const FRENCH_PUNCTUATION = /\s[:;?!](?=\s|$)|[«»]/gu;

/**
 * Traces of French in a text that should be English: French-only words,
 * accented words and French punctuation. `allow` lists exceptions (a name, a
 * loanword such as "résumé"), compared without case.
 */
export function frenchLeftovers(text: string, allow: readonly string[] = []): string[] {
  const allowed = new Set(allow.map((a) => a.toLowerCase()));
  const body = prose(text);
  const hits = [
    ...(body.match(FRENCH_WORD) ?? []),
    ...(body.match(FRENCH_LETTER) ?? []),
    ...(body.match(FRENCH_PUNCTUATION) ?? []).map((p) => `French punctuation "${p.trim()}"`),
  ];
  return [...new Set(hits)].filter((h) => !allowed.has(h.toLowerCase()));
}

const sorted = (list: string[]) => [...list].sort();
const codeSpans = (text: string) => text.match(/`[^`]*`/g) ?? [];
const urls = (text: string) => text.match(/https?:\/\/[^\s)]+/g) ?? [];
/** Numbers, with "26 600" and "26,600" read as the same number. */
const numbers = (text: string) =>
  (text.replace(/`[^`]*`/g, ' ').replace(/(\d)[   ,](?=\d{3}(?!\d))/g, '$1').match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) =>
    n.replace(',', '.'),
  );
const count = (text: string, piece: string) => text.split(piece).length - 1;

/**
 * What a translation must leave untouched: inline code (commands, options,
 * file names), addresses, numbers, bold markers and product names.
 */
export function brokenInvariants({ fr, en }: Pair): string[] {
  const problems: string[] = [];
  const same = (what: string, a: string[], b: string[]) => {
    if (JSON.stringify(sorted(a)) !== JSON.stringify(sorted(b))) {
      problems.push(`${what}: fr ${JSON.stringify(a)} / en ${JSON.stringify(b)}`);
    }
  };
  same('inline code', codeSpans(fr), codeSpans(en));
  same('links', urls(fr), urls(en));
  same('numbers', numbers(fr), numbers(en));
  if (count(fr, '**') !== count(en, '**')) problems.push('bold markers (**) differ');
  for (const name of NEVER_TRANSLATED) {
    if (word(name).test(fr) && !word(name).test(en)) problems.push(`"${name}" is missing in English`);
  }
  return problems;
}

/** Imposed terms the French text uses and the English text does not render with the agreed word. */
export function termViolations({ fr, en }: Pair): string[] {
  const frBody = prose(fr);
  const enBody = prose(en);
  return TERMBASE.filter((t) => word(t.fr).test(frBody) && !word(t.en).test(enBody)).map(
    (t) => `French uses /${t.fr}/, English must use /${t.en}/`,
  );
}

/** A text of several words that reads the same in both languages was probably not translated. */
export function untranslated({ fr, en }: Pair): boolean {
  return fr === en && prose(fr).trim().split(/\s+/).length > 3;
}

/**
 * Every problem of a list of pairs, one line each, ready for expect(...).toEqual([]).
 * `sameInBoth` lists the texts that are rightly identical (a book title, an English phrase used in French).
 */
export function auditPairs(
  pairs: Pair[],
  options: { allow?: readonly string[]; terms?: boolean; sameInBoth?: readonly string[] } = {},
): string[] {
  const problems: string[] = [];
  for (const pair of pairs) {
    const found = [
      ...frenchLeftovers(pair.en, options.allow).map((h) => `French left in English: ${h}`),
      ...brokenInvariants(pair),
      ...(options.terms === false ? [] : termViolations(pair)),
      ...(untranslated(pair) && !options.sameInBoth?.includes(pair.en) ? ['same text in both languages'] : []),
      ...(pair.en.trim() === '' && pair.fr.trim() !== '' ? ['empty translation'] : []),
    ];
    for (const f of found) problems.push(`${pair.key} — ${f}\n    fr: ${pair.fr}\n    en: ${pair.en}`);
  }
  return problems;
}

/** A page without its words: every element's tag and classes, nested. Same in every language. */
export function skeleton(el: Element): string {
  const children = Array.from(el.children).map(skeleton).join('');
  return `<${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}">${children}</>`;
}

/** The visible and spoken words of a rendered page: text, aria-labels, titles and alt texts. */
export function wordsOf(el: Element): string {
  const attrs = Array.from(el.querySelectorAll('[aria-label],[title],[alt],[placeholder]')).flatMap((node) =>
    ['aria-label', 'title', 'alt', 'placeholder'].map((a) => node.getAttribute(a) ?? ''),
  );
  const texts: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === 3) texts.push(node.textContent ?? '');
    else node.childNodes.forEach(walk);
  };
  walk(el);
  // A zero-width separator: "<strong>Tip</strong>: …" must not read as "Tip : …" (French spacing).
  return [...texts, ...attrs].join('\u200b');
}
