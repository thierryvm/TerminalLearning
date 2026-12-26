/**
 * A short reminder of what an exercise reuses from earlier lessons (request
 * @thierry, 25/12/2026: at step 2 of a help desk lesson, he no longer knew what
 * `~`, `/` and `>` were, nor where he had learned them).
 *
 * Nothing is written lesson by lesson: the answer of each step says what the
 * exercise needs, the theory of the lesson says what it already explains, and
 * the difference is reminded, with a link to the lesson that taught it. So a new
 * lesson is covered as soon as it exists. reminders.test.ts checks that no
 * program of an answer is left without theory or reminder, and that no example
 * is the answer.
 */
import { getLessonById, type EnvId, type Lesson } from '../curriculum';
import { exerciseSteps, exerciseTexts } from '../exerciseSteps';
import { stepAnswer } from '../lessonSolutions';
import { FILES } from './files';
import { SHELL } from './shell';
import { TOOLS } from './tools';
import { on, type ReminderNote } from './types';

const HOME: ReminderNote = {
  id: 'home',
  lesson: 'navigation/cd',
  uses: /~/,
  example: '~/photos/ete.jpg',
  fr: {
    linux: 'Votre **dossier personnel** est celui où le terminal s\'ouvre : `/home/user`. Le tilde `~` est son nom court, et la barre `/` sépare les dossiers. Cet exemple se lit : le fichier `ete.jpg`, dans `photos`, dans votre dossier personnel. À ne pas confondre avec la **racine**, `/` tout seul, qui contient tout le disque.',
    macos: 'Votre **dossier personnel** est celui où le terminal s\'ouvre : `/Users/user`. Le tilde `~` est son nom court, et la barre `/` sépare les dossiers. Cet exemple se lit : le fichier `ete.jpg`, dans `photos`, dans votre dossier personnel. À ne pas confondre avec la **racine**, `/` tout seul, qui contient tout le disque.',
    windows: 'Votre **dossier personnel** est celui où le terminal s\'ouvre : `C:\\Users\\user`. Le tilde `~` est son nom court, et la barre sépare les dossiers. Cet exemple se lit : le fichier `ete.jpg`, dans `photos`, dans votre dossier personnel. À ne pas confondre avec la racine du disque, `C:\\`, qui contient tout.',
  },
  en: {
    linux: 'Your **home folder** is the one the terminal opens in: `/home/user`. The tilde `~` is its short name, and the slash `/` separates the folders. This example reads: the file `ete.jpg`, in `photos`, in your home folder. Not to be confused with the **root**, `/` alone, which contains the whole disk.',
    macos: 'Your **home folder** is the one the terminal opens in: `/Users/user`. The tilde `~` is its short name, and the slash `/` separates the folders. This example reads: the file `ete.jpg`, in `photos`, in your home folder. Not to be confused with the **root**, `/` alone, which contains the whole disk.',
    windows: 'Your **home folder** is the one the terminal opens in: `C:\\Users\\user`. The tilde `~` is its short name, and the slash separates the folders. This example reads: the file `ete.jpg`, in `photos`, in your home folder. Not to be confused with the root of the disk, `C:\\`, which contains everything.',
  },
};

/** In the order of the curriculum: the list never says which step needs what. */
export const REMINDER_NOTES: readonly ReminderNote[] = [HOME, ...FILES, ...SHELL, ...TOOLS];

/** What a mission makes the learner look at before writing: its answers only show the result. */
const ALSO_NEEDED: Readonly<Record<string, readonly string[]>> = {
  'depannage/mission-poste': ['ps', 'disk', 'service'],
  'journaux/mission-enquete': ['grep'],
  'securite-reseau/mission-reseau': ['open-ports', 'server-key', 'senders'],
};

export interface Reminder {
  id: string;
  example: string;
  text: { fr: string; en: string };
  moduleId: string;
  lessonId: string;
}

/** The commands the theory shows: code blocks, and what stands between backticks. */
export function shownCommands(lesson: Lesson, env: EnvId): string {
  return lesson.blocks
    .map((b) => {
      const text = b.contentByEnv?.[env] ?? b.content;
      return b.type === 'code' ? text : [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]).join('\n');
    })
    .join('\n');
}

const withoutQuotes = (command: string): string => command.replace(/'[^']*'|"[^"]*"/g, '');

/** Does this answer need the notion? */
export function needs(note: ReminderNote, answer: string, env: EnvId): boolean {
  const uses = on(note.uses, env);
  // `help mkdir` reads about `mkdir` without using it: reminding it would give the answer of lesson one.
  const run = answer.replace(/^(\s*(?:help|man|get-help))\s+[\w.-]+/i, '$1');
  return uses !== undefined && uses.test(note.inQuotes ? run : withoutQuotes(run));
}

export function remindersOf(moduleId: string, lessonId: string, env: EnvId): Reminder[] {
  // The French lesson: `find` or `sort` are also words of an English sentence.
  const lesson = getLessonById(moduleId, lessonId);
  if (!lesson?.exercise) return [];
  const key = `${moduleId}/${lessonId}`;
  const answers = exerciseSteps(lesson.exercise).map((_, i) => stepAnswer(key, env, i) ?? '');
  const theory = shownCommands(lesson, env);
  const asked = exerciseTexts(lesson.exercise, env).join('\n');
  const theoryText = lesson.blocks.map((b) => b.contentByEnv?.[env] ?? b.content).join('\n');

  const wanted = (note: ReminderNote): boolean => {
    if (note.lesson === key) return false;
    if (note.id === 'home') return (/dossier personnel/i.test(asked) || answers.some((a) => /~/.test(withoutQuotes(a)))) && !/dossier personnel/i.test(theoryText);
    if (!answers.some((a) => needs(note, a, env)) && !ALSO_NEEDED[key]?.includes(note.id)) return false;
    return !(on(note.shown ?? note.uses, env)?.test(theory) ?? false);
  };

  return REMINDER_NOTES.filter(wanted).flatMap((note) => {
    const [example, fr, en] = [on(note.example, env), on(note.fr, env), on(note.en, env)];
    if (!example || !fr || !en) return [];
    const [fromModule, fromLesson] = note.lesson.split('/');
    return [{ id: note.id, example, text: { fr, en }, moduleId: fromModule, lessonId: fromLesson }];
  });
}
