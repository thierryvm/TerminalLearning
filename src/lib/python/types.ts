/** What the terminal asks of Python, and what comes back. Plain data: it crosses to a worker. */
export interface PythonRequest {
  /** The program, and the name a traceback gives it: `/home/user/total.py`, `<string>`. */
  code: string;
  shown: string;
  /** `sys.argv`. */
  argv: string[];
  /** Absolute POSIX path of the current folder, and of the script's one (`''` for `-c`). */
  cwd: string;
  scriptDir: string;
  /** The home folder of the learner (POSIX), and whether they are on Windows, where `open` takes `C:\\Users\\…`. */
  home: string;
  windows?: true;
  /** The learner's files and folders, by absolute path. */
  files: Record<string, string>;
  folders: string[];
  /** What a pipe or `<` brings. Absent: a keyboard, which nobody answers here. */
  stdin?: string;
}

export interface PythonRun {
  /** What it printed, in order: 1 is the output, 2 the errors. */
  chunks: { fd: 1 | 2; text: string }[];
  status: number;
  /** Text files written or changed, folders made, and what is gone. */
  written: Record<string, string>;
  made: string[];
  removed: string[];
  /** Files that are not text: the terminal does not keep them. */
  binary: string[];
  /** It printed more than MAX_OUTPUT characters: the rest is lost. */
  cut?: boolean;
}

/** Why there is no result: Python did not load, ran for too long, or was stopped with Ctrl+C. */
export interface PythonFailure { failed: 'load' | 'slow' | 'stopped' }

export type PythonResult = PythonRun | PythonFailure;

/** The version `python3 --version` prints. python.test.ts compares it with the real one. */
export const PYTHON_VERSION = '3.14.2';
export const PYTHON_LIMITS = {
  /** A program that is still running after this many milliseconds is stopped. */
  runMs: 10_000,
  loadMs: 90_000,
  /** Characters of files handed to Python, and characters it can print or write. */
  files: 1_000_000,
  output: 100_000,
} as const;
