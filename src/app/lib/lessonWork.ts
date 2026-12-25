/**
 * What the learner does in the terminal of a lesson survives a visit to another
 * page (request @thierry, 25/12/2026: opening « Options et exemples » lost the
 * screen, the history and the steps already done).
 *
 * Kept in sessionStorage, per lesson and system: it lives as long as the tab,
 * and never leaves the browser. Listed in /privacy §5. Nothing here can make a
 * pass easier: the server replays the commands typed (ADR-010).
 */
import type { EnvId } from '@/app/data/curriculum';
import type { Recovery } from '@/app/data/exerciseRecovery';
import type { TerminalState } from '@/app/data/terminalEngine';
import type { TerminalLine } from '@/app/components/TerminalEmulator';

/** What the terminal shows and holds. `draft`: the line being typed. */
export interface TerminalScreen {
  state: TerminalState;
  lines: TerminalLine[];
  draft: string;
}

/** The help reached at the current step. */
export interface StepHelp {
  tries: number;
  looks: number;
  /** What to do before the answer can work, as of the last command. */
  recovery: Recovery;
}

export interface LessonWork extends TerminalScreen {
  /** The signed-in user it belongs to; null for a guest. */
  owner: string | null;
  step: number;
  help: StepHelp;
  startedOver: boolean;
  commands: string[];
}

const VERSION = 1;
const PREFIX = 'tl-lesson-work:';
/** Where the storage is refused (private browsing): the work lasts as long as the page. */
const memory = new Map<string, string>();

const storageKey = (lesson: string, env: EnvId): string => `${PREFIX}${lesson}:${env}`;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const areStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string');

const isState = (v: unknown): v is TerminalState =>
  isRecord(v) && isRecord(v.root) && isRecord(v.root.children) && areStrings(v.cwd) && areStrings(v.commandHistory) && isRecord(v.envVars) && typeof v.user === 'string';

const isLine = (v: unknown): v is TerminalLine => isRecord(v) && typeof v.type === 'string' && typeof v.text === 'string';

const isRecovery = (v: unknown): v is Recovery => v === null || v === 'reset' || (isRecord(v) && typeof v.cd === 'string');

/** Folders are read back without a prototype, as the engine makes them: `cat constructor` finds no such file. */
const reviveFolder = (key: string, value: unknown): unknown =>
  key === 'children' && isRecord(value) ? Object.assign(Object.create(null) as object, value) : value;

function parse(raw: string): LessonWork | null {
  try {
    const v: unknown = JSON.parse(raw, reviveFolder);
    if (!isRecord(v) || v.v !== VERSION || !isState(v.state) || !Array.isArray(v.lines) || !v.lines.every(isLine)) return null;
    if (!isCount(v.step) || !areStrings(v.commands) || !isRecord(v.help) || !isCount(v.help.tries) || !isCount(v.help.looks) || !isRecovery(v.help.recovery)) return null;
    return {
      owner: typeof v.owner === 'string' ? v.owner : null,
      step: v.step,
      help: { tries: v.help.tries, looks: v.help.looks, recovery: v.help.recovery },
      startedOver: v.startedOver === true,
      commands: v.commands,
      state: v.state,
      lines: v.lines,
      draft: typeof v.draft === 'string' ? v.draft : '',
    };
  } catch {
    return null;
  }
}

function stored(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

/** The work of a guest follows them when they sign in; the one of another account is never shown. */
export function readLessonWork(lesson: string, env: EnvId, owner: string | null): LessonWork | null {
  const raw = stored(storageKey(lesson, env));
  const work = raw === null ? null : parse(raw);
  return work && (work.owner === null || work.owner === owner) ? work : null;
}

export function writeLessonWork(lesson: string, env: EnvId, work: LessonWork): void {
  const key = storageKey(lesson, env);
  const raw = JSON.stringify({ v: VERSION, ...work });
  try {
    window.sessionStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    // No storage, or no room left: kept by the page instead, until it is reloaded.
    memory.set(key, raw);
  }
}

export function forgetLessonWork(lesson: string, env: EnvId): void {
  const key = storageKey(lesson, env);
  memory.delete(key);
  try {
    window.sessionStorage.removeItem(key);
  } catch { /* nothing was stored */ }
}

/** « Recommencer à zéro », of one module or of all of them: their terminals start over too. */
export function forgetAllLessonWork(moduleId?: string): void {
  const start = moduleId === undefined ? PREFIX : `${PREFIX}${moduleId}/`;
  for (const key of [...memory.keys()]) if (key.startsWith(start)) memory.delete(key);
  try {
    const keys = Array.from({ length: window.sessionStorage.length }, (_, i) => window.sessionStorage.key(i));
    for (const key of keys) if (key?.startsWith(start)) window.sessionStorage.removeItem(key);
  } catch { /* nothing was stored */ }
}

/** On a shared computer, what another account left in this tab goes as soon as someone else is there. */
export function forgetOthersLessonWork(owner: string | null): void {
  const isOthers = (raw: string | null | undefined): boolean => {
    const work = raw ? parse(raw) : null;
    return work !== null && work.owner !== null && work.owner !== owner;
  };
  for (const [key, raw] of [...memory]) if (isOthers(raw)) memory.delete(key);
  try {
    const keys = Array.from({ length: window.sessionStorage.length }, (_, i) => window.sessionStorage.key(i));
    for (const key of keys) if (key?.startsWith(PREFIX) && isOthers(window.sessionStorage.getItem(key))) window.sessionStorage.removeItem(key);
  } catch { /* nothing was stored */ }
}
