/** The conflict lesson: one title made of the two, written by hand in index.html. */
import type { TerminalState } from './commands/types';
import { hasConflictMarkers, repoFile } from './exerciseSteps';
import { versionOf } from './gitChecks';

export const CONFLICT_BRANCH = 'feature/nouvelle-feature';
const PAGE = 'index.html';
/** The dash of the title is hard to type: a plain one does as well. */
const BOTH = /^\s*<title>\s*nouvelle-feature\s*[—–-]\s*Mon App v2\s*<\/title>\s*$/;
const TITLE = /<\/?title>/;

const withoutTitle = (text: string): string => text.split('\n').filter((l) => !TITLE.test(l)).map((l) => l.trim()).filter(Boolean).join('\n');

/** One title that keeps something of each side, no marker, and the rest of the page as it was. */
export function combined(state: TerminalState, text: string | null | undefined): boolean {
  if (!text || hasConflictMarkers(text)) return false;
  const titles = text.split('\n').filter((l) => TITLE.test(l));
  return titles.length === 1 && BOTH.test(titles[0])
    && withoutTitle(text) === withoutTitle(versionOf(state, CONFLICT_BRANCH, PAGE) ?? '');
}

/** What is still wrong in the file on disk; nothing while the learner has not touched it. */
export function stillWrong(state: TerminalState): string | undefined {
  if (!state.git?.merge) return undefined;
  const text = repoFile(state, PAGE);
  if (text === null) return 'index.html a disparu. git merge --abort annule la fusion et remet la page : on reprend alors à l\'étape 1.';
  if (combined(state, text)) return undefined;
  const titles = text.split('\n').filter((l) => TITLE.test(l));
  const marks = text.split('\n').filter((l) => /^(<{7}|={7}|>{7})( |$)/.test(l)).length;
  if (marks === 3 && titles.length === 2) {
    return state.git.merge.conflicts[PAGE] ? undefined
      : 'index.html contient encore les marqueurs <<<<<<< : Git a accepté le git add sans rien dire, et le prochain commit enregistrerait le conflit tel quel. Corrigez le fichier dans l\'éditeur, puis préparez-le de nouveau.';
  }
  if (marks) return 'Il reste des marqueurs de Git dans index.html. Les trois lignes `<<<<<<<`, `=======` et `>>>>>>>` doivent partir, en entier.';
  if (titles.length !== 1) return `index.html doit garder une seule ligne \`<title>\`. Il y en a ${titles.length}.`;
  if (!BOTH.test(titles[0])) return 'Les marqueurs ont disparu, mais le titre ne garde pas un peu des deux versions. Rouvrez le fichier et comparez avec la consigne, à la lettre près.';
  return 'Le titre est bon, mais une autre ligne de la page a changé en route. Remettez-la, ou annulez la fusion avec git merge --abort et recommencez.';
}
