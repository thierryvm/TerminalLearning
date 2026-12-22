/**
 * /app/epreuve/:examId — the épreuve that validates a level of the career
 * paths (decision @thierry, 19-20/12/2026). Today: niveau 1 « Fondations »,
 * common to every path.
 *
 * The scenario is drawn from the learner's id and an attempt number kept on
 * this device; « Nouveau chantier » draws the next one. The page grades the
 * final terminal state to tell the learner where they stand, but the level is
 * validated only when the server replays the same commands on the same
 * scenario and records the pass (api/verify-lesson.ts, migration 045).
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { CheckCircle2, Circle, ClipboardCheck, RotateCcw, Trophy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useEnvironment } from '../../context/EnvironmentContext';
import { createInitialState, type TerminalState } from '../../data/terminalEngine';
import {
  FOUNDATIONS_EXAM_ID,
  FOUNDATIONS_TASKS,
  drawFoundations,
  examSeed,
  foundationsState,
  gradeFoundations,
  type ExamGrade,
} from '../../data/exams/fondations';
import { progressFeedback, resumeRecap } from '../../data/exams/progressFeedback';
import { HELP_UNLOCK, helpLevel } from '../../data/exams/fondationsHelp';
import { useCareerPath } from '../../lib/careerPathChoice';
import { usePassedExams } from '../../lib/examResults';
import { readExamSession, writeExamSession } from '../../lib/examSession';
import { requestExamPass, type ExamPassOutcome } from '@/lib/verify/requestExamPass';
import { replayFoundations } from '@/lib/verify/replayExam';
import { REPLAY_LIMITS } from '@/lib/verify/replayExercise';
import { setReturnTo } from '@/lib/auth/returnToStorage';
import { rememberReturnLanguage } from '@/app/i18n/returnLanguage';
import { EXAM_COPY } from '@/app/i18n/exams';
import { useLocale } from '@/app/i18n/locale';
import { frenchPath, localizePath } from '@/app/i18n/paths';
import { useAppLanguage } from '@/app/i18n/useAppLanguage';
import { withAccount } from '../../data/commands/account';
import { terminalAccount } from '@/lib/username';
import { TerminalEmulator } from '../TerminalEmulator';
import { NotFound } from '../NotFound';
import { ExamTaskHelp } from './ExamTaskHelp';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';

const ATTEMPT_KEY = 'tl-exam-attempt';

function readAttempt(owner: string): number {
  try {
    const raw = window.localStorage.getItem(`${ATTEMPT_KEY}:${FOUNDATIONS_EXAM_ID}:${owner}`);
    const n = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isInteger(n) && n >= 0 && n <= 9999 ? n : 0;
  } catch {
    return 0;
  }
}

function writeAttempt(owner: string, n: number): void {
  try {
    window.localStorage.setItem(`${ATTEMPT_KEY}:${FOUNDATIONS_EXAM_ID}:${owner}`, String(n));
  } catch {
    // Private browsing: the attempt lives in memory only.
  }
}

type Verification = 'idle' | 'checking' | 'too-long' | ExamPassOutcome;

export function ExamPage() {
  const { examId } = useParams();
  if (examId !== FOUNDATIONS_EXAM_ID) return <NotFound />;
  return <FoundationsExam />;
}

function FoundationsExam() {
  useNoIndex();
  const locale = useLocale();
  const t = EXAM_COPY[locale];
  const { output } = useAppLanguage();
  const { user, session: authSession } = useAuth();
  const { selectedEnv } = useEnvironment();
  const followed = useCareerPath();
  const { passed, refresh } = usePassedExams();
  const location = useLocation();
  const navigate = useNavigate();
  const owner = user?.id ?? 'guest';

  // Help counters (fondationsHelp.ts), kept across a reload by examSession.ts.
  const [startedAt, setStartedAt] = useState(() => readExamSession(FOUNDATIONS_EXAM_ID, owner)?.startedAt ?? Date.now());
  const [failures, setFailures] = useState(() => readExamSession(FOUNDATIONS_EXAM_ID, owner)?.failures ?? 0);
  const [attempt, setAttempt] = useState(() => readAttempt(owner));
  const [attemptOwner, setAttemptOwner] = useState(owner);
  if (attemptOwner !== owner) {
    // Signed in or out on this page: the other person's attempt counter.
    setAttemptOwner(owner);
    setAttempt(readAttempt(owner));
    // The help counters belong to the account too (the session arrives after the first render).
    const saved = readExamSession(FOUNDATIONS_EXAM_ID, owner);
    setFailures(saved?.failures ?? 0);
    if (saved) setStartedAt(saved.startedAt);
  }
  const scenario = useMemo(() => drawFoundations(examSeed(owner, attempt)), [owner, attempt]);
  const accountName = terminalAccount(user);
  const terminalKey = `${owner}-${attempt}-${selectedEnv}-${accountName ?? ''}`;

  // An exam in progress survives a reload (examSession.ts): the commands saved
  // for this very site and system are replayed, as the server would.
  const restored = useMemo(() => {
    const saved = readExamSession(FOUNDATIONS_EXAM_ID, owner);
    const commands = saved && saved.attempt === attempt && saved.env === selectedEnv ? saved.commands : [];
    // A resumed exam keeps the name its commands were typed under, even if the profile changed.
    const as = commands.length > 0 ? saved?.account : accountName;
    const state = commands.length > 0 ? replayFoundations(scenario, selectedEnv, commands, as) : null;
    return state
      ? { key: terminalKey, account: as, commands, state, met: gradeFoundations(state, scenario, selectedEnv).met }
      : { key: terminalKey, account: accountName, commands: [] as string[], state: null, met: [] as string[] };
  }, [owner, attempt, selectedEnv, scenario, terminalKey, accountName]);
  const account = restored.account;

  // The commands of THIS terminal session, and its latest state.
  const transcript = useRef<{ key: string; commands: string[] }>({ key: '', commands: [] });
  // A new terminal (new site, environment or account) starts a new transcript.
  const current = useCallback(() => {
    if (transcript.current.key !== terminalKey) {
      transcript.current = { key: terminalKey, commands: restored.key === terminalKey ? [...restored.commands] : [] };
    }
    return transcript.current;
  }, [terminalKey, restored]);

  const [result, setResult] = useState<{ key: string; grade: ExamGrade } | null>(null);
  const [verification, setVerification] = useState<{ key: string; status: Verification }>({ key: terminalKey, status: 'idle' });
  // Help (fondationsHelp.ts): counted for the whole visit, a new site keeps it.
  const [minutes, setMinutes] = useState(0);
  useEffect(() => {
    // Counted from the start of the visit, a reload included.
    const timers = [HELP_UNLOCK.review.minutes, HELP_UNLOCK.hint.minutes].map((m) =>
      window.setTimeout(() => setMinutes((cur) => Math.max(cur, m)), Math.max(0, startedAt + m * 60_000 - Date.now())),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [startedAt]);
  const persist = useCallback(
    (commands: string[], failed: number, at = attempt) =>
      writeExamSession(FOUNDATIONS_EXAM_ID, owner, { attempt: at, env: selectedEnv, commands, account, failures: failed, startedAt }),
    [attempt, owner, selectedEnv, startedAt, account],
  );
  // Save the start of the visit at once: a reload before the first command keeps the help timers.
  useEffect(() => {
    if (!readExamSession(FOUNDATIONS_EXAM_ID, owner)) persist([], failures);
  }, [owner, persist, failures]);
  const help = helpLevel(failures, minutes);
  // Tasks met right now (request @thierry 20/12): replayed after every command,
  // so a task that comes undone (a file deleted) goes back to normal.
  const [live, setLive] = useState<{ key: string; met: string[] }>({ key: '', met: [] });
  const liveMet = live.key === terminalKey ? live.met : restored.key === terminalKey ? restored.met : [];
  // What the terminal last announced, to print only what changed.
  const announced = useRef<{ key: string; met: string[] }>({ key: '', met: [] });
  const taskOrder = useMemo(() => FOUNDATIONS_TASKS.map((task) => task.id), []);
  const handleCommand = useCallback(
    (_command: string, state: TerminalState) => {
      const met = gradeFoundations(state, scenario, selectedEnv).met;
      const before =
        announced.current.key === terminalKey ? announced.current.met : restored.key === terminalKey ? restored.met : [];
      announced.current = { key: terminalKey, met };
      return progressFeedback(taskOrder, before, met, t.progress);
    },
    [scenario, terminalKey, taskOrder, t, restored, selectedEnv],
  );

  const grade = result?.key === terminalKey ? result.grade : null;
  const status = verification.key === terminalKey ? verification.status : 'idle';

  const initialState = useCallback(
    () => (restored.key === terminalKey && restored.state) || withAccount(foundationsState(createInitialState(selectedEnv), scenario), account),
    [scenario, restored, terminalKey, selectedEnv, account],
  );
  const handleTyped = useCallback(
    (command: string) => {
      const session = current();
      session.commands.push(command);
      const state =
        session.commands.length > REPLAY_LIMITS.maxCommands ? null : replayFoundations(scenario, selectedEnv, session.commands, account);
      if (state) setLive({ key: terminalKey, met: gradeFoundations(state, scenario, selectedEnv).met });
      persist(session.commands, failures);
      // A grade or a server answer describes the work handed in, not what follows.
      setResult(null);
      setVerification((v) => (v.status === 'checking' ? v : { key: terminalKey, status: 'idle' }));
    },
    [current, terminalKey, scenario, selectedEnv, persist, failures, account],
  );

  const submit = () => {
    const session = current();
    // Graded by replaying the transcript, exactly as the server will.
    const tooLong = session.commands.length > REPLAY_LIMITS.maxCommands;
    const state = tooLong ? null : replayFoundations(scenario, selectedEnv, session.commands, account);
    if (!state) {
      setResult({ key: terminalKey, grade: { passed: false, met: [] } });
      setVerification({ key: terminalKey, status: 'too-long' });
      return;
    }
    const g = gradeFoundations(state, scenario, selectedEnv);
    setResult({ key: terminalKey, grade: g });
    if (!g.passed) {
      setFailures(failures + 1);
      persist(session.commands, failures + 1);
    }
    if (!g.passed || !authSession?.access_token || !user) return;
    const key = terminalKey;
    setVerification({ key, status: 'checking' });
    void requestExamPass(authSession.access_token, {
      examId: FOUNDATIONS_EXAM_ID,
      attempt,
      env: selectedEnv,
      commands: [...session.commands],
      account,
    }).then((outcome) => {
      setVerification((v) => (v.key === key ? { key, status: outcome } : v));
      if (outcome === 'verified') refresh();
    });
  };

  const newSite = () => {
    const next = (attempt + 1) % 10000;
    writeAttempt(owner, next);
    persist([], failures, next);
    setAttempt(next);
  };

  const signIn = () => {
    setReturnTo(frenchPath(location.pathname));
    rememberReturnLanguage(locale);
    navigate(`${localizePath('/', locale)}?login=open`);
  };

  const backTo = followed ? localizePath(`/parcours/${followed.slug}`, locale) : localizePath('/app', locale);
  const alreadyPassed = passed.has(FOUNDATIONS_EXAM_ID);

  return (
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      <Helmet>
        <title>{`${t.seoTitle} · Terminal Learning`}</title>
      </Helmet>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <p className="text-xs font-mono uppercase tracking-wider text-emerald-400 mb-1">{t.kicker}</p>
        <h1 className="text-2xl sm:text-3xl font-semibold mb-3">{t.title}</h1>
        <p className="text-sm text-[var(--github-text-secondary)] max-w-3xl mb-4">{t.intro}</p>
        <ul className="text-sm text-[var(--github-text-secondary)] max-w-3xl mb-4 space-y-1.5 list-disc pl-5">
          {t.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        {alreadyPassed && (
          <p className="flex items-center gap-2 text-sm text-emerald-400 mb-4">
            <Trophy size={16} aria-hidden="true" />
            {t.alreadyPassed}
          </p>
        )}
        {!user && (
          <Card variant="tl-surface" className="p-3 mb-4 flex flex-col sm:flex-row sm:items-center gap-3 border-amber-500/40">
            <p className="text-sm flex-1">{t.guest}</p>
            <Button type="button" variant="emerald-nav" onClick={signIn} className="shrink-0">
              {t.signIn}
            </Button>
          </Card>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* On a wide screen the tasks and their help keep the terminal's height and scroll
              inside, so the page stays one screen tall; on a phone they flow above the terminal. */}
          <section aria-labelledby="exam-tasks" className="lg:sticky lg:top-6 lg:self-start lg:max-h-[min(680px,calc(100dvh-3rem))] lg:overflow-y-auto lg:rounded-xl">
            <Card variant="tl-surface" className="p-4">
              <h2 id="exam-tasks" className="flex items-center gap-2 font-medium mb-1">
                <ClipboardCheck size={16} className="text-emerald-400" aria-hidden="true" />
                {t.tasksTitle}
              </h2>
              <p className="text-xs text-[var(--github-text-secondary)] mb-3 break-words">{t.siteIs(scenario.site)}</p>
              <p role="status" className={`text-xs text-amber-300 ${help > 0 ? 'mb-3' : ''}`}>
                {help > 0 ? t.help.unlocked : ''}
              </p>
              <div className="mb-3">
                <Progress
                  variant="tl"
                  value={(liveMet.length / FOUNDATIONS_TASKS.length) * 100}
                  aria-label={t.progress.label(liveMet.length, FOUNDATIONS_TASKS.length)}
                />
                <p className="mt-1 text-xs text-[var(--github-text-secondary)]">{t.progress.label(liveMet.length, FOUNDATIONS_TASKS.length)}</p>
              </div>
              <ol className="space-y-2.5">
                {FOUNDATIONS_TASKS.map((task, i) => {
                  const met = liveMet.includes(task.id);
                  return (
                    <li key={task.id} className="flex gap-2 text-sm">
                      {met ? (
                        // Mounted when the task becomes met: the pop plays once.
                        <CheckCircle2 size={16} className="tl-tick-pop shrink-0 mt-0.5 text-emerald-400" aria-hidden="true" />
                      ) : grade ? (
                        <Circle size={16} className="shrink-0 mt-0.5 text-amber-400" aria-hidden="true" />
                      ) : (
                        <span className="shrink-0 w-4 text-right font-mono text-xs mt-0.5 text-[var(--github-text-secondary)]">{i + 1}.</span>
                      )}
                      <div className={`min-w-0 break-words ${met ? 'text-[var(--github-text-secondary)]' : ''}`}>
                        {task.text[locale](scenario)}
                        {(met || grade) && <span className="sr-only">{` (${met ? t.taskMet : t.taskMissed})`}</span>}
                        {!met && <ExamTaskHelp taskId={task.id} level={help} locale={locale} />}
                      </div>
                    </li>
                  );
                })}
              </ol>
              <div className="flex flex-wrap gap-2 mt-4">
                <Button type="button" variant="emerald-nav" onClick={submit} disabled={status === 'checking'}>
                  {t.submit}
                </Button>
                <Button type="button" variant="ghost-gh" onClick={newSite} aria-label={t.newSiteAria} className="gap-1.5">
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {t.newSite}
                </Button>
              </div>
              <div aria-live="polite" className="mt-3 text-sm space-y-1">
                {grade && (
                  <p className={grade.passed ? 'text-emerald-400' : 'text-amber-300'}>
                    {t.score(grade.met.length, FOUNDATIONS_TASKS.length)}. {grade.passed ? t.passedLocal : t.failed}
                  </p>
                )}
                {grade?.passed && !user && <p className="text-[var(--github-text-secondary)]">{t.guest}</p>}
                {status === 'checking' && <p className="text-[var(--github-text-secondary)]">{t.checking}</p>}
                {status === 'verified' && (
                  <p className="flex items-start gap-2 text-emerald-400 font-medium">
                    <Trophy size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t.verified}</span>
                  </p>
                )}
                {status === 'not-verified' && <p className="text-amber-300">{t.notVerified}</p>}
                {status === 'unavailable' && <p className="text-amber-300">{t.unavailable}</p>}
                {status === 'too-long' && <p className="text-amber-300">{t.tooLong}</p>}
              </div>
              <Link
                to={backTo}
                className="inline-flex items-center min-h-11 mt-2 text-sm text-emerald-400 hover:text-emerald-300 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
              >
                {followed ? t.backToPath : t.backToDashboard}
              </Link>
            </Card>
          </section>
          {/* A fixed height, like the lesson terminal: the output scrolls inside and follows
              the last line, instead of the terminal growing with every command. On a wide
              screen it stays in view (sticky) while the tasks scroll beside it. */}
          <section aria-label={t.terminalLabel} className="min-h-[420px] h-[60vh] lg:h-[min(680px,calc(100dvh-3rem))] lg:min-h-[480px] lg:sticky lg:top-6 lg:self-start flex flex-col">
            <TerminalEmulator
              key={terminalKey}
              onTyped={handleTyped}
              onCommand={handleCommand}
              welcomeMessage={
                restored.key === terminalKey && restored.commands.length > 0
                  ? [
                      ...t.welcome(scenario.site).slice(0, -1),
                      t.resumed(restored.commands.length),
                      resumeRecap(taskOrder, restored.met, t.progress),
                      '',
                    ]
                  : t.welcome(scenario.site)
              }
              className="flex-1 min-h-0"
              environment={selectedEnv}
              initialState={initialState}
              localize={output}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
