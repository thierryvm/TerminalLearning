/**
 * The help under one exam task, once unlocked (helpLevel in src/app/data/exams/fondationsHelp.ts):
 * level 1 lists the lessons to review, level 2 adds a nudge the learner opens
 * on purpose. Lessons open in a new tab so the exam terminal keeps its state.
 */
import { useId, useState } from 'react';
import { BookOpen, Lightbulb } from 'lucide-react';
import { curriculumOutline as curriculum } from '../../data/curriculumOutline';
import type { TerminalEnv } from '../../data/commands/types';
import type { TaskHelp } from '../../data/exams/exam';
import { EXAM_COPY } from '../../i18n/exams';
import { lessonTitle } from '../../i18n/curriculum';
import { localizePath } from '../../i18n/paths';
import type { Locale } from '../../i18n/locale';
import { Button } from '../ui/button';

interface Props {
  help: TaskHelp | undefined;
  level: 0 | 1 | 2;
  locale: Locale;
  /** The exam's system, when it is not the one the learner studies on. */
  lessonEnv?: TerminalEnv;
}

export function ExamTaskHelp({ help, level, locale, lessonEnv }: Props) {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  if (!help || level === 0) return null;
  const t = EXAM_COPY[locale];

  const lessons = help.review.flatMap((ref) => {
    const [moduleId, lessonId] = ref.split('/');
    const mod = curriculum.find((m) => m.id === moduleId);
    const lesson = mod?.lessons.find((l) => l.id === lessonId);
    return mod && lesson
      ? [{ ref, to: `${localizePath(`/app/learn/${mod.id}/${lesson.id}`, locale)}${lessonEnv ? `?env=${lessonEnv}` : ''}`, label: lessonTitle(mod.id, lesson, locale) }]
      : [];
  });

  return (
    <div className="mt-1.5 space-y-1.5 text-xs text-[var(--github-text-secondary)]">
      {lessons.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <BookOpen size={13} className="shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{t.help.review}</span>
          {lessons.map((l) => (
            <a
              key={l.ref}
              href={l.to}
              target="_blank"
              rel="noopener"
              className="inline-block py-1 text-emerald-400 underline underline-offset-2 hover:text-emerald-300 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            >
              {l.label}
              <span className="sr-only">{` (${t.help.newTab})`}</span>
            </a>
          ))}
        </p>
      )}
      {level === 2 && (
        <>
          <Button
            type="button"
            variant="ghost-gh"
            size="sm"
            aria-expanded={open}
            aria-controls={hintId}
            onClick={() => setOpen((o) => !o)}
            className="h-auto min-h-8 gap-1.5 px-2 py-1 text-xs"
          >
            <Lightbulb className="size-3.5 text-amber-400" aria-hidden="true" />
            {open ? t.help.hideHint : t.help.showHint}
          </Button>
          <p id={hintId} hidden={!open} className="rounded-md border border-amber-500/30 bg-amber-500/5 px-2.5 py-2 text-[var(--github-text-primary)]">
            {help.hint[locale]}
          </p>
        </>
      )}
    </div>
  );
}
