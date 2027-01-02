import { Link } from 'react-router';
import { getNextLesson, getPrevLesson, getLessonById, type Lesson, type Module } from '@/app/data/curriculum';
import { stripInlineMarkdown } from '@/lib/renderInlineMarkdown';
import { BlockRenderer } from './LessonBlocks';
import { LessonCommands } from './LessonCommands';
import { keepPunctuation } from '../../lib/typography';
import { lessonTitle, moduleTitle } from '../../i18n/curriculum';
import { localizeLesson } from '../../i18n/lessons';
import { LESSON_READING_COPY } from '../../i18n/lessonReading';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';

/**
 * The lesson as plain reading: title, theory and the exercise's goal, shown for
 * Linux (the default environment). It reads no context and no storage, so
 * scripts/prerender.mjs can write it into the HTML a crawler receives. In the
 * browser the real lesson page (terminal, progress) takes its place.
 *
 * Under an English LocaleProvider it is the same page with the English lesson
 * (i18n/lessons) and links to the English addresses.
 */
export function LessonReading({ mod, lesson: source }: { mod: Module; lesson: Lesson }) {
  const locale = useLocale();
  const t = LESSON_READING_COPY[locale];
  const lesson = localizeLesson(mod.id, source, locale);
  const prev = getPrevLesson(mod.id, lesson.id);
  const next = getNextLesson(mod.id, lesson.id);
  const titleOf = (to: { moduleId: string; lessonId: string }) => {
    const found = getLessonById(to.moduleId, to.lessonId);
    return found ? lessonTitle(to.moduleId, found, locale) : to.lessonId;
  };
  const pathOf = (to: { moduleId: string; lessonId: string }) => localizePath(`/app/learn/${to.moduleId}/${to.lessonId}`, locale);
  const linkClass = 'inline-flex items-center min-h-11 text-sm text-emerald-400 hover:text-emerald-300 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50';

  return (
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)] tl-lesson-pane">
      <main className="max-w-3xl mx-auto p-5 lg:p-8">
        <header className="tl-lesson-head mb-6">
          <p className="mb-3 text-xs"><span className="tl-lesson-mod">{moduleTitle(mod, locale)}</span></p>
          <h1 className="tl-display tl-display-lit text-2xl sm:text-[1.75rem] leading-tight mb-2">{keepPunctuation(lesson.title)}</h1>
          <p className="text-[var(--github-text-secondary)] text-[0.9375rem] leading-relaxed">{keepPunctuation(lesson.description)}</p>
        </header>

        <div className="space-y-4">
          {lesson.blocks.map((block, i) => (
            <BlockRenderer key={i} block={block} env="linux" />
          ))}
        </div>

        {lesson.exercise && (
          <section aria-label={t.exerciseAria} className="mt-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <h2 className="text-sm text-emerald-300 mb-1">{t.exerciseHeading}</h2>
            <p className="text-sm text-[var(--github-text-primary)] leading-relaxed">
              {stripInlineMarkdown(lesson.exercise.instruction)}
            </p>
          </section>
        )}

        <LessonCommands moduleId={mod.id} lessonId={lesson.id} env="linux" />

        <nav aria-label={t.neighbours} className="mt-8 flex flex-wrap justify-between gap-x-6 gap-y-1">
          {prev ? (
            <Link className={linkClass} to={pathOf(prev)}>← {titleOf(prev)}</Link>
          ) : (
            <Link className={linkClass} to={localizePath('/app', locale)}>{t.allModules}</Link>
          )}
          {next && (
            <Link className={linkClass} to={pathOf(next)}>{titleOf(next)} →</Link>
          )}
        </nav>
      </main>
    </div>
  );
}
