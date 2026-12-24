/**
 * Wildcards as regular expressions that answer at once. Written `.*a.*a.*a`, a
 * pattern with thirty stars tries every way to share a long name between them:
 * the page freezes, and so does the server that replays the learner's commands.
 * The first place where a piece fits is always good enough for what follows,
 * so each star but the last keeps that place and never tries another.
 */

/** `*`: any letters. */
export const STAR = '\u0000';
/** `*` of `.gitignore`: any letters but `/`. */
export const SEGMENT_STAR = '\u0001';
/** Two stars and a `/`: any folders. */
export const FOLDERS = '\u0002';

/** The source of an expression whose stars were written with the marks above; it holds no group of its own. `first`: the shortest text it finds. */
export function starSource(marked: string, first = false): string {
  const parts = marked.replace(/\u0000+/g, STAR).replace(/\u0001+/g, SEGMENT_STAR).split(/([\u0000\u0001])/);
  let source = parts[0];
  for (let i = 1; i < parts.length; i += 2) {
    const any = parts[i] === STAR ? '.' : '[^/]';
    const last = i + 2 >= parts.length;
    source += last ? `${any}*${first ? '?' : ''}${parts[i + 1]}` : `(?=(${any}*?${parts[i + 1]}))\\${(i + 1) / 2}`;
  }
  return source;
}

/** A path against a pattern with FOLDERS marks: each piece starts where the one before ended, or in any folder after it. */
export function pathMatcher(marked: string): { test: (path: string) => boolean } {
  const pieces = marked.split(new RegExp(`${FOLDERS}+`));
  const regexes = pieces.map((p, i) => new RegExp(i < pieces.length - 1 ? starSource(p, true) : `${starSource(p)}$`, 'y'));
  return {
    test: (path) => {
      let from = 0;
      return regexes.every((re, i) => {
        let end = -1;
        for (let at = from; at >= 0; at = i ? path.indexOf('/', at) + 1 || -1 : -1) {
          re.lastIndex = at;
          if (re.test(path) && (end < 0 || re.lastIndex < end)) end = re.lastIndex;
          if (end >= 0 && at >= end) break;
        }
        from = end;
        return end >= 0;
      });
    },
  };
}
