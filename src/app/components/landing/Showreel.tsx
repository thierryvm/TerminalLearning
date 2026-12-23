import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import {
  Monitor, ListChecks, Route, Bot, Users, Pause, Play, Check, CheckCircle2,
  Copy, ShieldCheck, KeyRound, BookOpen, Briefcase, Flag,
} from 'lucide-react';
import { useInView } from '../../hooks/useInView';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MODULE_ICONS } from '../../data/moduleIcons';
import { useLocale, type Locale } from '../../i18n/locale';
import { LANDING_COPY, getCareerPaths, getLandingContent } from '../../i18n/landing';
import { TerminalLineText } from '../TerminalLineText';
import { DEMO_HOST, EXERCISE_DEMO, SYSTEM_DEMOS, TUTOR_DEMO } from './terminalSequences';
import './showreel.css';

/**
 * Showreel — a short motion-design tour of what the app does, under the hero.
 *
 * Pure CSS choreography (showreel.css): no animation library, no video, no
 * canvas. The tour advances when the timeline under the active tab ends, so
 * pausing that CSS animation pauses the tour as well. It waits until the stage
 * is on screen, stops while hovered or while a tab has keyboard focus, and has
 * a pause button (WCAG 2.2.2). With reduced motion it never moves: each scene
 * shows its final frame and the visitor picks scenes with the tabs.
 *
 * Every terminal line below is what the practice terminal answers: the commands
 * live in terminalSequences.ts and are replayed in the engine by
 * src/test/terminalSequences.test.ts. The exercise is a real lesson; the
 * class and tutor scenes only show shipped features (FOR_TEACHERS,
 * ROADMAP_AVAILABLE in landingContent.ts).
 */

/** How long a scene stays on screen before the tour moves on. */
export const SCENE_MS = 7000;

/** Inline CSS variables read by showreel.css (--d delay in ms, --n typed characters). */
function v(vars: Record<string, string | number>): CSSProperties {
  const style: Record<string, string> = {};
  for (const [key, value] of Object.entries(vars)) {
    style[`--${key}`] = typeof value === 'number' && key !== 'n' && key !== 'to' ? `${value}ms` : String(value);
  }
  return style as CSSProperties;
}

/** A command typed character by character, starting at `at` ms; returns when it ends. */
function Typed({ text, at }: { text: string; at: number }) {
  return <span className="sr-type" style={v({ n: text.length, d: at })}>{text}</span>;
}
const typedEnd = (text: string, at: number) => at + text.length * 55;

// ── Window chrome shared by the scenes ──────────────────────────────────────

function Window({ title, children, className = '', style }: { title: ReactNode; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div style={style} className={`rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-bg)]/90 shadow-2xl shadow-black/40 overflow-hidden ${className}`}>
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
        <span className="ml-2 text-[11px] font-mono text-[var(--github-text-secondary)] truncate">{title}</span>
      </div>
      {children}
    </div>
  );
}

function BashPrompt({ dir = '~' }: { dir?: string }) {
  return (
    <>
      <span className="text-emerald-400">user@{DEMO_HOST}</span>
      <span className="text-[var(--github-text-secondary)]">:</span>
      <span className="text-blue-400">{dir}</span>
      <span className="text-[var(--github-text-secondary)]">$ </span>
    </>
  );
}

// ── Scene 1 — one lesson, three systems ─────────────────────────────────────

const SLOT_MS = 2200;

const SYSTEMS = [
  {
    id: 'linux', label: 'Linux', shell: 'bash', accent: 'text-emerald-400',
    prompt: <BashPrompt />, demo: SYSTEM_DEMOS.linux,
  },
  {
    id: 'macos', label: 'macOS', shell: 'zsh', accent: 'text-violet-400',
    prompt: (<><span className="text-violet-400">user@{DEMO_HOST}</span><span className="text-[var(--github-text-secondary)]">{' ~ % '}</span></>),
    demo: SYSTEM_DEMOS.macos,
  },
  {
    id: 'windows', label: 'Windows', shell: 'PowerShell', accent: 'text-sky-400',
    prompt: (<><span className="text-sky-400">PS </span><span>C:\Users\user</span><span className="text-sky-400">&gt; </span></>),
    demo: SYSTEM_DEMOS.windows,
  },
] as const;

function SystemsScene() {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4 px-4">
      <div className="relative grid grid-cols-3 w-full max-w-sm p-1 rounded-xl bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] sr-in">
        <span className="sr-pill absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-emerald-500/15 border border-emerald-500/40" />
        {SYSTEMS.map((s) => (
          <span key={s.id} className={`relative z-10 py-1.5 text-center text-xs sm:text-sm font-medium ${s.accent}`}>{s.label}</span>
        ))}
      </div>

      <div className="relative w-full max-w-lg h-[14.75rem]">
        {SYSTEMS.map((s, k) => {
          const start = k * SLOT_MS;
          const last = k === SYSTEMS.length - 1;
          const outAt = typedEnd(s.demo.command, start + 350) + 150;
          return (
            <Window
              key={s.id}
              title={`terminal — ${s.shell}`}
              className={`absolute inset-0 ${last ? 'sr-in' : 'sr-flash'}`}
              style={v({ d: start, slot: SLOT_MS })}
            >
              <div className="p-3 sm:p-4 font-mono text-[11px] sm:text-xs leading-[1.6] text-left text-[var(--github-text-primary)]">
                <div>{s.prompt}<Typed text={s.demo.command} at={start + 350} /></div>
                {s.demo.output.map((line, i) => (
                  <div key={i} className="sr-in whitespace-pre-wrap text-[var(--github-text-secondary)]" style={v({ d: outAt })}><TerminalLineText text={line.text} parts={line.parts} environment={s.id} /></div>
                ))}
                <div className="sr-in whitespace-nowrap" style={v({ d: outAt + 150 })}>
                  {s.prompt}<span className="sr-cursor" />
                </div>
              </div>
            </Window>
          );
        })}
      </div>
    </div>
  );
}

// ── Scene 2 — you practise, the app checks ──────────────────────────────────

// The exercise of the lesson « git init ». Each step's label is LANDING_COPY[locale].reel.exercise.steps[i].
const EXERCISE = EXERCISE_DEMO.map((step, i) => ({ ...step, at: [300, 1750, 3050][i] }));
const LAST_STEP = EXERCISE[EXERCISE.length - 1];
const EXERCISE_DONE = typedEnd(LAST_STEP.command, LAST_STEP.at) + 250;
// It is the first lesson of its module.
const LESSONS_DONE = 1;

function ExerciseScene() {
  const locale = useLocale();
  const t = LANDING_COPY[locale].reel;
  const { MODULE_PREVIEWS } = getLandingContent(locale);
  const GIT_MODULE = MODULE_PREVIEWS.find((m) => m.id === 'git') ?? MODULE_PREVIEWS[0];
  return (
    <div className="h-full grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5 content-center px-4 md:px-8">
      <Window title="terminal — bash" className="sr-in">
        <div className="px-3 py-2 sm:p-4 font-mono text-[11px] sm:text-xs leading-[1.5] sm:leading-[1.7] text-left text-[var(--github-text-primary)]">
          {EXERCISE.map((e, i) => (
            <div key={e.command} className="sr-in" style={v({ d: i === 0 ? 0 : e.at - 200 })}>
              <div><BashPrompt dir={e.dir} /><Typed text={e.command} at={e.at} /></div>
              {/* mkdir and cd print nothing when they succeed; the terminal shows git's confirmation in green. */}
              {e.output.map((line) => (
                <div key={line.text} className="sr-in break-all text-emerald-400" style={v({ d: typedEnd(e.command, e.at) + 100 })}>{line.text}</div>
              ))}
            </div>
          ))}
          <div className="sr-in whitespace-nowrap" style={v({ d: EXERCISE_DONE })}>
            <BashPrompt dir={LAST_STEP.dir} /><span className="sr-cursor" />
          </div>
        </div>
      </Window>

      <div className="sr-in rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]/90 px-3 py-2.5 sm:p-4 text-left" style={v({ d: 150 })}>
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--github-text-primary)] mb-1.5 sm:mb-2.5">
          <ListChecks size={14} className="text-emerald-400" aria-hidden="true" />
          {t.exercise.title}
        </div>
        <ul className="space-y-1 sm:space-y-1.5 mb-2 sm:mb-3">
          {EXERCISE.map((e, i) => (
            <li key={e.command} className="flex items-center gap-2 text-[11px] sm:text-xs text-[var(--github-text-secondary)]">
              <span className="relative w-4 h-4 shrink-0 rounded-full border border-[var(--github-border-primary)]">
                <span className="sr-pop absolute inset-0 grid place-items-center rounded-full bg-emerald-500 text-[var(--github-bg)]" style={v({ d: typedEnd(e.command, e.at) + 120 })}>
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                </span>
              </span>
              <span>{i + 1}. {t.exercise.steps[i]}</span>
            </li>
          ))}
        </ul>
        <div className="sr-pop relative overflow-hidden rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 sm:py-2 flex items-center gap-2" style={v({ d: EXERCISE_DONE + 100 })}>
          <span className="sr-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent" style={v({ d: EXERCISE_DONE + 300 })} />
          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-emerald-300">{t.exercise.done}</span>
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="flex justify-between text-[10px] sm:text-[11px] font-mono text-[var(--github-text-secondary)] mb-1">
            <span>{GIT_MODULE.title}</span>
            <span className="sr-in" style={v({ d: EXERCISE_DONE + 400 })}>{LESSONS_DONE} / {GIT_MODULE.lessonCount}</span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--github-bg)] overflow-hidden">
            <div className="sr-grow-x h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ ...v({ d: EXERCISE_DONE + 400 }), width: `${(LESSONS_DONE / GIT_MODULE.lessonCount) * 100}%`, '--from': '0' } as CSSProperties} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Scene 3 — modules, five levels, progress saved ──────────────────────────

const LEVELS = [1, 2, 3, 4, 5] as const;

function PathScene() {
  const locale = useLocale();
  const t = LANDING_COPY[locale].reel;
  const { MODULE_PREVIEWS, LEVEL_BADGE } = getLandingContent(locale);
  let order = 0;
  const DONE = 3; // modules shown as finished in the demo
  const doneAt = 220 + MODULE_PREVIEWS.length * 140 + 200;
  return (
    <div className="h-full flex flex-col justify-center px-4 md:px-10 text-left">
      <div className="relative">
        <div className="absolute left-[0.4rem] top-2 bottom-2 w-px bg-[var(--github-border-primary)]" />
        <div className="sr-grow-y absolute left-[0.4rem] top-2 bottom-2 w-px bg-gradient-to-b from-emerald-400 via-blue-400 to-red-400" style={v({ d: 200 })} />
        <ol className="space-y-1.5 sm:space-y-3 lg:space-y-4">
          {LEVELS.map((level) => {
            const badge = LEVEL_BADGE[level];
            const mods = MODULE_PREVIEWS.filter((m) => (m.level ?? 1) === level);
            return (
              <li key={level} className="relative pl-6">
                <span className={`sr-pop absolute left-0 top-1.5 w-[0.85rem] h-[0.85rem] rounded-full border-2 ${badge.border} bg-[var(--github-bg)]`} style={v({ d: 200 + order * 140 })} />
                <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                  <span className={`sr-in text-[10px] font-mono mr-1 ${badge.text}`} style={v({ d: 200 + order * 140 })}>{badge.label}</span>
                  {mods.map((m) => {
                    const Icon = MODULE_ICONS[m.iconName] ?? BookOpen;
                    const i = order++;
                    return (
                      <span
                        key={m.id}
                        className="sr-slide relative inline-flex items-center gap-1.5 px-2 py-0.5 sm:py-1 lg:px-2.5 lg:py-1.5 rounded-md border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] text-[10px] sm:text-[11px] lg:text-xs text-[var(--github-text-primary)]"
                        style={v({ d: 220 + i * 140 })}
                      >
                        <Icon size={11} style={{ color: m.color }} aria-hidden="true" />
                        {m.title}
                        {i < DONE && (
                          <span className="sr-pop grid place-items-center w-3.5 h-3.5 rounded-full bg-emerald-500 text-[var(--github-bg)]" style={v({ d: doneAt + i * 220 })}>
                            <Check size={9} strokeWidth={3} aria-hidden="true" />
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="sr-in mt-2.5 sm:mt-4 flex items-center gap-3" style={v({ d: doneAt + 300 })}>
        <div className="flex-1 h-1.5 rounded-full bg-[var(--github-border-secondary)] overflow-hidden">
          <div className="sr-grow-x h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-400" style={{ ...v({ d: doneAt + 400 }), width: `${Math.round((DONE / MODULE_PREVIEWS.length) * 100)}%` }} />
        </div>
        <span className="text-[10px] sm:text-[11px] font-mono text-[var(--github-text-secondary)] whitespace-nowrap">
          {t.saved(DONE, MODULE_PREVIEWS.length)}
        </span>
      </div>
    </div>
  );
}

// ── Scene 4 — a path for your job ───────────────────────────────────────────

function CareerScene() {
  const locale = useLocale();
  const t = LANDING_COPY[locale].reel;
  const { MODULE_PREVIEWS } = getLandingContent(locale);
  const CAREER_PATHS = getCareerPaths(locale);
  // The demo picks one path; it comes first so a narrow screen still shows it.
  const DEMO_PATH = CAREER_PATHS.find((p) => p.slug === 'cybersecurite') ?? CAREER_PATHS[0];
  const PATH_CHIPS = [DEMO_PATH, ...CAREER_PATHS.filter((p) => p !== DEMO_PATH)];
  const pickAt = 250 + PATH_CHIPS.length * 110 + 250;
  const stepsAt = pickAt + 500;
  const missionAt = stepsAt + DEMO_PATH.steps.length * 220 + 200;
  return (
    <div className="h-full flex flex-col justify-center gap-2 px-4 md:px-10 text-left">
      {/* One line that fades out below the large layout, where the path needs the height. */}
      <div className="shrink-0 flex flex-nowrap lg:flex-wrap gap-1.5 overflow-hidden sm:mr-12 lg:mr-3 [mask-image:linear-gradient(to_right,black_80%,transparent)] lg:[mask-image:none]">
        {PATH_CHIPS.map((p, i) => (
          <span
            key={p.slug}
            className={`sr-in shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] sm:text-[11px] ${
              p === DEMO_PATH
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] text-[var(--github-text-secondary)]'
            }`}
            style={v({ d: 250 + i * 110 })}
          >
            {p === DEMO_PATH && <span className="sr-pop" style={v({ d: pickAt })}><Check size={10} strokeWidth={3} aria-hidden="true" /></span>}
            {p.title}
          </span>
        ))}
      </div>

      <div className="sr-in rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-bg)]/90 px-3 py-2.5 sm:p-3 shadow-2xl shadow-black/40" style={v({ d: pickAt + 150 })}>
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--github-text-primary)] mb-1.5 sm:mb-2">
          <Briefcase size={14} className="text-emerald-400" aria-hidden="true" />
          {t.career.path} · {DEMO_PATH.title}
        </div>
        <ol className="space-y-0.5 lg:space-y-1">
          {DEMO_PATH.steps.map((step, i) => {
            const mod = MODULE_PREVIEWS.find((m) => m.id === step.moduleId);
            const Icon = (mod && MODULE_ICONS[mod.iconName]) ?? BookOpen;
            return (
              <li key={step.moduleId} className="sr-slide flex items-center gap-2 min-w-0 text-[11px] sm:text-xs" style={v({ d: stepsAt + i * 220 })}>
                <span className="w-4 shrink-0 text-right font-mono text-[10px] text-[var(--github-text-secondary)]">{i + 1}</span>
                <Icon size={12} className="shrink-0" style={{ color: mod?.color }} aria-hidden="true" />
                <span className="shrink-0 text-[var(--github-text-primary)]">{mod?.title ?? step.moduleId}</span>
                <span className="hidden sm:inline truncate text-[var(--github-text-secondary)]">· {step.why}</span>
              </li>
            );
          })}
        </ol>
        <div className="sr-in mt-2 flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-1.5 text-[10px] sm:text-[11px]" style={v({ d: missionAt })}>
          <Flag size={12} className="text-amber-400 shrink-0" aria-hidden="true" />
          <span className="truncate text-[var(--github-text-primary)]">{t.career.mission}{locale === 'fr' ? ' : ' : ': '}{DEMO_PATH.mission.title}</span>
          <span className="ml-auto shrink-0 text-amber-300/90">{t.career.soon}</span>
        </div>
      </div>
    </div>
  );
}

// ── Scene 5 — an AI tutor that puts you on the track ────────────────────────

function TutorScene() {
  const t = LANDING_COPY[useLocale()].reel.tutor;
  const { command: cmd, output, check } = TUTOR_DEMO;
  const errAt = typedEnd(cmd, 300) + 150;
  const askAt = errAt + 500;
  const dotsAt = askAt + 450;
  const answerAt = dotsAt + 1200;
  return (
    <div className="h-full flex flex-col justify-center gap-3 px-4 md:px-10 text-left">
      <Window title="terminal — bash" className="sr-in">
        <div className="p-3 font-mono text-[11px] sm:text-xs leading-[1.7] text-[var(--github-text-primary)]">
          <div><BashPrompt /><Typed text={cmd} at={300} /></div>
          <div className="sr-in text-red-400" style={v({ d: errAt })}>{output[0].text}</div>
        </div>
      </Window>

      <div className="sr-in rounded-xl border border-violet-500/30 bg-violet-500/5 p-3" style={v({ d: askAt - 150 })}>
        <div className="flex items-center gap-2 text-[11px] font-semibold text-violet-300 mb-2">
          <Bot size={14} aria-hidden="true" /> {t.name}
          <span className="ml-auto inline-flex items-center gap-1 font-normal text-[10px] text-[var(--github-text-secondary)]">
            <KeyRound size={11} aria-hidden="true" /> {t.key}
          </span>
        </div>
        <div className="space-y-2">
          <div className="sr-in ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] px-2.5 py-1.5 text-[11px] sm:text-xs text-[var(--github-text-primary)]" style={v({ d: askAt })}>
            {t.question}
          </div>
          {/* The dots sit where the answer will appear, so nothing shifts when it does. */}
          <div className="relative">
          <div className="sr-dots-window absolute left-0 top-0" style={v({ d: dotsAt })}>
            <span className="inline-flex gap-1 rounded-lg bg-violet-500/10 px-2.5 py-2">
              <span className="sr-dot w-1.5 h-1.5 rounded-full bg-violet-300" />
              <span className="sr-dot w-1.5 h-1.5 rounded-full bg-violet-300" />
              <span className="sr-dot w-1.5 h-1.5 rounded-full bg-violet-300" />
            </span>
          </div>
          <div className="sr-in w-fit max-w-[92%] rounded-lg rounded-bl-sm bg-violet-500/10 border border-violet-500/25 px-2.5 py-1.5 text-[11px] sm:text-xs leading-relaxed text-[var(--github-text-primary)]" style={v({ d: answerAt })}>
            {t.answerStart}{' '}
            <code className="font-mono text-violet-300">{check}</code>{t.answerEnd}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Scene 6 — a class in two minutes ────────────────────────────────────────

const STUDENTS = ['LM', 'AK', 'SB', 'NR', 'YT', 'EC', 'IV', 'OD'] as const;
const STUDENT_COLORS = [
  'bg-emerald-500/20 text-emerald-300', 'bg-blue-500/20 text-blue-300', 'bg-violet-500/20 text-violet-300',
  'bg-amber-500/20 text-amber-300', 'bg-pink-500/20 text-pink-300', 'bg-cyan-500/20 text-cyan-300',
  'bg-orange-500/20 text-orange-300', 'bg-teal-500/20 text-teal-300',
] as const;
const CLASS_SIZE = 24;
// A code as the database makes it: 6 random bytes in hexadecimal (migration 016).
const DEMO_CODE = '3f9a1c07be42';

function ClassScene() {
  const t = LANDING_COPY[useLocale()].reel.classroom;
  const codeAt = 700;
  const copiedAt = typedEnd(DEMO_CODE, codeAt) + 250;
  const joinAt = copiedAt + 400;
  return (
    <div className="h-full flex items-center justify-center px-4 md:px-10">
      <div className="sr-in w-full max-w-lg rounded-xl border border-blue-500/25 bg-[var(--github-bg)]/90 p-4 text-left shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 text-[11px] text-blue-300 font-semibold mb-3">
          <Users size={14} aria-hidden="true" /> {t.space}
        </div>
        <div className="sr-in text-sm font-semibold text-[var(--github-text-primary)]" style={v({ d: 250 })}>{t.name}</div>
        <div className="sr-in mt-3 flex items-center gap-2" style={v({ d: 450 })}>
          <span className="text-[11px] text-[var(--github-text-secondary)] shrink-0">{t.code}</span>
          <span className="relative flex-1 min-w-0 rounded-md border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] px-2 py-1 font-mono text-xs text-blue-300 tracking-wider">
            <Typed text={DEMO_CODE} at={codeAt} />
          </span>
          <span className="relative shrink-0 grid place-items-center w-7 h-7 rounded-md border border-[var(--github-border-primary)] text-[var(--github-text-secondary)]">
            <Copy size={12} aria-hidden="true" />
            <span className="sr-toast absolute right-full mr-1.5 top-1 rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--github-bg)]" style={v({ d: copiedAt })}>{t.copied}</span>
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex -space-x-2">
            {STUDENTS.map((s, i) => (
              <span key={s} className={`sr-pop grid place-items-center w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-[var(--github-bg)] text-[10px] font-semibold ${STUDENT_COLORS[i]}`} style={v({ d: joinAt + i * 170 })}>
                {s}
              </span>
            ))}
            <span className="sr-pop grid place-items-center w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-[var(--github-bg)] bg-[var(--github-border-secondary)] text-[10px] font-semibold text-[var(--github-text-secondary)]" style={v({ d: joinAt + STUDENTS.length * 170 + 100 })}>
              +{CLASS_SIZE - STUDENTS.length}
            </span>
          </div>
          <div className="text-right">
            <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--github-text-primary)]">
              <span className="sr-counter" style={v({ to: CLASS_SIZE, d: joinAt })} />
            </div>
            <div className="text-[10px] text-[var(--github-text-secondary)]">{t.enrolled}</div>
          </div>
        </div>

        <div className="sr-in mt-4 flex items-center gap-2 text-[10px] sm:text-[11px] text-[var(--github-text-secondary)]" style={v({ d: joinAt + 1900 })}>
          <ShieldCheck size={13} className="text-emerald-400 shrink-0" aria-hidden="true" />
          {t.isolation}
        </div>
      </div>
    </div>
  );
}

// ── Scenes ──────────────────────────────────────────────────────────────────

type SceneId = keyof typeof LANDING_COPY.fr.reel.scenes;

/** A scene's tab label, title and caption in the given language. */
function sceneText(locale: Locale, id: SceneId): { short: string; title: string; caption: string } {
  const { short, title, caption } = LANDING_COPY[locale].reel.scenes[id];
  const { MODULE_PREVIEWS } = getLandingContent(locale);
  return {
    short,
    title: typeof title === 'function' ? title(MODULE_PREVIEWS.length) : title,
    caption: typeof caption === 'function' ? caption(getCareerPaths(locale).length) : caption,
  };
}

const SCENE_LIST = [
  { id: 'systemes', icon: Monitor, Scene: SystemsScene, ms: 3 * SLOT_MS + 1800 },
  { id: 'exercices', ms: SCENE_MS, icon: ListChecks, Scene: ExerciseScene },
  { id: 'progression', ms: SCENE_MS, icon: Route, Scene: PathScene },
  { id: 'parcours', ms: SCENE_MS, icon: Briefcase, Scene: CareerScene },
  { id: 'tuteur', ms: SCENE_MS, icon: Bot, Scene: TutorScene },
  { id: 'classe', ms: SCENE_MS, icon: Users, Scene: ClassScene },
] as const satisfies readonly { id: SceneId; ms: number; icon: unknown; Scene: unknown }[];

/** The scenes, with their French text (the component reads the text of the page's language). */
export const SCENES = SCENE_LIST.map((scene) => ({ ...scene, ...sceneText('fr', scene.id) }));

// ── Component ───────────────────────────────────────────────────────────────

/** :focus-visible throws on browsers that predate it (Safari < 15.4): treat those as a mouse. */
function isKeyboardFocus(el: Element): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return false;
  }
}

export function Showreel() {
  const locale = useLocale();
  const t = LANDING_COPY[locale].reel;
  const reduced = useReducedMotion();
  const [stageRef, inView] = useInView<HTMLDivElement>({ once: false, threshold: 0.35 });
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tabFocused, setTabFocused] = useState(false);
  // Scenes start only once the stage has been seen, so scene 1 is not over before the visitor arrives.
  const [seen, setSeen] = useState(false);
  if (inView && !seen) setSeen(true);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // The scene's own choreography stops only for the pause button or off screen;
  // hovering the stage or moving through the tabs with the keyboard just holds the tour on this scene.
  const frozen = !reduced && (userPaused || !inView);
  const playing = !frozen && !reduced && !hovered && !tabFocused;

  const select = useCallback((i: number, focus = false) => {
    const next = (i + SCENES.length) % SCENES.length;
    setIndex(next);
    if (focus) tabRefs.current[next]?.focus();
  }, []);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1,
      Home: 0, End: SCENES.length - 1,
    };
    if (e.key in keys) {
      e.preventDefault();
      select(keys[e.key], true);
    }
  };

  const active = { ...SCENES[index], ...sceneText(locale, SCENES[index].id) };
  const ActiveScene = active.Scene;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[16rem_1fr] gap-4 lg:gap-6 items-stretch">
      {/* ── Tabs ─────────────────────────────────────────────────────── */}
      <div
        role="tablist"
        aria-label={t.tabsAria}
        className="order-2 lg:order-1 grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-1 gap-1.5 lg:gap-2 lg:content-center"
        // Keyboard focus only (a mouse click also focuses the tab, and must not stop the tour).
        onFocus={(e) => { if (isKeyboardFocus(e.target)) setTabFocused(true); }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setTabFocused(false); }}
      >
        {SCENES.map((s, i) => {
          const Icon = s.icon;
          const selected = i === index;
          const text = sceneText(locale, s.id);
          return (
            <button
              key={s.id}
              ref={(el) => { tabRefs.current[i] = el; }}
              type="button"
              role="tab"
              id={`showreel-tab-${s.id}`}
              aria-selected={selected}
              aria-controls="showreel-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={onTabKey}
              className={`group relative overflow-hidden rounded-xl border text-left transition-colors duration-200 min-h-11 px-1.5 py-2 lg:px-4 lg:py-3 flex flex-col lg:flex-row items-center lg:items-start gap-1 lg:gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                selected
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] hover:border-emerald-500/25'
              }`}
            >
              <Icon size={16} className={`shrink-0 lg:mt-0.5 ${selected ? 'text-emerald-400' : 'text-[var(--github-text-secondary)] group-hover:text-[var(--github-text-primary)]'}`} aria-hidden="true" />
              <span className="min-w-0">
                <span className={`block text-[11px] lg:hidden text-center leading-tight ${selected ? 'text-emerald-300' : 'text-[var(--github-text-secondary)]'}`}>{text.short}</span>
                <span className={`hidden lg:block text-sm font-medium ${selected ? 'text-[var(--github-text-primary)]' : 'text-[var(--github-text-secondary)]'}`}>{text.title}</span>
                {selected && <span className="hidden lg:block mt-1 text-xs leading-relaxed text-[var(--github-text-secondary)]">{text.caption}</span>}
              </span>
              {selected && !reduced && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-500/15" aria-hidden="true">
                  <span
                    key={`${index}-${seen}`}
                    data-testid="showreel-timeline"
                    className="sr-timeline block h-full bg-emerald-400"
                    style={{ '--scene-ms': `${s.ms}ms`, animationPlayState: playing ? 'running' : 'paused' } as CSSProperties}
                    onAnimationEnd={() => select(index + 1)}
                  />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Stage ────────────────────────────────────────────────────── */}
      <div className="order-1 lg:order-2 min-w-0">
        <div
          id="showreel-panel"
          role="tabpanel"
          aria-labelledby={`showreel-tab-${active.id}`}
          ref={stageRef}
          data-paused={frozen ? 'true' : 'false'}
          // A real mouse only: on a touch screen a tap would "enter" and never leave.
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovered(true); }}
          onPointerLeave={() => setHovered(false)}
          className="sr-stage relative h-[26rem] sm:h-[24rem] lg:h-[26rem] rounded-2xl border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]/60 overflow-hidden"
        >
          {/* Ambient light behind the scenes. */}
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="sr-aurora absolute -top-1/3 -left-1/4 w-3/4 h-3/4 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="sr-aurora absolute -bottom-1/3 -right-1/4 w-3/4 h-3/4 rounded-full bg-violet-500/10 blur-3xl [animation-delay:-7s]" />
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
          </div>

          <p className="sr-only">{active.title}. {active.caption}</p>

          {/* The visuals are an illustration of the caption above: hidden from screen readers. */}
          <div key={`${active.id}-${seen}`} className="sr-scene relative h-full pt-12 pb-3 sm:pt-0 sm:pb-0" aria-hidden="true">
            <ActiveScene />
          </div>

          {!reduced && (
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? t.play : t.pause}
              className="absolute top-2 right-2 z-10 grid place-items-center w-11 h-11 rounded-full border border-[var(--github-border-primary)] bg-[var(--github-bg)]/80 text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] backdrop-blur focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            >
              {userPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            </button>
          )}

          <span className="absolute bottom-3 left-4 hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono text-[var(--github-text-secondary)] pointer-events-none" aria-hidden="true">
            {index + 1} / {SCENES.length}
          </span>
        </div>

        {/* Caption under the stage on small screens (the tabs carry it on large ones). */}
        <div className="lg:hidden mt-3 min-h-[5.5rem] sm:min-h-[4rem] text-center" aria-hidden="true">
          <p className="text-sm font-semibold text-[var(--github-text-primary)]">{active.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--github-text-secondary)]">{active.caption}</p>
        </div>
      </div>
    </div>
  );
}
