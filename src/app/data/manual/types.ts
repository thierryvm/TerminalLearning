/**
 * The manuals of the terminal: `man ls`, `ls --help`, `Get-Help Get-ChildItem`,
 * Ctrl+G in nano, `:help` in vim. The texts are ours, in both languages: the
 * official ones are under the GPL, the GFDL or another licence than this
 * repository's. What they cover is not ours to choose: manualOptions.test.ts
 * compares every page with the options of the real programs.
 */

import type { TerminalEnv } from '../commands/types';

/** The same words in French and in English. */
export type Said = readonly [fr: string, en: string];

export type ManualLanguage = 'fr' | 'en';
export type UnixSystem = 'linux' | 'macos';

/** Windows ships some of these programs: its pages are those of macOS, except where they differ. */
export type PerSystem<T> = Record<UnixSystem, T> & { readonly windows?: T };

/** An option, as each system writes it: '' where it does not exist. `windows`: only where it is not as on macOS. */
export type OptionRow = readonly [linux: string, macos: string, fr: string, en: string, windows?: string];
/** A command to try and what it does. */
export type ExampleRow = readonly [command: string, fr: string, en: string];

export interface UnixManual {
  kind: 'unix';
  name: string;
  title: Said;
  /** What a beginner needs, before the full list. */
  brief: Said;
  /** `macos` only where the commands differ. */
  examples: readonly ExampleRow[];
  usage: PerSystem<readonly string[]>;
  options: readonly OptionRow[];
  /** What the options alone do not say. `on`: this system only. */
  notes?: ReadonlyArray<{ on?: TerminalEnv; title: Said; text: readonly Said[] }>;
  status: readonly ExampleRow[];
  see: readonly string[];
  /** The version whose options are listed, and the official text. */
  source: PerSystem<{ version: string; url: string }>;
  /** Options that this training terminal plays, separated by spaces. Checked by running them. */
  plays: PerSystem<string>;
}

/** What PowerShell itself says of a parameter (Get-Command, PowerShell 7.7). */
export interface ParameterFacts {
  name: string;
  type: string;
  required?: true;
  position?: number;
  /** The value, or an object with a property of that name, can come from the pipe. */
  pipeline?: 'value' | 'name' | 'both';
  aliases?: readonly string[];
}

export interface CmdletManual {
  kind: 'cmdlet';
  name: string;
  title: Said;
  brief: Said;
  examples: readonly ExampleRow[];
  facts: { syntax: readonly string[]; aliases: readonly string[]; parameters: readonly ParameterFacts[] };
  parameters: Readonly<Record<string, Said>>;
  see: readonly string[];
  url: string;
  /** Parameters that this training terminal plays. */
  plays: string;
}

/** The keys of an editor, by theme. The third text of a row: `true` where the key works here. */
export interface KeysManual {
  kind: 'keys';
  name: string;
  title: Said;
  brief: readonly Said[];
  sections: ReadonlyArray<{ title: Said; rows: ReadonlyArray<readonly [keys: string, fr: string, en: string, here?: true]> }>;
  source: { version: string; url: string };
}

/** The language of a shell, by theme: pipes, redirections, operators. `true`: the line works here. */
export interface TopicManual {
  kind: 'topic';
  name: string;
  title: Said;
  brief: Said;
  examples: readonly ExampleRow[];
  sections: ReadonlyArray<{ title: Said; text?: readonly Said[]; rows: ReadonlyArray<readonly [term: string, fr: string, en: string, here?: true]> }>;
  see: readonly string[];
  source: { version: string; url: string };
}

export type Manual = UnixManual | CmdletManual | KeysManual | TopicManual;

/** A page ready to show: the reader draws it, a pipe gets it as text. Backquotes surround what is typed. */
export type Block =
  | { kind: 'head'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  /** A line of a file, exactly as it is (`less notes.txt`). */
  | { kind: 'line'; text: string }
  | { kind: 'row'; term: string; text: string; here?: boolean; detail?: string };

/** What the reader opens: `ls(1)` and its text. */
export interface ManualPage {
  title: string;
  blocks: Block[];
  /** A file opened by `less` or `more`, not a manual (commands/pager.ts). */
  file?: PagedFile;
}

export interface PagedFile {
  /** `more` of Windows: down only, no search. */
  reader: 'less' | 'more';
  /** Asking for more at the end closes it, as `more` does. */
  leavesAtEnd: boolean;
  /** `-i`: small and capital letters are the same. Without it, less tells them apart. */
  anyCase: boolean;
  /** `less +/word` opens on that word, `less +G` at the end. */
  word?: string;
  bottom?: boolean;
}
