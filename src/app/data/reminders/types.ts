import type { EnvId } from '../curriculum';

/** One value for every system, or one per system (`unix` serves Linux and macOS). A missing system has none. */
export type PerSystem<T> = T | { unix?: T; linux?: T; macos?: T; windows?: T };

/** A notion of an earlier lesson, in two sentences, with an example that is never the answer. */
export interface ReminderNote {
  id: string;
  /** `module/lesson` that taught it: where the learner goes to read more. */
  lesson: string;
  /** Found in the answer of a step, this notion is needed. */
  uses: PerSystem<RegExp>;
  /** Look inside the quotes of the answer too: a script is written between quotes. */
  inQuotes?: boolean;
  /** Found in the commands the lesson shows, the notion is already explained there (default: `uses`). */
  shown?: PerSystem<RegExp>;
  example: PerSystem<string>;
  fr: PerSystem<string>;
  en: PerSystem<string>;
}

const isPerSystem = <T,>(value: PerSystem<T>): value is { unix?: T; linux?: T; macos?: T; windows?: T } =>
  typeof value === 'object' && value !== null && !(value instanceof RegExp);

export function on<T extends string | RegExp>(value: PerSystem<T>, env: EnvId): T | undefined {
  if (!isPerSystem(value)) return value;
  return value[env] ?? (env === 'windows' ? undefined : value.unix);
}

/** `cmd` as a word of its own: `cat` is not in `concat`, nor in `cat.txt`. */
export const word = (...cmds: string[]): RegExp => new RegExp(`(?<![\\w./\\\\$-])(?:${cmds.join('|')})(?![\\w.-])`, 'i');
