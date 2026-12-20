/**
 * What two markdown files that advance line for line (a French original and
 * its English translation) are compared on: the kind of each line, its code
 * spans, its links, its figures. Shared by the story and the changelog.
 */
/** What a markdown line is, whatever it says. */
export function kind(line: string): string {
  if (line === '') return 'blank';
  if (/^---+$/.test(line)) return 'rule';
  if (/^```/.test(line)) return 'fence';
  const heading = /^(#{1,6}) /.exec(line);
  if (heading) return `h${heading[1].length}`;
  if (/^\s*[-*] /.test(line)) return 'item';
  if (/^\s*\d+\. /.test(line)) return 'numbered';
  if (/^> ?/.test(line)) return 'quote';
  if (/^\|/.test(line)) return 'row';
  return 'text';
}

export const codeSpans = (line: string) => line.match(/`[^`]+`/g) ?? [];
export const links = (line: string) => [...line.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
export const count = (line: string, re: RegExp) => (line.match(re) ?? []).length;
export const sorted = (list: string[]) => [...list].sort();

/**
 * The figures of a line, written the same way in both languages: no thousands
 * separator (26 600 / 26,600), a decimal point (2,5 / 2.5), no ordinal (1er / 1st).
 */
export function figures(line: string, locale: 'fr' | 'en'): string[] {
  let text = line.replace(/`[^`]+`/g, ' ').replace(/\]\([^)]+\)/g, ' ');
  text = locale === 'fr'
    ? text
      .replace(/\b(\d{1,2})h(\d{2})?\b/g, (_, h: string, m?: string) => ` ${Number(h)} ${m ?? ''} `)
      .replace(/(\d)\s(\d{3})\b/g, '$1$2')
      .replace(/(\d),(\d)/g, '$1.$2')
    : text
      // 8:40 pm is 20h40: the hour is compared on the 24-hour clock.
      .replace(/\b(\d{1,2})(?::(\d{2}))? ?(am|pm)\b/g, (_, h: string, m: string | undefined, half: string) =>
        ` ${(Number(h) % 12) + (half === 'pm' ? 12 : 0)} ${m ?? ''} `)
      .replace(/(\d),(\d{3})\b/g, '$1$2');
  return text.match(/\d+(?:\.\d+)?/g) ?? [];
}
