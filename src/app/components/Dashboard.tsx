import { Link, useNavigate } from 'react-router';
import {
  CheckCircle2, ChevronRight, Terminal, Award, BookOpen, Zap, Lock, Footprints, LockOpen, Route,
} from 'lucide-react';
import { curriculum } from '../data/curriculum';
import { useProgress } from '../context/ProgressContext';
import { iconMap } from '../data/moduleIcons';
import { usePageSEO } from '../hooks/useLessonSEO';
import { setFreeAccess, useFreeAccess } from '../lib/freeAccess';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Progress } from './ui/progress';
import { AiTutorPanel } from './ai/AiTutorPanel';
import { StaffQuickActions } from './dashboard/StaffQuickActions';
import { CareerPathDashboardCard } from './paths/CareerPathDashboardCard';
import { useUserRole } from '@/lib/hooks/useUserRole';
import { useLocale } from '../i18n/locale';
import { LOCKED_MODULE_COPY, modulesBefore } from '../i18n/lockedModules';
import { NEXT_STEPS_COPY } from '../i18n/nextSteps';
import { localizePath } from '../i18n/paths';
import { APP_COPY } from '../i18n/app';
import { lessonTitle, moduleTitle } from '../i18n/curriculum';
import { useAppLanguage, useLocalizePath } from '../i18n/useAppLanguage';
import { useAlternates } from '../i18n/useAlternates';
import { PageLoader } from './PageLoader';

const MODULE_GRADIENTS: Record<string, string> = {
  navigation: 'from-emerald-500/20 to-emerald-500/5',
  fichiers: 'from-blue-500/20 to-blue-500/5',
  lecture: 'from-purple-500/20 to-purple-500/5',
  permissions: 'from-amber-500/20 to-amber-500/5',
  processus: 'from-red-500/20 to-red-500/5',
  redirection: 'from-cyan-500/20 to-cyan-500/5',
  variables: 'from-yellow-500/20 to-yellow-500/5',
  reseau: 'from-cyan-400/20 to-cyan-400/5',
  git: 'from-orange-500/20 to-orange-500/5',
  'github-collaboration': 'from-violet-500/20 to-violet-500/5',
};

const MODULE_BORDER: Record<string, string> = {
  navigation: 'border-emerald-500/30 hover:border-emerald-500/60',
  fichiers: 'border-blue-500/30 hover:border-blue-500/60',
  lecture: 'border-purple-500/30 hover:border-purple-500/60',
  permissions: 'border-amber-500/30 hover:border-amber-500/60',
  processus: 'border-red-500/30 hover:border-red-500/60',
  redirection: 'border-cyan-500/30 hover:border-cyan-500/60',
  variables: 'border-yellow-500/30 hover:border-yellow-500/60',
  reseau: 'border-cyan-400/30 hover:border-cyan-400/60',
  git: 'border-orange-500/30 hover:border-orange-500/60',
  'github-collaboration': 'border-violet-500/30 hover:border-violet-500/60',
};

type ModuleProgressStyle = React.CSSProperties & {
  '--tl-progress-color'?: string;
};

export function Dashboard() {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = APP_COPY[locale].dashboard;
  const to = useLocalizePath();
  const language = useAppLanguage();
  const lockedCopy = LOCKED_MODULE_COPY[locale];
  // The modules under the name the reader sees: a locked module lists them.
  const named = curriculum.map((m) => ({ id: m.id, prerequisites: m.prerequisites, title: moduleTitle(m, locale) }));
  const nextSteps = NEXT_STEPS_COPY[locale].dashboardLink;
  const { overallProgress, totalCompleted, totalLessons, getModuleProgress, isLessonCompleted, isModuleUnlocked, unlockTree } = useProgress();
  const isModuleDone = (id: string) => unlockTree.find((u) => u.moduleId === id)?.completed ?? false;
  // THI-275 Stage B2 — forward the authenticated user's RBAC role so the
  // AI tutor picks the right per-role system prompt. `null` for anonymous
  // (the dispatcher falls back to the student prompt).
  const { role } = useUserRole();

  const freeAccess = useFreeAccess();
  usePageSEO({
    title: t.seoTitle,
    description: t.seoDescription,
    path: to('/app'),
  });
  useAlternates('/app');

  const firstIncompleteLesson = () => {
    for (const mod of curriculum) {
      if (!isModuleUnlocked(mod.id)) continue;
      for (const lesson of mod.lessons) {
        if (!isLessonCompleted(mod.id, lesson.id)) {
          return { moduleId: mod.id, lessonId: lesson.id };
        }
      }
    }
    return null;
  };

  const handleContinue = () => {
    const next = firstIncompleteLesson();
    if (next) {
      navigate(to(`/app/learn/${next.moduleId}/${next.lessonId}`));
    } else {
      navigate(to(`/app/learn/${curriculum[0].id}/${curriculum[0].lessons[0].id}`));
    }
  };

  // The descriptions of the modules come with the English texts: wait for them rather than flash French.
  if (!language.ready) return <PageLoader />;

  return (
    // md:pr-32 reserves 128px on the right edge so the AI tutor FAB
    // (right-20 + 48px width = needs a 128px clear zone) never overlaps
    // card grids or content. Mobile drawer is full-screen anyway so no
    // padding tax there.
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)] p-6 lg:p-8 md:pr-32">
      {/* AI tutor panel — no lessonContext on the dashboard, the user can still
          ask "what should I learn next?" style questions. */}
      <AiTutorPanel lang={locale} role={role} />
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <Terminal size={24} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="text-[var(--github-text-primary)]">{t.title}</h1>
            <p className="text-[var(--github-text-secondary)] text-sm">{t.subtitle}</p>
          </div>
        </div>

        {/* Staff shortcuts first (feedback 15/12): a teacher looks for their
            classes before their own progress. Renders nothing for students
            and guests. */}
        <StaffQuickActions />

        {/* Overall progress */}
        <Card variant="tl-surface" className="p-5">
          <CardHeader className="p-0 mb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award size={18} className="text-amber-400" />
                <span className="text-sm text-[var(--github-text-secondary)]">{t.overall}</span>
              </div>
              <span className="text-emerald-400 font-mono text-sm">{overallProgress}%</span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Progress
              variant="tl"
              value={overallProgress}
              aria-label={t.overallAria(overallProgress)}
            />
            <div className="mt-3 flex items-center justify-between text-xs text-[var(--github-text-secondary)]">
              <span>{t.completed(totalCompleted)}</span>
              <span>{t.remaining(totalLessons - totalCompleted)}</span>
            </div>
          </CardContent>
        </Card>
      </div>


      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card variant="tl-stat">
          <BookOpen size={20} className="text-blue-400 mb-2" />
          <div className="text-xl text-[var(--github-text-primary)] font-mono">{totalLessons}</div>
          <div className="text-xs text-[var(--github-text-secondary)] text-center">{t.totalLessons}</div>
        </Card>
        <Card variant="tl-stat">
          <CheckCircle2 size={20} className="text-emerald-400 mb-2" />
          <div className="text-xl text-[var(--github-text-primary)] font-mono">{totalCompleted}</div>
          <div className="text-xs text-[var(--github-text-secondary)] text-center">{t.done}</div>
        </Card>
        <Card variant="tl-stat">
          <Zap size={20} className="text-amber-400 mb-2" />
          <div className="text-xl text-[var(--github-text-primary)] font-mono">{curriculum.length}</div>
          <div className="text-xs text-[var(--github-text-secondary)] text-center">{t.modules}</div>
        </Card>
      </div>

      {/* CTA */}
      {/* THI-308 UX 2026 — full-width is a mobile pattern; on desktop a primary
          pill should hug its content (sm:w-auto) so it reads as a deliberate
          CTA rather than a stretched bar. Stays full-width at the thumb on
          mobile. */}
      <Button
        variant="emerald"
        size="cta-pill"
        onClick={handleContinue}
        className="w-full sm:w-auto mb-8 min-h-11"
      >
        <Terminal size={18} aria-hidden="true" />
        <span>{totalCompleted === 0 ? t.start : totalCompleted === totalLessons ? t.review : t.resume}</span>
        <ChevronRight size={16} aria-hidden="true" />
      </Button>

      <CareerPathDashboardCard />

      {/* Modules */}
      <div>
        <h2 className="text-[var(--github-text-primary)] mb-3">{t.modules}</h2>
        {/* Guided path by default; free access is the opt-in for those who
            know the basics. A visible status card, not a small text link:
            Thierry missed the old link (19/12/2026). */}
        <Card
          variant="tl-surface"
          className={`mb-4 p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${freeAccess ? 'border-amber-500/40' : ''}`}
        >
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {freeAccess ? (
              <LockOpen size={18} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Route size={18} className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="text-sm text-[var(--github-text-primary)]">
                {freeAccess ? t.freeAccess.onTitle : t.freeAccess.offTitle}
              </p>
              <p className="text-xs text-[var(--github-text-secondary)] mt-0.5">
                {freeAccess ? t.freeAccess.onDetail : t.freeAccess.offDetail}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant={freeAccess ? 'ghost-gh-neutral' : 'emerald-soft'}
            size="tl-nav-cta"
            className="shrink-0 self-start sm:self-auto"
            onClick={() => setFreeAccess(!freeAccess)}
          >
            {freeAccess ? t.freeAccess.onAction : t.freeAccess.offAction}
          </Button>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {curriculum.map((mod) => {
            const Icon = iconMap[mod.iconName] ?? BookOpen;
            const { completed, total } = getModuleProgress(mod.id);
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            const unlockStatus = unlockTree.find((u) => u.moduleId === mod.id);
            const locked = unlockStatus ? !unlockStatus.unlocked : false;
            const gradient = locked
              ? 'from-gray-500/10 to-gray-500/5'
              : (MODULE_GRADIENTS[mod.id] ?? 'from-gray-500/20 to-gray-500/5');
            const border = locked
              ? 'border-[var(--github-border-primary)]'
              : (MODULE_BORDER[mod.id] ?? 'border-gray-500/30 hover:border-gray-500/60');

            const missing = locked ? modulesBefore(mod.id, named, isModuleDone) : [];
            const title = moduleTitle(mod, locale);
            // Extra words for screen readers, read right after the visible
            // title so the button's name contains what is shown (WCAG 2.5.3).
            const srDetail = locked
              ? `${lockedCopy.level(unlockStatus?.level ?? 1)} ${lockedCopy.detail(missing.length)}`
              : t.progressDetail(completed, total);
            // A locked card opens the preview of its first lesson, which lists
            // what to finish first and offers to unlock everything.
            const target = to(`/app/learn/${mod.id}/${mod.lessons[0].id}`);

            return (
              <Card
                key={mod.id}
                variant="tl-module"
                title={locked && missing.length > 0 ? lockedCopy.tooltip(missing) : undefined}
                className={`relative min-h-11 border group cursor-pointer ${gradient} ${border} ${
                  locked ? 'opacity-70 hover:opacity-90 transition-opacity' : ''
                }`}
                // Mouse convenience: the whole card is clickable. Keyboard and
                // screen readers use the real button on the title below.
                onClick={() => navigate(target)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-black/20">
                      {locked ? (
                        <Lock size={18} className="text-[var(--github-text-secondary)]" />
                      ) : (
                        <span style={{ color: mod.color }}><Icon size={18} /></span>
                      )}
                    </div>
                    <div>
                      <Button
                        type="button"
                        variant="tl-card-title"
                        size="card-title"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(target);
                        }}
                        className={locked ? 'text-[var(--github-text-secondary)]' : 'text-[var(--github-text-primary)]'}
                      >
                        {title}
                        <span className="sr-only"> {srDetail}</span>
                      </Button>
                      <div className="text-[var(--github-text-secondary)] text-xs">
                        {locked ? lockedCopy.level(unlockStatus?.level ?? 1) : t.lessonCount(total)}
                      </div>
                    </div>
                  </div>
                  {locked ? (
                    <Lock size={16} className="text-[var(--github-text-secondary)] shrink-0 mt-1" />
                  ) : completed === total && total > 0 ? (
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-1" />
                  ) : (
                    <ChevronRight size={16} className="text-[var(--github-text-secondary)] shrink-0 mt-1 group-hover:translate-x-0.5 transition-transform" />
                  )}
                </div>

                <p className="text-[var(--github-text-secondary)] text-xs mb-3 leading-relaxed">{language.describe(mod)}</p>
                {locked && missing.length > 0 && (
                  <p aria-hidden="true" className="text-[var(--github-text-secondary)] text-xs font-mono">
                    {lockedCopy.hint(missing.length)}
                  </p>
                )}

                {/* Progress — only for unlocked modules */}
                {!locked && (
                  <>
                    <div className="flex items-center gap-2">
                      <Progress
                        variant="tl-thin"
                        value={pct}
                        className="flex-1"
                        style={{ '--tl-progress-color': mod.color } as ModuleProgressStyle}
                        aria-label={t.progressAria(title, completed, total)}
                      />
                      <span className="text-xs text-[var(--github-text-secondary)] font-mono shrink-0">{completed}/{total}</span>
                    </div>

                    {/* Lessons dots — micro decoration, no shadcn equivalent */}
                    <div className="flex gap-1 mt-2.5">
                      {mod.lessons.map((lesson) => (
                        <div
                          key={lesson.id}
                          className="flex-1 h-1 rounded-full"
                          style={{
                            backgroundColor: isLessonCompleted(mod.id, lesson.id) ? mod.color : 'rgba(255,255,255,0.1)',
                          }}
                          title={lessonTitle(mod.id, lesson, locale)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* What next: the bridge to the real terminal (/et-apres). */}
      <Link
        to={localizePath('/et-apres', locale)}
        className="group mt-8 flex items-center gap-3 rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] p-4 transition-colors hover:border-emerald-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
      >
        <Footprints size={18} className="text-emerald-400 shrink-0" aria-hidden="true" />
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-medium text-[var(--github-text-primary)]">{nextSteps.title}</span>
          <span className="block text-xs text-[var(--github-text-secondary)]">{nextSteps.body}</span>
        </span>
        <ChevronRight size={16} className="text-[var(--github-text-secondary)] shrink-0 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
      </Link>

      {/* Recent lessons */}
      {totalCompleted > 0 && (
        <div className="mt-8">
          <h2 className="text-[var(--github-text-primary)] mb-4">{t.recent}</h2>
          <Card variant="tl-surface" className="divide-y divide-[#21262d] overflow-hidden">
            {curriculum
              .flatMap((mod) =>
                mod.lessons
                  .filter((l) => isLessonCompleted(mod.id, l.id))
                  .map((l) => ({ mod, lesson: l }))
              )
              .slice(-5)
              .reverse()
              .map(({ mod, lesson }) => {
                const Icon = iconMap[mod.iconName] ?? BookOpen;
                return (
                  <Button
                    key={`${mod.id}/${lesson.id}`}
                    type="button"
                    variant="tl-ghost"
                    size="tl-list-row"
                    onClick={() => navigate(to(`/app/learn/${mod.id}/${lesson.id}`))}
                  >
                    <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-[var(--github-text-primary)] truncate">{lessonTitle(mod.id, lesson, locale)}</div>
                      <div className="text-xs text-[var(--github-text-secondary)] flex items-center gap-1">
                        <span style={{ color: mod.color }}><Icon size={10} /></span>
                        {moduleTitle(mod, locale)}
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-[var(--github-text-secondary)] shrink-0" />
                  </Button>
                );
              })}
          </Card>
        </div>
      )}
    </div>
  );
}
