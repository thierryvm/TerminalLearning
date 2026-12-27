import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, ClipboardCheck, ExternalLink, Hourglass, ShieldCheck } from 'lucide-react';
import { curriculumOutline as curriculum } from '../../data/curriculumOutline';
import { getCommandById } from '../../data/commandCatalogue';
import { commandSlug } from '../reference/CommandDetails';
import { COMPETENCY_LEVELS, FRAMEWORKS, type Competency, type CompetencyLevel } from '../../data/competencies';
import { COMPETENCIES_COPY, foundationsIn, referentialIn } from '../../i18n/competencies';
import { lessonTitle } from '../../i18n/curriculum';
import { localizePath } from '../../i18n/paths';
import type { Locale } from '../../i18n/locale';
import { EXAMINED, examFor } from '../../data/exams/examIndex';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

const linkFocus =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

/** Each level climbs a step: emerald for the shared core, then sky, then violet. */
const LEVEL_ACCENT: Record<CompetencyLevel, string> = {
  fondations: '#10b981',
  operationnel: '#0ea5e9',
  autonome: '#8b5cf6',
};

function CompetencyCard({ competency, locale, levelHasExam }: { competency: Competency; locale: Locale; levelHasExam: boolean }) {
  const t = COMPETENCIES_COPY[locale];
  const lessons = competency.lessons.flatMap((ref) => {
    const [moduleId, lessonId] = ref.split('/');
    const mod = curriculum.find((m) => m.id === moduleId);
    const lesson = mod?.lessons.find((l) => l.id === lessonId);
    return mod && lesson ? [{ to: localizePath(`/app/learn/${mod.id}/${lesson.id}`, locale), label: lessonTitle(mod.id, lesson, locale) }] : [];
  });
  const commands = competency.commands.flatMap((id) => {
    const cmd = getCommandById(id);
    // Command names are code, except the French « et » of names like « > et >> ».
    return cmd ? [{ to: localizePath(`/app/reference/${commandSlug(cmd)}`, locale), label: locale === 'en' ? cmd.name.replace(' et ', ' and ') : cmd.name }] : [];
  });
  return (
    <div className="tl-card tl-route-card rounded-2xl p-5 h-full">
      <p className="text-[var(--github-text-heading)] leading-relaxed">{competency.statement}</p>
      {competency.practice && (
        <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed mt-1">{competency.practice}</p>
      )}
      <ul className="flex flex-wrap gap-2 mt-3">
        {competency.objectives.length === 0 && (
          <li>
            <Badge variant="pill-muted">{t.noObjective}</Badge>
          </li>
        )}
        {competency.objectives.map((o) => {
          const fw = FRAMEWORKS[o.framework];
          return (
            <li key={`${o.framework}-${o.id}`}>
              <a
                href={fw.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`${fw.name}, ${o.id} — ${fw.objectives[o.id]}`}
                className={`inline-flex items-center min-h-11 ${linkFocus}`}
              >
                <Badge variant="pill-blue" className="whitespace-normal text-left">
                  {fw.short} {o.id}
                  <ExternalLink size={10} aria-hidden="true" />
                  <span className="sr-only">{t.newTab}</span>
                </Badge>
              </a>
            </li>
          );
        })}
        <li>
          {EXAMINED.has(competency.id) ? (
            <Badge variant="pill-emerald" className="whitespace-normal text-left">
              <ClipboardCheck size={12} aria-hidden="true" />
              {t.examReady}
            </Badge>
          ) : (
            <Badge variant="pill-amber" className="whitespace-normal text-left">
              <Hourglass size={12} aria-hidden="true" />
              {competency.availableWhen ? t.waitsFor(competency.availableWhen) : levelHasExam ? t.notInExam : t.examSoon}
            </Badge>
          )}
        </li>
      </ul>
      {lessons.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {lessons.map((l) => (
            <li key={l.to} className="max-w-full">
              <Link
                to={localizePath(l.to, locale)}
                className={`tl-lesson-chip inline-flex max-w-full items-center gap-2 min-h-11 rounded-xl px-3 text-sm ${linkFocus}`}
              >
                <ArrowRight size={13} className="shrink-0" aria-hidden="true" />
                <span><span className="sr-only">{t.lessonsLabel}: </span>{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {commands.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 text-[var(--github-text-secondary)]">
            <BookOpen size={12} className="shrink-0" aria-hidden="true" />
            {t.referenceLabel}
          </span>
          {commands.map((c) => (
            <Link
              key={c.to}
              to={localizePath(c.to, locale)}
              className={`inline-flex items-center min-h-11 px-1.5 font-mono text-emerald-400 hover:text-emerald-300 underline-offset-2 hover:underline ${linkFocus}`}
            >
              {c.label}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}

/** "What this path validates": the shared Foundations, then the levels of this job. */
export function CompetencyFramework({ pathSlug, locale }: { pathSlug: string; locale: Locale }) {
  const t = COMPETENCIES_COPY[locale];
  const ref = referentialIn(pathSlug, locale);
  const all = [...foundationsIn(locale), ...(ref?.competencies ?? [])];
  return (
    <section aria-labelledby="competences-title" className="mb-14">
      <h2 id="competences-title" className="tl-display text-2xl font-semibold mb-1 flex items-center gap-2">
        <ShieldCheck size={20} className="text-emerald-400 shrink-0" aria-hidden="true" />
        {t.title}
      </h2>
      <p className="text-[var(--github-text-secondary)] text-sm mb-2 max-w-2xl">{t.intro}</p>
      <p className="text-[var(--github-text-primary)] text-sm mb-6 max-w-2xl">{t.promise}</p>
      <ol className="mb-8">
        {COMPETENCY_LEVELS.map((level, i) => {
          const items = all.filter((c) => c.level === level);
          if (items.length === 0) return null;
          const exam = examFor(pathSlug, level);
          return (
            <li key={level} className="tl-route-step" style={{ '--tl-accent': LEVEL_ACCENT[level] } as CSSProperties}>
              <span className="tl-route-node" aria-hidden="true">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="tl-display text-lg font-semibold pt-1">{t.levels[level]}</h3>
                <p className="text-[var(--github-text-secondary)] text-sm mb-4">{t.levelNotes[level]}</p>
                {exam && (
                  <Button asChild variant="emerald-nav" className="mb-4">
                    <Link to={localizePath(`/app/epreuve/${exam.id}`, locale)}>
                      <ClipboardCheck aria-hidden="true" />
                      {t.takeExam(i + 1)}
                    </Link>
                  </Button>
                )}
                <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {items.map((c) => (
                    <li key={c.id} className="min-w-0">
                      <CompetencyCard competency={c} locale={locale} levelHasExam={exam !== undefined} />
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
      {ref ? (
        <div className="tl-card rounded-2xl p-5">
          <h3 className="tl-display font-semibold">{t.beyondTitle}</h3>
          <p className="text-[var(--github-text-secondary)] text-sm mb-3">{t.beyondIntro}</p>
          <ul className="space-y-2 text-sm text-[var(--github-text-primary)]">
            {ref.beyond.map((b) => (
              <li key={b} className="flex items-start gap-2">
                <ArrowRight size={13} className="shrink-0 mt-1 text-[var(--github-text-tertiary)]" aria-hidden="true" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-[var(--github-text-secondary)] text-sm">{t.noReferential}</p>
      )}
    </section>
  );
}
