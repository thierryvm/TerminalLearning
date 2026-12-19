import { Link } from 'react-router';
import { ArrowRight, BookOpen, ExternalLink, Hourglass, ShieldCheck } from 'lucide-react';
import { curriculum } from '../../data/curriculum';
import { getCommandById } from '../../data/commandCatalogue';
import { commandSlug } from '../reference/CommandDetails';
import { COMPETENCY_LEVELS, FRAMEWORKS, type Competency } from '../../data/competencies';
import { COMPETENCIES_COPY, foundationsIn, referentialIn } from '../../i18n/competencies';
import { lessonTitle } from '../../i18n/curriculum';
import { localizePath } from '../../i18n/paths';
import type { Locale } from '../../i18n/locale';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';

const linkFocus =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

function CompetencyCard({ competency, locale }: { competency: Competency; locale: Locale }) {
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
    <Card variant="tl-surface" className="p-4">
      <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{competency.statement}</p>
      {competency.practice && (
        <p className="text-[var(--github-text-secondary)] text-xs leading-relaxed mt-1">{competency.practice}</p>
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
          <Badge variant="pill-amber" className="whitespace-normal text-left">
            <Hourglass size={12} aria-hidden="true" />
            {competency.availableWhen ? t.waitsFor(competency.availableWhen) : t.examSoon}
          </Badge>
        </li>
      </ul>
      {lessons.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4">
          {lessons.map((l) => (
            <li key={l.to}>
              <Link
                to={localizePath(l.to, locale)}
                className={`inline-flex items-center gap-1.5 min-h-11 text-sm text-emerald-400 hover:text-emerald-300 underline-offset-2 hover:underline ${linkFocus}`}
              >
                <ArrowRight size={12} className="shrink-0" aria-hidden="true" />
                <span><span className="sr-only">{t.lessonsLabel}: </span>{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {commands.length > 0 && (
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
          <span className="inline-flex items-center gap-1.5 text-[var(--github-text-secondary)]">
            <BookOpen size={12} className="shrink-0" aria-hidden="true" />
            {t.referenceLabel}
          </span>
          {commands.map((c) => (
            <Link
              key={c.to}
              to={localizePath(c.to, locale)}
              className={`inline-flex items-center min-h-11 font-mono text-emerald-400 hover:text-emerald-300 underline-offset-2 hover:underline ${linkFocus}`}
            >
              {c.label}
            </Link>
          ))}
        </p>
      )}
    </Card>
  );
}

/** "What this path validates": the shared Foundations, then the levels of this job. */
export function CompetencyFramework({ pathSlug, locale }: { pathSlug: string; locale: Locale }) {
  const t = COMPETENCIES_COPY[locale];
  const ref = referentialIn(pathSlug, locale);
  const all = [...foundationsIn(locale), ...(ref?.competencies ?? [])];
  return (
    <section aria-labelledby="competences-title" className="mb-12">
      <h2 id="competences-title" className="text-xl font-bold text-[var(--github-text-primary)] mb-1 flex items-center gap-2">
        <ShieldCheck size={20} className="text-emerald-400 shrink-0" aria-hidden="true" />
        {t.title}
      </h2>
      <p className="text-[var(--github-text-secondary)] text-sm mb-2 max-w-2xl">{t.intro}</p>
      <p className="text-[var(--github-text-primary)] text-sm mb-6 max-w-2xl">{t.promise}</p>
      {COMPETENCY_LEVELS.map((level) => {
        const items = all.filter((c) => c.level === level);
        if (items.length === 0) return null;
        return (
          <div key={level} className="mb-6">
            <h3 className="text-[var(--github-text-primary)] font-semibold">{t.levels[level]}</h3>
            <p className="text-[var(--github-text-secondary)] text-sm mb-3">{t.levelNotes[level]}</p>
            <ul className="space-y-3">
              {items.map((c) => (
                <li key={c.id}>
                  <CompetencyCard competency={c} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {ref ? (
        <div>
          <h3 className="text-[var(--github-text-primary)] font-semibold">{t.beyondTitle}</h3>
          <p className="text-[var(--github-text-secondary)] text-sm mb-2">{t.beyondIntro}</p>
          <ul className="list-disc pl-5 text-sm text-[var(--github-text-primary)] space-y-1">
            {ref.beyond.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </div>
      ) : (
        <p className="text-[var(--github-text-secondary)] text-sm">{t.noReferential}</p>
      )}
    </section>
  );
}
