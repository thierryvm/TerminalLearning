import { Link } from 'react-router';
import type { EnvId } from '../../data/curriculum';
import { commandsOfLesson } from '../../data/lessonCommands';
import { LESSON_READING_COPY } from '../../i18n/lessonReading';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';

/** Under a lesson: the full pages of the commands it teaches (options, examples), named as on the system chosen. */
export function LessonCommands({ moduleId, lessonId, env }: { moduleId: string; lessonId: string; env: EnvId }) {
  const locale = useLocale();
  const t = LESSON_READING_COPY[locale];
  const commands = commandsOfLesson(moduleId, lessonId, env);
  if (commands.length === 0) return null;
  return (
    <nav aria-label={t.commandPagesAria} className="mt-6 flex flex-wrap items-center gap-x-2 text-sm text-[var(--github-text-secondary)]">
      <span>{t.commandPages}</span>
      {commands.map((cmd) => (
        <Link
          key={cmd.id}
          to={localizePath(cmd.path, locale)}
          className="inline-flex items-center justify-center min-h-11 min-w-11 px-1 font-mono text-emerald-400 hover:text-emerald-300 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
        >
          {cmd.label}
        </Link>
      ))}
    </nav>
  );
}
