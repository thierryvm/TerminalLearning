import { Link } from 'react-router';
import { getNextLesson, getPrevLesson, getLessonById, type Lesson, type Module } from '../../data/curriculum';
import { stripInlineMarkdown } from '../../../lib/renderInlineMarkdown';
import { BlockRenderer } from './LessonBlocks';

/**
 * The lesson as plain reading: title, theory and the exercise's goal, shown for
 * Linux (the default environment). It reads no context and no storage, so
 * scripts/prerender.mjs can write it into the HTML a crawler receives. In the
 * browser the real lesson page (terminal, progress) takes its place.
 */
export function LessonReading({ mod, lesson }: { mod: Module; lesson: Lesson }) {
  const prev = getPrevLesson(mod.id, lesson.id);
  const next = getNextLesson(mod.id, lesson.id);
  const titleOf = (t: { moduleId: string; lessonId: string }) => getLessonById(t.moduleId, t.lessonId)?.title ?? t.lessonId;
  const linkClass = 'inline-flex items-center min-h-11 text-sm text-emerald-400 hover:text-emerald-300 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50';

  return (
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      <main className="max-w-3xl mx-auto p-5 lg:p-8">
        <header className="mb-6">
          <p className="text-xs text-[var(--github-text-secondary)] mb-1">{mod.title}</p>
          <h1 className="text-[var(--github-text-primary)] mb-2">{lesson.title}</h1>
          <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed">{lesson.description}</p>
        </header>

        <div className="space-y-4">
          {lesson.blocks.map((block, i) => (
            <BlockRenderer key={i} block={block} env="linux" />
          ))}
        </div>

        {lesson.exercise && (
          <section aria-label="Exercice" className="mt-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <h2 className="text-sm text-emerald-300 mb-1">Exercice dans le terminal</h2>
            <p className="text-sm text-[var(--github-text-primary)] leading-relaxed">
              {stripInlineMarkdown(lesson.exercise.instruction)}
            </p>
          </section>
        )}

        <nav aria-label="Leçons voisines" className="mt-8 flex flex-wrap justify-between gap-x-6 gap-y-1">
          {prev ? (
            <Link className={linkClass} to={`/app/learn/${prev.moduleId}/${prev.lessonId}`}>← {titleOf(prev)}</Link>
          ) : (
            <Link className={linkClass} to="/app">← Tous les modules</Link>
          )}
          {next && (
            <Link className={linkClass} to={`/app/learn/${next.moduleId}/${next.lessonId}`}>{titleOf(next)} →</Link>
          )}
        </nav>
      </main>
    </div>
  );
}
