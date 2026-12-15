import { stripComment } from '@/app/data/commands/shellSyntax';
import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  ChevronLeft, ChevronRight, CheckCircle2, Terminal,
  Lightbulb, AlertTriangle, Info, Code2, RotateCcw, BookOpen, Lock,
} from 'lucide-react';
import {
  curriculum, getModuleById, getLessonById, getNextLesson, getPrevLesson, ContentBlock,
  Module, Lesson, EnvId,
} from '../data/curriculum';
import { useProgress } from '../context/ProgressContext';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { useLessonSEO } from '../hooks/useLessonSEO';
import { setFreeAccess } from '../lib/freeAccess';
import { toUnixUsername } from '../../lib/username';
import { renderInlineMarkdown, stripInlineMarkdown } from '../../lib/renderInlineMarkdown';
import { TerminalState, OutputLine, createInitialState } from '../data/terminalEngine';
import { exerciseSteps, progressExercise, stepHint, stepInstruction } from '../data/exerciseSteps';
import { TerminalEmulator, type CommandDetail } from './TerminalEmulator';
import { Button } from './ui/button';
import { AiTutorPanel, isAiTutorEnabled } from './ai/AiTutorPanel';
import { useUserRole } from '@/lib/hooks/useUserRole';
import { CareerPathLessonNote } from './paths/CareerPathLessonNote';

function BlockRenderer({ block, env = 'linux' }: { block: ContentBlock; env?: EnvId }) {
  // Resolve env-specific content/label, falling back to defaults
  const content = block.contentByEnv?.[env] ?? block.content;
  const label = block.labelByEnv?.[env] ?? block.label;

  // Inline markdown (code + bold) shared with tests — see renderInlineMarkdown.
  const renderText = (text: string) => renderInlineMarkdown(text);

  switch (block.type) {
    case 'text':
      return (
        <p className="text-[var(--github-text-primary)] leading-relaxed text-sm">{renderText(content)}</p>
      );

    case 'code':
      return (
        <div className="rounded-lg overflow-hidden border border-[var(--github-border-primary)]">
          {label && (
            <div className="flex items-center gap-2 px-3 py-2 bg-[var(--github-border-secondary)] border-b border-[var(--github-border-primary)]">
              <Code2 size={12} className="text-[var(--github-text-secondary)]" />
              <span className="text-[var(--github-text-secondary)] text-xs">{label}</span>
            </div>
          )}
          <pre className="bg-[var(--github-bg)] p-4 overflow-x-auto text-sm font-mono leading-relaxed max-w-full">
            {content.split('\n').map((line, i) => {
              if (line.startsWith('$') || line.startsWith('PS>')) {
                const promptEnd = line.startsWith('PS>') ? 3 : 1;
                return (
                  <div key={i}>
                    <span className="text-emerald-400">{line.slice(0, promptEnd)}</span>
                    <span className="text-[var(--github-text-primary)]">{line.slice(promptEnd)}</span>
                  </div>
                );
              }
              if (line.startsWith('#')) {
                return <div key={i} className="text-[var(--github-text-secondary)]">{line}</div>;
              }
              return <div key={i} className="text-[#a5d6ff]">{line}</div>;
            })}
          </pre>
        </div>
      );

    case 'tip':
      return (
        <div className="flex gap-3 bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-3">
          <Lightbulb size={16} className="text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    case 'warning':
      return (
        <div className="flex gap-3 bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    case 'info':
      return (
        <div className="flex gap-3 bg-blue-500/5 border border-blue-500/20 rounded-lg p-3">
          <Info size={16} className="text-blue-400 shrink-0 mt-0.5" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    default:
      return null;
  }
}

// Shared Précédent / Suivant (or Dashboard) navigation. Rendered in two places
// (THI-313): the desktop in-content footer AND a mobile-only persistent footer,
// so navigation is reachable from BOTH mobile panes (Contenu + Terminal). One
// definition keeps the two in sync.
type LessonTarget = { moduleId: string; lessonId: string } | null;

// « Suivant » filled in once the exercise is done. Laid over `emerald-soft`, so
// the border (same width) and the focus ring stay.
const NEXT_EMPHASIS = 'bg-emerald-500 hover:bg-emerald-400 text-[#0d1117] hover:text-[#0d1117] border-emerald-500';

function LessonNav({
  prevLesson,
  nextLesson,
  onNavigate,
  onDashboard,
  emphasizeNext = false,
}: {
  prevLesson: LessonTarget;
  nextLesson: LessonTarget;
  onNavigate: (target: LessonTarget) => void;
  onDashboard: () => void;
  /** The exercise was just done: « Suivant » becomes the obvious next move. */
  emphasizeNext?: boolean;
}) {
  const nextEmphasis = emphasizeNext ? NEXT_EMPHASIS : undefined;
  return (
    <>
      <Button
        type="button"
        variant="nav-link"
        size="tl-nav-inline"
        onClick={() => onNavigate(prevLesson)}
        disabled={!prevLesson}
        className="gap-2 -ml-2 disabled:opacity-30"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        <span>Précédent</span>
      </Button>

      {nextLesson ? (
        <Button
          type="button"
          variant="emerald-soft"
          size="tl-nav-cta"
          className={nextEmphasis}
          onClick={() => onNavigate(nextLesson)}
          aria-label="Passer à la leçon suivante"
        >
          <span>Suivant</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      ) : (
        <Button
          type="button"
          variant="emerald-soft"
          size="tl-nav-cta"
          className={nextEmphasis}
          onClick={onDashboard}
          aria-label="Retour au tableau de bord"
        >
          <span>Tableau de bord</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      )}
    </>
  );
}

// Separated so the parent can remount it with a key when the lesson changes,
// resetting all local state without needing useEffect + setState.
function LessonContent({ mod, lesson, moduleId, lessonId }: {
  mod: Module;
  lesson: Lesson;
  moduleId: string;
  lessonId: string;
}) {
  const navigate = useNavigate();
  const { completeLesson, isLessonCompleted } = useProgress();
  const { user } = useAuth();
  const { selectedEnv } = useEnvironment();

  useLessonSEO(mod, lesson, moduleId, lessonId);
  const terminalUsername = toUnixUsername(user);
  // Derived from context on every render — no local state needed
  const exerciseCompleted = isLessonCompleted(moduleId, lessonId);
  const [showHint, setShowHint] = useState(false);
  const [showTerminal, setShowTerminal] = useState(true);
  // One number per terminal mount: « Réinitialiser » and every environment
  // change open a new session. Never reused, so going Linux → Windows → Linux
  // cannot bring back the steps done in the first, discarded terminal.
  const [terminal, setTerminal] = useState({ env: selectedEnv, session: 0 });
  if (terminal.env !== selectedEnv) setTerminal({ env: selectedEnv, session: terminal.session + 1 });
  const session = terminal.session;
  // The exercise starts over with each session: progress belongs to the one it was made in.
  const [progress, setProgress] = useState({ session, step: 0 });
  const step = progress.session === session ? progress.step : 0;

  const nextLesson = getNextLesson(moduleId, lessonId);
  const prevLesson = getPrevLesson(moduleId, lessonId);

  const exercise = lesson.exercise;
  const steps = exercise ? exerciseSteps(exercise) : [];
  // Done in this terminal session. No auto-advance: the learner reads the
  // result, then moves on with « Suivant » when ready.
  const finished = steps.length > 0 && step >= steps.length;

  const handleCommand = useCallback(
    (command: string, state: TerminalState, { lines, prevState }: CommandDetail): OutputLine[] => {
      if (!exercise) return [];
      // The exercise judges what ran: a comment (`ls # | tee f`) is not part of the command.
      const ran = stripComment(command.trim(), selectedEnv);
      const result = progressExercise(exercise, step, { command: ran, env: selectedEnv, state, prevState, lines });
      if (result.index !== step) setProgress({ session, step: result.index });
      if (!result.completed) return result.messages.map((l) => ({ ...l, text: stripInlineMarkdown(l.text) }));
      if (!exerciseCompleted) completeLesson(moduleId, lessonId);
      return [
        ...result.messages.map((l) => ({ ...l, text: stripInlineMarkdown(l.text) })),
        {
          type: 'info',
          text: nextLesson ? '→ « Suivant » pour passer à la leçon suivante.' : '→ Module terminé : « Tableau de bord » pour choisir la suite.',
        },
      ];
    },
    [exercise, step, session, selectedEnv, exerciseCompleted, completeLesson, moduleId, lessonId, nextLesson]
  );

  const lessonIndex = mod.lessons.findIndex((l) => l.id === lessonId);

  const handleNavigate = (target: { moduleId: string; lessonId: string } | null) => {
    if (!target) return;
    navigate(`/app/learn/${target.moduleId}/${target.lessonId}`);
  };

  const effectiveInstruction = exercise?.instructionByEnv?.[selectedEnv] ?? exercise?.instruction ?? '';
  const multiStep = steps.length > 1;
  const currentStep = finished ? undefined : steps[step];
  const setup = exercise?.setup;
  const setupNoteText = setup?.noteByEnv?.[selectedEnv] ?? setup?.note;
  const setupNote = setupNoteText ? [stripInlineMarkdown(setupNoteText)] : [];
  // Read when the terminal mounts, so it always starts at step 1.
  const exerciseIntro = multiStep
    ? [
        `Exercice en ${steps.length} étapes : ${stripInlineMarkdown(effectiveInstruction)}`,
        `Étape 1/${steps.length} : ${stripInlineMarkdown(stepInstruction(steps[0], selectedEnv))}`,
      ]
    : [`Exercice : ${stripInlineMarkdown(effectiveInstruction)}`];
  const welcomeMessage = exercise
    ? [
        `📚 ${lesson.title}`,
        ``,
        ...setupNote,
        ...(exerciseCompleted ? [`✓ Exercice déjà réussi : « Suivant » pour continuer, ou refaites-le.`] : []),
        ...exerciseIntro,
        ``,
      ]
    : [`📚 ${lesson.title}`, ``, `Terminal libre — pratiquez les commandes ci-dessous.`, ``];
  // Read once per terminal mount (lesson or environment change, « Réinitialiser »).
  const buildInitialState = useCallback(
    () => (setup ? setup.apply(createInitialState(), selectedEnv) : createInitialState()),
    [setup, selectedEnv],
  );

  return (
    <div className="h-full flex flex-col bg-[var(--github-bg)] text-[var(--github-text-primary)] overflow-hidden">
      {/* Top bar */}
      <div className="shrink-0 border-b border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] px-4 py-3 flex items-center gap-3">
        <Button
          type="button"
          variant="nav-link"
          size="tl-nav-inline"
          onClick={() => navigate('/app')}
          aria-label="Retour au tableau de bord"
          className="-ml-2"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Tableau de bord</span>
        </Button>

        <div className="text-[var(--github-border-primary)]">/</div>
        <span className="text-[var(--github-text-secondary)] text-sm hidden sm:inline">{mod.title}</span>
        <div className="text-[var(--github-border-primary)] hidden sm:block">/</div>
        <span className="text-[var(--github-text-primary)] text-sm truncate flex-1">{lesson.title}</span>

        <span className="text-[var(--github-text-secondary)] text-xs font-mono shrink-0">
          {lessonIndex + 1}/{mod.lessons.length}
        </span>

        {exerciseCompleted && <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />}

        {/* Mobile toggle */}
        <Button
          type="button"
          variant="ghost-gh"
          size="tl-nav-inline"
          onClick={() => setShowTerminal((v) => !v)}
          aria-pressed={showTerminal}
          aria-label={showTerminal ? 'Afficher le contenu de la leçon' : 'Afficher le terminal interactif'}
          className="lg:hidden px-3"
        >
          <Terminal className="size-3.5" aria-hidden="true" />
          <span className="text-xs">{showTerminal ? 'Contenu' : 'Terminal'}</span>
        </Button>
      </div>

      {/* Main split */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Lesson content */}
        <div className={`${showTerminal ? 'hidden' : 'flex'} lg:flex flex-col w-full lg:w-[44%] xl:w-[42%] border-r border-[var(--github-border-primary)] overflow-y-auto`}>
          <div className="p-5 lg:p-6 flex-1">
            {/* Lesson header */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: mod.color }} />
                <span className="text-xs text-[var(--github-text-secondary)]">{mod.title}</span>
              </div>
              <h1 className="text-[var(--github-text-primary)] mb-2">{lesson.title}</h1>
              <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed">{lesson.description}</p>
            </div>
            <CareerPathLessonNote moduleId={moduleId} lessonId={lessonId} />

            {/* Content blocks */}
            <div className="space-y-4">
              {lesson.blocks.map((block, i) => (
                <BlockRenderer key={i} block={block} env={selectedEnv} />
              ))}
            </div>

            {/* Exercise */}
            {lesson.exercise && (
              <div className={`mt-6 rounded-xl border p-4 transition-colors ${exerciseCompleted ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]'}`}>
                <div className="flex items-center gap-2 mb-3">
                  {exerciseCompleted ? (
                    <CheckCircle2 size={16} className="text-emerald-400" />
                  ) : (
                    <Terminal size={16} className="text-[var(--github-text-secondary)]" />
                  )}
                  <span className="text-sm text-[var(--github-text-primary)]">
                    {exerciseCompleted ? 'Exercice complété !' : 'Exercice pratique'}
                  </span>
                </div>

                <p className="text-[var(--github-text-primary)] text-sm">
                  {renderInlineMarkdown(effectiveInstruction)}
                </p>

                {multiStep && (
                  <ol className="mt-3 space-y-2" role="list" aria-label="Étapes de l'exercice">
                    {steps.map((s, i) => {
                      const done = i < step;
                      const current = i === step;
                      return (
                        <li key={i} className="flex gap-2 text-sm" aria-current={current ? 'step' : undefined}>
                          {done ? (
                            <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <span
                              aria-hidden="true"
                              className={`size-4 shrink-0 mt-0.5 rounded-full border text-[10px] leading-none flex items-center justify-center font-mono ${current ? 'border-emerald-400 text-emerald-400' : 'border-[var(--github-border-primary)] text-[var(--github-text-secondary)]'}`}
                            >
                              {i + 1}
                            </span>
                          )}
                          <span className={current ? 'text-[var(--github-text-primary)]' : 'text-[var(--github-text-secondary)]'}>
                            <span className="sr-only">
                              {done ? `Étape ${i + 1}, réussie : ` : current ? `Étape ${i + 1}, en cours : ` : `Étape ${i + 1} : `}
                            </span>
                            {renderInlineMarkdown(stepInstruction(s, selectedEnv))}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                <div role="status" aria-live="polite">
                  {finished && exercise && (
                    <div className="mt-3 space-y-3">
                      <p className="text-emerald-400 text-sm">{renderInlineMarkdown(exercise.successMessage)}</p>
                      <Button
                        type="button"
                        variant="emerald-soft"
                        size="tl-nav-cta"
                        className={NEXT_EMPHASIS}
                        onClick={() => (nextLesson ? handleNavigate(nextLesson) : navigate('/app'))}
                      >
                        <span>{nextLesson ? 'Suivant' : 'Tableau de bord'}</span>
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </div>

                {currentStep && (
                  <div className="mt-3">
                    <Button
                      type="button"
                      variant="nav-link"
                      size="tl-nav-inline-xs"
                      onClick={() => setShowHint((v) => !v)}
                      aria-expanded={showHint}
                      aria-controls={`lesson-hint-panel-${moduleId}-${lessonId}`}
                      className="-ml-2"
                    >
                      <Lightbulb className="size-3" aria-hidden="true" />
                      {showHint ? "Masquer l'indice" : "Afficher un indice"}
                    </Button>
                    {showHint && (
                      <p
                        id={`lesson-hint-panel-${moduleId}-${lessonId}`}
                        role="region"
                        aria-label="Indice"
                        className="mt-2 text-amber-400 text-xs font-mono bg-amber-500/5 border border-amber-500/20 rounded px-3 py-2"
                      >
                        💡 {renderInlineMarkdown(stepHint(currentStep, selectedEnv))}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Navigation — desktop only. On mobile the content pane is hidden
              when the terminal pane is active, so navigation lives in the
              persistent mobile footer below (THI-313). */}
          <div className="hidden lg:flex shrink-0 border-t border-[var(--github-border-primary)] px-5 py-4 items-center justify-between">
            <LessonNav
              prevLesson={prevLesson}
              nextLesson={nextLesson}
              onNavigate={handleNavigate}
              onDashboard={() => navigate('/app')}
              emphasizeNext={finished}
            />
          </div>
        </div>

        {/* Terminal */}
        <div className={`${showTerminal ? 'flex' : 'hidden'} lg:flex flex-col flex-1 min-w-0 min-h-0 p-4`}>
          <div className="flex items-center justify-between mb-3 shrink-0">
            <div className="flex items-center gap-2">
              <Terminal size={14} className="text-emerald-400" />
              <span className="text-sm text-[var(--github-text-secondary)]">Terminal interactif</span>
            </div>
            <Button
              type="button"
              variant="nav-link"
              size="tl-nav-inline-xs"
              onClick={() => setTerminal((t) => ({ ...t, session: t.session + 1 }))}
              aria-label="Réinitialiser le terminal"
              className="gap-1.5 -mr-2"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Réinitialiser</span>
            </Button>
          </div>
          <TerminalEmulator
            // A new environment is a new session: its prepared state (a Git repository
            // with Linux or Windows file modes) is only read when the terminal mounts.
            key={`${session}-${selectedEnv}`}
            onCommand={handleCommand}
            welcomeMessage={welcomeMessage}
            className="flex-1 min-h-0"
            username={terminalUsername}
            environment={selectedEnv}
            initialState={buildInitialState}
            reserveKeyBarEnd={isAiTutorEnabled()}
          />
        </div>
      </div>

      {/* Mobile-only persistent navigation (THI-313). The desktop nav lives
          inside the content pane, which is hidden when the terminal pane is
          active on mobile — without this footer, Précédent/Suivant would be
          unreachable from the terminal view. shrink-0 so it never scrolls away. */}
      <div className="lg:hidden shrink-0 border-t border-[var(--github-border-primary)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between bg-[var(--github-bg)]">
        <LessonNav
          prevLesson={prevLesson}
          nextLesson={nextLesson}
          onNavigate={handleNavigate}
          onDashboard={() => navigate('/app')}
          emphasizeNext={finished}
        />
      </div>
    </div>
  );
}

// A lesson whose module is still locked opens as a read-only preview: the
// theory is readable (a visitor from a search engine or a shared link gets the
// answer), and the terminal waits for the guided path or for free access.
function LockedLessonPreview({ mod, lesson, moduleId, lessonId }: {
  mod: Module;
  lesson: Lesson;
  moduleId: string;
  lessonId: string;
}) {
  useLessonSEO(mod, lesson, moduleId, lessonId);
  const navigate = useNavigate();
  const { selectedEnv } = useEnvironment();
  const { unlockTree, isModuleUnlocked, isLessonCompleted } = useProgress();
  const missing = unlockTree.find((u) => u.moduleId === moduleId)?.missingPrerequisiteLabels ?? [];

  // Where the guided path resumes: the first lesson not done in an open module.
  const resume = curriculum
    .filter((m) => isModuleUnlocked(m.id))
    .flatMap((m) => m.lessons.map((l) => ({ moduleId: m.id, lessonId: l.id })))
    .find((t) => !isLessonCompleted(t.moduleId, t.lessonId));

  return (
    <div className="min-h-full bg-[var(--github-bg)] overflow-y-auto">
      <div className="max-w-3xl mx-auto p-5 lg:p-8">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: mod.color }} />
            <span className="text-xs text-[var(--github-text-secondary)]">{mod.title}</span>
          </div>
          <h1 className="text-[var(--github-text-primary)] mb-2">{lesson.title}</h1>
          <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed">{lesson.description}</p>
        </div>
        <CareerPathLessonNote moduleId={moduleId} lessonId={lessonId} />

        <section
          aria-label="Aperçu de la leçon"
          className="mb-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4"
        >
          <div className="flex gap-3">
            <Lock size={16} className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm text-[var(--github-text-primary)]">Tu lis cette leçon en aperçu.</p>
              <p className="text-sm text-[var(--github-text-secondary)] leading-relaxed">
                {missing.length > 0
                  ? `Le terminal de pratique s'ouvre quand tu as terminé ${missing.join(' et ')}.`
                  : 'Le terminal de pratique s\'ouvre en suivant le parcours guidé.'}
                {' '}Tu connais déjà les bases ? Tu peux tout débloquer, ta progression reste enregistrée.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="emerald-soft"
              size="tl-nav-cta"
              onClick={() => navigate(resume ? `/app/learn/${resume.moduleId}/${resume.lessonId}` : '/app')}
            >
              Reprendre le parcours guidé
            </Button>
            <Button
              type="button"
              variant="nav-link"
              size="tl-nav-inline"
              onClick={() => setFreeAccess(true)}
              className="px-3 text-emerald-400 hover:text-emerald-300"
            >
              Je connais déjà les bases : tout débloquer
            </Button>
          </div>
        </section>

        <div className="space-y-4">
          {lesson.blocks.map((block, i) => (
            <BlockRenderer key={i} block={block} env={selectedEnv} />
          ))}
        </div>
      </div>
    </div>
  );
}

// Thin wrapper: resolves params, handles not-found and locked modules,
// then mounts LessonContent with a key so all child state resets naturally.
export function LessonPage() {
  const { moduleId = '', lessonId = '' } = useParams();
  const navigate = useNavigate();
  const { isModuleUnlocked } = useProgress();
  const { selectedEnv } = useEnvironment();
  // THI-275 Stage B2 — RBAC role forwarded to AiTutorPanel for per-role prompt
  const { role } = useUserRole();

  const mod = getModuleById(moduleId);
  const lesson = getLessonById(moduleId, lessonId);

  if (!mod || !lesson) {
    return (
      <div className="min-h-full bg-[var(--github-bg)] flex items-center justify-center text-[var(--github-text-secondary)]">
        <div className="text-center">
          <BookOpen size={48} className="mx-auto mb-4 opacity-30" />
          <p>Leçon introuvable</p>
          <Button
            type="button"
            variant="nav-link"
            size="tl-nav-inline"
            onClick={() => navigate('/app')}
            className="mt-4 px-4 text-emerald-400 hover:text-emerald-300"
          >
            Retour au tableau de bord
          </Button>
        </div>
      </div>
    );
  }

  if (!isModuleUnlocked(moduleId)) {
    return <LockedLessonPreview mod={mod} lesson={lesson} moduleId={moduleId} lessonId={lessonId} />;
  }

  return (
    <>
      <LessonContent
        key={`${moduleId}-${lessonId}`}
        mod={mod}
        lesson={lesson}
        moduleId={moduleId}
        lessonId={lessonId}
      />
      <AiTutorPanel
        lang="fr"
        role={role}
        // Raise the FAB above the lesson nav footer; on touch it then sits at the
        // end of the terminal key bar, which keeps that end free (reserveKeyBarEnd).
        liftAboveMobileBar
        lessonContext={{
          moduleSlug: moduleId,
          lessonSlug: lessonId,
          env: selectedEnv,
          // Lesson titles are the closest to a "goal" the curriculum exposes
          // today. If a richer `objective` field is added later, swap here.
          goal: lesson.title,
        }}
      />
    </>
  );
}
