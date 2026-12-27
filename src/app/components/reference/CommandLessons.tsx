import { Link } from 'react-router';
import { GraduationCap } from 'lucide-react';
import { curriculumOutline } from '../../data/curriculumOutline';
import { lessonsOfCommand } from '../../data/lessonCommands';
import { lessonTitle, moduleTitle } from '../../i18n/curriculum';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { REFERENCE_COPY } from '../../i18n/reference/copy';

/** On the page of a command: the lessons where it is practised in the terminal. */
export function CommandLessons({ commandId }: { commandId: string }) {
  const locale = useLocale();
  const lessons = lessonsOfCommand(commandId).flatMap(({ moduleId, lessonId }) => {
    const mod = curriculumOutline.find((m) => m.id === moduleId);
    const lesson = mod?.lessons.find((l) => l.id === lessonId);
    return mod && lesson ? [{ path: `/app/learn/${moduleId}/${lessonId}`, title: lessonTitle(moduleId, lesson, locale), module: moduleTitle(mod, locale) }] : [];
  });
  if (lessons.length === 0) return null;
  return (
    <section className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
      <h2 className="flex items-center gap-2 text-sm text-emerald-300">
        <GraduationCap size={16} aria-hidden="true" />
        {REFERENCE_COPY[locale].practise}
      </h2>
      <ul>
        {lessons.map((l) => (
          <li key={l.path}>
            <Link
              to={localizePath(l.path, locale)}
              className="inline-flex flex-wrap items-center gap-x-2 min-h-11 text-sm text-emerald-400 hover:text-emerald-300 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
            >
              {l.title}
              <span className="text-[var(--github-text-secondary)]">{l.module}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
