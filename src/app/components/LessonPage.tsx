import { stripComment } from '@/app/data/commands/shellSyntax';
import { useState, useCallback, useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import {
  ChevronLeft, ChevronRight, CheckCircle2, Terminal,
  BookOpen, Lock,
} from 'lucide-react';
import {
  curriculum, getModuleById, getLessonById, getNextLesson, getPrevLesson,
  Module, Lesson,
} from '../data/curriculum';
import { useProgress } from '../context/ProgressContext';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { useLessonSEO } from '../hooks/useLessonSEO';
import { setFreeAccess } from '../lib/freeAccess';
import { terminalAccount } from '../../lib/username';
import { rememberReels } from '../../lib/signUpSource';
import { showAccount, withAccount } from '../data/commands/account';
import { useLessonLook } from '../hooks/useLessonLook';
import { KeepLook } from './lesson/KeepLook';
import { LookSwitch } from './lesson/LookSwitch';
import { renderInlineMarkdown, stripInlineMarkdown } from '../../lib/renderInlineMarkdown';
import { TerminalState, OutputLine, createInitialState } from '../data/terminalEngine';
import { exerciseSteps, progressExercise, stepHint, stepInstruction, successMessage } from '../data/exerciseSteps';
import { currentLessonKey } from '../data/movedLessons';
import { attemptKind, effort, HELP_AFTER, unlockedBy } from '../data/exerciseHelp';
import { opensFromReel } from '../data/reelTips';
import { recoveryFor } from '../data/exerciseRecovery';
import { keepPunctuation } from '../lib/typography';
import { stepAnswer } from '../data/lessonSolutions';
import { ExerciseHelp, type HelpContent } from './lesson/ExerciseHelp';
import { Reminders } from './lesson/Reminders';
import { TerminalHead } from './lesson/TerminalHead';
import { useLessonTerminal } from '../hooks/useLessonTerminal';
import { forgetLessonWork, writeLessonWork, type StepHelp, type TerminalScreen } from '../lib/lessonWork';
import { TerminalEmulator, type CommandDetail } from './TerminalEmulator';
import { BackLink } from './BackLink';
import { Button } from './ui/button';
import { AiTutor, aiTutorEnabled } from './AiTutor';
import { buildLessonContent } from '../data/lessonContext';
import { CareerPathLessonNote } from './paths/CareerPathLessonNote';
import { BlockRenderer } from './lesson/LessonBlocks';
import { LessonCommands } from './lesson/LessonCommands';
import { requestVerifiedPass } from '@/lib/verify/requestVerifiedPass';
import { VERIFIED_PASS_COPY, type VerifiedPassStatus } from '@/app/i18n/verifiedPass';
import { useLocale } from '@/app/i18n/locale';
import { APP_COPY } from '@/app/i18n/app';
import { moduleTitle } from '@/app/i18n/curriculum';
import { useAppLanguage, useLocalizePath } from '@/app/i18n/useAppLanguage';
import { PageLoader } from './PageLoader';
import { ENV_GLOW } from './landing/envGlow';
import { MenuButton } from './Sidebar';
import { useLayoutChrome } from './layoutChrome';

// Shared Précédent / Suivant (or Dashboard) navigation. Rendered in two places
// (THI-313): the desktop in-content footer AND a mobile-only persistent footer,
// so navigation is reachable from BOTH mobile panes (Contenu + Terminal). One
// definition keeps the two in sync.
type LessonTarget = { moduleId: string; lessonId: string } | null;

const NO_HELP: StepHelp = { tries: 0, looks: 0, recovery: null };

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
  const t = APP_COPY[useLocale()].lesson;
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
        <span>{t.previous}</span>
      </Button>

      {nextLesson ? (
        <Button
          type="button"
          variant="emerald-soft"
          size="tl-nav-cta"
          className={nextEmphasis}
          onClick={() => onNavigate(nextLesson)}
          aria-label={t.nextAria}
        >
          <span>{t.next}</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      ) : (
        <Button
          type="button"
          variant="emerald-soft"
          size="tl-nav-cta"
          className={nextEmphasis}
          onClick={onDashboard}
          aria-label={t.dashboardAria}
        >
          <span>{t.dashboard}</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      )}
    </>
  );
}

// The bar above every lesson, open or in preview: the way back to the page before,
// the dashboard, where the lesson sits, and its rank in the module. `children` holds the extras
// (done mark, mobile Contenu/Terminal toggle).
function LessonTopBar({ mod, lesson, lessonIndex, children }: {
  mod: Module;
  lesson: Lesson;
  lessonIndex: number;
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  const t = APP_COPY[useLocale()].lesson;
  const to = useLocalizePath();
  // On a phone this bar replaces the app's own: one bar, with the menu in it.
  const chrome = useLayoutChrome();
  const setOwnTopBar = chrome?.setOwnTopBar;
  useLayoutEffect(() => {
    if (!setOwnTopBar) return;
    setOwnTopBar(true);
    return () => setOwnTopBar(false);
  }, [setOwnTopBar]);
  return (
    <div className="shrink-0 min-h-14 border-b border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] px-3 sm:px-4 py-2 lg:py-3 flex items-center gap-2 sm:gap-3">
      {chrome && <MenuButton onClick={chrome.openMenu} news={chrome.news} />}
      <BackLink look="lesson" />
      <div className="text-[var(--github-border-primary)] max-lg:hidden" aria-hidden="true">|</div>
      <Button
        type="button"
        variant="nav-link"
        size="tl-nav-inline"
        onClick={() => navigate(to('/app'))}
        aria-label={t.dashboardAria}
        className={chrome ? 'max-lg:hidden' : 'max-sm:hidden'}
      >
        <span>{t.dashboard}</span>
      </Button>

      {/* Hidden on a phone, where the back arrow and the title stand alone. */}
      <div className="text-[var(--github-border-primary)] hidden sm:block">/</div>
      <span className="text-[var(--github-text-secondary)] text-sm hidden sm:inline">{mod.title}</span>
      <div className="text-[var(--github-border-primary)] hidden sm:block">/</div>
      <span className="text-[var(--github-text-primary)] text-sm truncate flex-1">{lesson.title}</span>

      <span className="text-[var(--github-text-secondary)] text-xs font-mono shrink-0">
        {lessonIndex + 1}/{mod.lessons.length}
      </span>
      {children}
    </div>
  );
}

// The lesson's opening: its module in its own colour, the title lit by the
// chosen system, and what the lesson is about. Shared by the open lesson and its preview.
function LessonHeader({ mod, lesson, lessonIndex }: { mod: Module; lesson: Lesson; lessonIndex: number }) {
  const t = APP_COPY[useLocale()].lesson;
  return (
    <header className="tl-lesson-head mb-6" style={{ '--tl-accent': mod.color } as CSSProperties}>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3 text-xs">
        <span className="tl-lesson-mod">{mod.title}</span>
        <span className="font-mono text-[var(--github-text-secondary)]">{t.lessonOf(lessonIndex + 1, mod.lessons.length)}</span>
      </p>
      <h1 className="tl-display tl-display-lit text-2xl sm:text-[1.75rem] leading-tight mb-2">{keepPunctuation(lesson.title)}</h1>
      <p className="text-[var(--github-text-secondary)] text-[0.9375rem] leading-relaxed">{keepPunctuation(lesson.description)}</p>
    </header>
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
  const { user, session: authSession, initialized } = useAuth();
  const { selectedEnv } = useEnvironment();
  const locale = useLocale();
  const t = APP_COPY[locale].lesson;
  const to = useLocalizePath();
  // What the terminal prints, in the reader's language (the exercise is checked on the French output).
  const { line: say, output } = useAppLanguage();

  useLessonSEO(mod, lesson, moduleId, lessonId);
  // The learner's name in the terminal, and in the lesson texts that show the same machine.
  const accountName = useMemo(() => terminalAccount(user), [user]);
  const alreadyCompleted = isLessonCompleted(moduleId, lessonId);
  // « Réinitialiser » shows the exercise as never done. The lesson keeps its
  // place in the progress: the button also serves to get out of a dead end.
  const [restarted, setStartedOver] = useState<boolean | null>(null);
  // A phone opens on the theory: read first, then the exercise in the terminal.
  const [showTerminal, setShowTerminal] = useState(false);
  const terminalPane = useRef<HTMLDivElement>(null);
  // Opened from the exercise, the terminal takes the focus the hidden theory pane held
  // (the pane, not the input: no on-screen keyboard springs up before the learner taps).
  const openTerminal = () => {
    setShowTerminal(true);
    requestAnimationFrame(() => terminalPane.current?.focus());
  };
  const lessonKey = `${moduleId}/${lessonId}`;
  const owner = user?.id ?? null;
  const stepCount = lesson.exercise ? exerciseSteps(lesson.exercise).length : 0;
  // The terminal, and what was left in it before a visit to another page.
  const { session, account, saved, draft, working, typed, startOver: startTerminalOver } = useLessonTerminal(lessonKey, {
    env: selectedEnv,
    account: accountName,
    owner,
    // The lesson was started over in another tab or on another device: its finished terminal is of no use.
    isUsable: (work) => stepCount === 0 || work.step < stepCount || isLessonCompleted(moduleId, lessonId),
  });
  const startedOver = restarted ?? saved?.startedOver ?? false;
  const mine = (text: string) => showAccount(text, account);
  // The exercise starts over with each session: progress belongs to the one it was made in.
  const [progress, setProgress] = useState({ session: -1, step: 0 });
  const step = progress.session === session ? progress.step : (saved?.step ?? 0);
  // Failed tries at the current step: they unlock its hint, then its answer.
  const [reached, setReached] = useState({ session: -1, step: 0, help: NO_HELP });
  const stepHelp = reached.session === session
    ? (reached.step === step ? reached.help : NO_HELP)
    : (saved?.step === step ? saved.help : NO_HELP);
  // Commands typed in this terminal session, as typed: the server replays them
  // to certify the pass (ADR-010). A new session starts a new transcript.
  const transcript = useRef<{ session: number; commands: string[] }>({ session: -1, commands: [] });
  // The server's answer for this session's pass (signed-in learners only).
  const [verification, setVerification] = useState<{ session: number; status: VerifiedPassStatus } | null>(null);
  const verificationStatus = verification?.session === session ? verification.status : null;

  const looks = useLessonLook(moduleId, selectedEnv, session, saved?.state);
  const { seeLook } = looks;

  const nextLesson = getNextLesson(moduleId, lessonId);
  const prevLesson = getPrevLesson(moduleId, lessonId);

  const exercise = lesson.exercise;
  const steps = exercise ? exerciseSteps(exercise) : [];
  // Done in this terminal session. No auto-advance: the learner reads the
  // result, then moves on with « Suivant » when ready.
  const finished = steps.length > 0 && step >= steps.length;
  const exerciseCompleted = finished || (alreadyCompleted && !startedOver);

  // Every command the terminal ran, `clear` included: the replay needs them all.
  const handleTyped = useCallback(
    (command: string) => {
      if (transcript.current.session !== session) transcript.current = { session, commands: [...(saved?.commands ?? [])] };
      transcript.current.commands.push(command);
      typed();
    },
    [session, saved, typed]
  );

  const handleCommand = useCallback(
    (command: string, state: TerminalState, { lines, prevState }: CommandDetail): OutputLine[] => {
      seeLook(state);
      if (!exercise) return [];
      // The exercise judges what ran: a comment (`ls # | tee f`) is not part of the command.
      const ran = stripComment(command.trim(), selectedEnv);
      const result = progressExercise(exercise, step, { command: ran, env: selectedEnv, state, prevState, lines });
      if (result.index !== step) setProgress({ session, step: result.index });
      // Translated before the inline markdown goes: a warning is recognised with its `code` marks.
      const messages = result.messages.map((l) => ({ ...l, text: stripInlineMarkdown(showAccount(say(l.text), account)) }));
      if (result.index === step && !result.completed && step < exerciseSteps(exercise).length) {
        const answer = stepAnswer(lessonKey, selectedEnv, step);
        const kind = attemptKind({ command: ran, answer, env: selectedEnv, prevState, state, lines, mission: exercise.mission });
        const tries = stepHelp.tries + (kind === 'try' ? 1 : 0);
        const looks = stepHelp.looks + (kind === 'look' ? 1 : 0);
        const now = effort(tries, looks);
        const unlocked = unlockedBy(effort(stepHelp.tries, stepHelp.looks), now);
        // A warning already says what went wrong: the hint would only repeat it.
        if (unlocked === 'hint' && messages.length === 0) {
          messages.push({ type: 'info', text: t.hintLine(stripInlineMarkdown(showAccount(stepHint(exerciseSteps(exercise)[step], selectedEnv), account))) });
        }
        if (unlocked === 'answer' && answer) messages.push({ type: 'info', text: t.answerLine });
        // Lost in another directory, or a file gone: the answer itself would fail.
        const recovery = answer && now >= HELP_AFTER.hint ? recoveryFor(exercise, step, answer, selectedEnv, state) : null;
        setReached({ session, step, help: { tries, looks, recovery } });
        // Said after a real try only: someone looking around knows they moved.
        if (recovery && kind === 'try') messages.push({ type: 'info', text: recovery === 'reset' ? t.startOver : t.goBack(recovery.cd) });
      }
      if (!result.completed) return messages;
      setStartedOver(false);
      if (!alreadyCompleted) completeLesson(moduleId, lessonId);
      const token = authSession?.access_token;
      if (token && exercise.browserOnly) setVerification({ session, status: 'browser' });
      else if (token) {
        const commands = [...transcript.current.commands];
        setVerification({ session, status: 'pending' });
        void requestVerifiedPass(token, { lessonKey, env: selectedEnv, commands, account }).then(
          (status) => setVerification((v) => (v?.session === session ? { session, status } : v)),
        );
      }
      return [...messages, { type: 'info', text: nextLesson ? t.thenNext : t.thenDashboard }];
    },
    [exercise, step, stepHelp, session, selectedEnv, alreadyCompleted, completeLesson, moduleId, lessonId, lessonKey, nextLesson, authSession, account, say, seeLook, t]
  );

  // Kept as it changes, so that any way out of the page finds it again. A terminal
  // where nothing was typed is not worth coming back to.
  const draftKept = useRef(false);
  const keepScreen = useCallback(
    (screen: TerminalScreen) => {
      // Until who is here is known, nothing is written over the work of a learner about to be recognised.
      if (!initialized) return;
      if (!working && !screen.draft) {
        if (draftKept.current) forgetLessonWork(lessonKey, selectedEnv);
        draftKept.current = false;
        return;
      }
      draftKept.current = screen.draft !== '';
      const commands = transcript.current.session === session ? transcript.current.commands : (saved?.commands ?? []);
      writeLessonWork(lessonKey, selectedEnv, { ...screen, owner, step, help: stepHelp, startedOver, commands });
    },
    [initialized, working, session, saved, lessonKey, selectedEnv, owner, step, stepHelp, startedOver],
  );

  const startOver = () => {
    startTerminalOver();
    setStartedOver(true);
  };

  const lessonIndex = mod.lessons.findIndex((l) => l.id === lessonId);

  const handleNavigate = (target: { moduleId: string; lessonId: string } | null) => {
    if (!target) return;
    navigate(to(`/app/learn/${target.moduleId}/${target.lessonId}`));
  };

  const effectiveInstruction = mine(exercise?.instructionByEnv?.[selectedEnv] ?? exercise?.instruction ?? '');
  const multiStep = steps.length > 1;
  const currentStep = finished ? undefined : steps[step];
  const help: HelpContent | null = currentStep
    ? {
        stepKey: `${session}-${step}`,
        hint: mine(stepHint(currentStep, selectedEnv)),
        answer: mine(stepAnswer(lessonKey, selectedEnv, step) ?? '') || undefined,
        unlocked: effort(stepHelp.tries, stepHelp.looks) >= HELP_AFTER.answer,
        recovery: stepHelp.recovery,
      }
    : null;
  const setup = exercise?.setup;
  const setupNoteText = setup?.noteByEnv?.[selectedEnv] ?? setup?.note;
  const setupNote = setupNoteText ? [stripInlineMarkdown(mine(say(setupNoteText)))] : [];
  // Read when the terminal mounts, so it always starts at step 1.
  const exerciseIntro = multiStep
    ? [
        t.introSteps(steps.length, stripInlineMarkdown(effectiveInstruction)),
        t.introFirstStep(steps.length, stripInlineMarkdown(mine(stepInstruction(steps[0], selectedEnv)))),
      ]
    : [t.intro(stripInlineMarkdown(effectiveInstruction))];
  const welcomeMessage = exercise
    ? [
        `📚 ${lesson.title}`,
        ``,
        ...setupNote,
        ...(exerciseCompleted ? [t.alreadyDone] : []),
        ...exerciseIntro,
        ``,
      ]
    : [`📚 ${lesson.title}`, ``, t.freeTerminal, ``];
  // Read once per terminal mount (lesson or environment change, « Réinitialiser »).
  const leftLines = useMemo(
    // Said once, in the language of today: the last visit may have been in the other one.
    () => saved && [...saved.lines.filter((l) => l.text !== APP_COPY.fr.lesson.restored && l.text !== APP_COPY.en.lesson.restored), { id: 0, type: 'info' as const, text: t.restored }],
    [saved, t],
  );
  const buildInitialState = useCallback(
    () => saved?.state ?? withAccount(setup ? setup.apply(createInitialState(selectedEnv), selectedEnv) : createInitialState(selectedEnv), account),
    [saved, setup, selectedEnv, account],
  );

  return (
    <div className="h-full flex flex-col bg-[var(--github-bg)] text-[var(--github-text-primary)] overflow-hidden">
      <LessonTopBar mod={mod} lesson={lesson} lessonIndex={lessonIndex}>
        {exerciseCompleted && <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />}

        {/* Mobile toggle */}
        <Button
          type="button"
          // The way between theory and terminal on a phone: as visible as "Suivant" below.
          variant="emerald-soft"
          size="tl-nav-cta"
          onClick={() => setShowTerminal((v) => !v)}
          aria-pressed={showTerminal}
          aria-label={showTerminal ? t.showContent : t.showTerminal}
          className="lg:hidden shrink-0 font-medium border-emerald-500/50"
        >
          {showTerminal ? <BookOpen className="size-4" aria-hidden="true" /> : <Terminal className="size-4" aria-hidden="true" />}
          <span>{showTerminal ? t.content : t.terminal}</span>
        </Button>
      </LessonTopBar>

      {/* Main split */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Lesson content */}
        <div className={`${showTerminal ? 'hidden' : 'flex'} lg:flex flex-col w-full lg:w-[44%] xl:w-[42%] border-r border-[var(--github-border-primary)] overflow-y-auto tl-lesson-pane`}>
          <div className="p-5 lg:p-6 flex-1">
            <LessonHeader mod={mod} lesson={lesson} lessonIndex={lessonIndex} />
            <CareerPathLessonNote moduleId={moduleId} lessonId={lessonId} />

            {/* Content blocks */}
            <div className="space-y-4">
              {lesson.blocks.map((block, i) => (
                <BlockRenderer key={i} block={block} env={selectedEnv} account={account} />
              ))}
            </div>

            <Reminders moduleId={moduleId} lessonId={lessonId} env={selectedEnv} account={account} />

            {/* Exercise */}
            {lesson.exercise && (
              <div
                className={`tl-exercise mt-6 rounded-xl p-4 ${exerciseCompleted ? 'tl-exercise-done' : ''}`}
                style={{ '--env-glow': ENV_GLOW[selectedEnv] } as CSSProperties}
              >
                <div className="flex items-center gap-2 mb-3">
                  {exerciseCompleted ? (
                    <CheckCircle2 size={16} className="text-emerald-400" />
                  ) : (
                    <Terminal size={16} className="text-[color-mix(in_srgb,var(--env-glow)_75%,white)]" />
                  )}
                  <span className="text-sm text-[var(--github-text-primary)]">
                    {exerciseCompleted ? t.exerciseDone : t.exercise}
                  </span>
                </div>

                <p className="text-[var(--github-text-primary)] text-sm">
                  {renderInlineMarkdown(effectiveInstruction)}
                </p>

                {multiStep && (
                  <ol className="mt-3 space-y-2" role="list" aria-label={t.stepsAria}>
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
                              {done ? t.stepDone(i + 1) : current ? t.stepCurrent(i + 1) : t.stepTodo(i + 1)}
                            </span>
                            {renderInlineMarkdown(mine(stepInstruction(s, selectedEnv)))}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {/* On a phone the terminal is one tap away, right where the exercise is read. */}
                {!finished && (
                  <Button
                    type="button"
                    variant="emerald-soft"
                    size="tl-nav-cta"
                    onClick={openTerminal}
                    className="lg:hidden mt-4 w-full justify-center"
                  >
                    <Terminal className="size-4" aria-hidden="true" />
                    <span>{t.openTerminal}</span>
                  </Button>
                )}

                <div role="status" aria-live="polite">
                  {/* No next button here: LessonNav (« Suivant » or « Tableau de bord ») lights up just below. */}
                  {finished && exercise && (
                    <div className="mt-3 space-y-3">
                      <p className="text-emerald-400 text-sm">{renderInlineMarkdown(mine(successMessage(exercise, selectedEnv)))}</p>
                      {verificationStatus && (
                        <p
                          data-testid="verified-pass"
                          data-status={verificationStatus}
                          className={`text-xs ${verificationStatus === 'verified' ? 'text-emerald-400' : 'text-[var(--github-text-secondary)]'}`}
                        >
                          {VERIFIED_PASS_COPY[locale][verificationStatus]}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {help && <ExerciseHelp help={help} />}
              </div>
            )}

            {exerciseCompleted && looks.current && <KeepLook look={looks.current} env={selectedEnv} />}

            <LessonCommands moduleId={moduleId} lessonId={lessonId} env={selectedEnv} />
          </div>

          {/* Navigation — desktop only. On mobile the content pane is hidden
              when the terminal pane is active, so navigation lives in the
              persistent mobile footer below (THI-313). */}
          <div className="hidden lg:flex shrink-0 border-t border-[var(--github-border-primary)] px-5 py-4 items-center justify-between">
            <LessonNav
              prevLesson={prevLesson}
              nextLesson={nextLesson}
              onNavigate={handleNavigate}
              onDashboard={() => navigate(to('/app'))}
              emphasizeNext={finished}
            />
          </div>
        </div>

        {/* Terminal */}
        <div ref={terminalPane} tabIndex={-1} aria-label={t.interactiveTerminal} role="region" className={`${showTerminal ? 'flex' : 'hidden'} lg:flex flex-col flex-1 min-w-0 min-h-0 p-4 focus:outline-none`}>
          <TerminalHead help={help} onReset={startOver}>
            {looks.offered && <LookSwitch env={selectedEnv} worn={looks.worn !== null} />}
          </TerminalHead>
          <TerminalEmulator
            // A new environment is a new session: its prepared state (a Git repository
            // with Linux or Windows file modes) is only read when the terminal mounts.
            key={`${session}-${selectedEnv}`}
            onCommand={handleCommand}
            onTyped={handleTyped}
            onScreen={keepScreen}
            welcomeMessage={welcomeMessage}
            leftLines={leftLines}
            leftDraft={draft}
            className={`flex-1 min-h-0${finished ? ' tl-app-terminal-done' : ''}`}
            environment={selectedEnv}
            initialState={buildInitialState}
            localize={output}
            look={looks.worn}
            reserveKeyBarEnd={aiTutorEnabled()}
          />
        </div>
      </div>

      {/* Mobile-only persistent navigation (THI-313). The desktop nav lives
          inside the content pane, which is hidden when the terminal pane is
          active on mobile — without this footer, Précédent/Suivant would be
          unreachable from the terminal view. shrink-0 so it never scrolls away. */}
      <div className="tl-lesson-footer lg:hidden shrink-0 border-t border-[var(--github-border-primary)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between bg-[var(--github-bg)]">
        <LessonNav
          prevLesson={prevLesson}
          nextLesson={nextLesson}
          onNavigate={handleNavigate}
          onDashboard={() => navigate(to('/app'))}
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
  const { unlockTree, isModuleUnlocked, isLessonEarned } = useProgress();
  const locale = useLocale();
  const t = APP_COPY[locale].lesson;
  const to = useLocalizePath();
  // The modules still to finish, under the name the reader sees.
  const missing = (unlockTree.find((u) => u.moduleId === moduleId)?.missingPrerequisites ?? []).map((id) => {
    const required = getModuleById(id);
    return required ? moduleTitle(required, locale) : id;
  });

  // Where the guided path resumes: the first lesson never done of an open
  // module not finished yet. A lesson added to a finished one opens nothing.
  const isFinished = (id: string) => unlockTree.find((u) => u.moduleId === id)?.earned;
  const resume = curriculum
    .filter((m) => isModuleUnlocked(m.id) && !isFinished(m.id))
    .flatMap((m) => m.lessons.map((l) => ({ moduleId: m.id, lessonId: l.id })))
    .find((t) => !isLessonEarned(t.moduleId, t.lessonId));

  const lessonIndex = mod.lessons.findIndex((l) => l.id === lessonId);
  const prevLesson = getPrevLesson(moduleId, lessonId);
  const nextLesson = getNextLesson(moduleId, lessonId);
  const goTo = (target: LessonTarget) => {
    if (target) navigate(to(`/app/learn/${target.moduleId}/${target.lessonId}`));
  };

  return (
    <div className="h-full flex flex-col bg-[var(--github-bg)] overflow-hidden">
      <LessonTopBar mod={mod} lesson={lesson} lessonIndex={lessonIndex} />
      <div className="flex-1 min-h-0 overflow-y-auto tl-lesson-pane">
      <div className="max-w-3xl mx-auto p-5 lg:p-8">
        <LessonHeader mod={mod} lesson={lesson} lessonIndex={lessonIndex} />
        <CareerPathLessonNote moduleId={moduleId} lessonId={lessonId} />

        <section
          aria-label={t.previewAria}
          className="mb-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4"
        >
          <div className="flex gap-3">
            <Lock size={16} className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm text-[var(--github-text-primary)]">{t.previewTitle}</p>
              <p className="text-sm text-[var(--github-text-secondary)] leading-relaxed">
                {missing.length > 0 ? t.previewAfter([missing.slice(0, -1).join(', '), ...missing.slice(-1)].filter(Boolean).join(t.and)) : t.previewGuided}
                {' '}{t.previewKnown}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="emerald-soft"
              size="tl-nav-cta"
              onClick={() => navigate(to(resume ? `/app/learn/${resume.moduleId}/${resume.lessonId}` : '/app'))}
            >
              {t.resumeGuided}
            </Button>
            <Button
              type="button"
              variant="nav-link"
              size="tl-nav-inline"
              onClick={() => setFreeAccess(true)}
              className="px-3 text-emerald-400 hover:text-emerald-300"
            >
              {t.unlockAll}
            </Button>
          </div>
        </section>

        <div className="space-y-4">
          {lesson.blocks.map((block, i) => (
            <BlockRenderer key={i} block={block} env={selectedEnv} />
          ))}
        </div>
        <LessonCommands moduleId={moduleId} lessonId={lessonId} env={selectedEnv} />
      </div>
      </div>
      {/* The same Précédent / Suivant as an open lesson: a preview is never a dead end. */}
      <div className="shrink-0 border-t border-[var(--github-border-primary)] px-4 lg:px-8 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between bg-[var(--github-bg)]">
        <LessonNav
          prevLesson={prevLesson}
          nextLesson={nextLesson}
          onNavigate={goTo}
          onDashboard={() => navigate(to('/app'))}
        />
      </div>
    </div>
  );
}

// Thin wrapper: resolves params, handles not-found and locked modules,
// then mounts LessonContent with a key so all child state resets naturally.
export function LessonPage() {
  const { moduleId = '', lessonId = '' } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const { isModuleUnlocked } = useProgress();
  const { selectedEnv } = useEnvironment();

  const locale = useLocale();
  const t = APP_COPY[locale].lesson;
  const to = useLocalizePath();
  const language = useAppLanguage();

  const frenchModule = getModuleById(moduleId);
  const frenchLesson = getLessonById(moduleId, lessonId);
  // Same module and lesson, in the reader's language: validators, steps and setup are untouched.
  const mod = useMemo(
    () => frenchModule && { ...frenchModule, title: moduleTitle(frenchModule, locale) },
    [frenchModule, locale],
  );
  const lesson = useMemo(
    () => (frenchLesson && language.ready ? language.lesson(moduleId, frenchLesson) : undefined),
    [frenchLesson, language, moduleId],
  );

  const fromReel = opensFromReel(moduleId, lessonId, search);
  useEffect(() => { if (fromReel) rememberReels(); }, [fromReel]);

  const movedTo = currentLessonKey(`${moduleId}/${lessonId}`);
  if (movedTo !== `${moduleId}/${lessonId}`) return <Navigate to={to(`/app/learn/${movedTo}`)} replace />;

  if (!frenchModule || !frenchLesson) {
    return (
      <div className="min-h-full bg-[var(--github-bg)] flex items-center justify-center text-[var(--github-text-secondary)]">
        <div className="text-center">
          <BookOpen size={48} className="mx-auto mb-4 opacity-30" />
          <p>{t.notFound}</p>
          <Button
            type="button"
            variant="nav-link"
            size="tl-nav-inline"
            onClick={() => navigate(to('/app'))}
            className="mt-4 px-4 text-emerald-400 hover:text-emerald-300"
          >
            {t.back}
          </Button>
        </div>
      </div>
    );
  }

  // The English lesson is loaded on demand: wait for it rather than flash the French one.
  if (!mod || !lesson) return <PageLoader />;

  if (!isModuleUnlocked(moduleId) && !fromReel) {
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
      <AiTutor
        lang={locale}
        // No role on purpose: in a lesson everyone, teachers included, gets the
        // tutor of the lesson (staff prompts do not know the lesson).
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
          content: buildLessonContent(lesson, selectedEnv),
          hasExercise: lesson.exercise !== undefined,
        }}
      />
    </>
  );
}
