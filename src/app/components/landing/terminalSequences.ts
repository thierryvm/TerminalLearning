import type { SelectedEnvironment } from '../../context/EnvironmentContext';
import type { OutputPart } from '../../data/commands/types';

export interface StepOutput {
  text: string;
  /** Coloured names, exactly as the practice terminal's engine returns them. */
  parts?: OutputPart[];
}

/** A step of the demo; `into` is the folder a `cd` step enters, so the next prompts show it. */
export interface Step {
  command: string;
  output: StepOutput[];
  into?: string;
}

/** Machine name of the practice terminal (`createInitialState().hostname`), shown in the bash prompt. */
export const DEMO_HOST = 'terminal-lab';

/** One line of `ls`: folders and executables in colour, two spaces between names. */
function names(...entries: OutputPart[]): StepOutput {
  const parts = entries.flatMap((entry, i) => (i === 0 ? [entry] : [{ text: '  ' }, entry]));
  return { text: parts.map((p) => p.text).join(''), parts };
}
const dir = (text: string): OutputPart => ({ text, style: 'directory' });
const program = (text: string): OutputPart => ({ text, style: 'executable' });

const LS_HOME = names(dir('Documents'), dir('Downloads'), dir('projets'));
/** A Mac's home folder holds more folders, and `ls` puts capitals first. */
const LS_HOME_MAC = names(
  ...['Desktop', 'Documents', 'Downloads', 'Library', 'Movies', 'Music', 'Pictures', 'Public', 'projets'].map(dir),
);
const LS_PROJECT = names({ text: 'README.md' }, program('script.sh'), dir('site'));

/**
 * What the home page demo types. Every line is what the practice terminal answers on a
 * fresh start: `src/test/terminalSequences.test.ts` replays each session in the engine and
 * fails on any difference. The commands were also run in GNU bash and PowerShell 7.4.
 * Only commands where the engine and the real shell agree belong here: on Windows the
 * folder is read in the prompt, because the engine prints Get-Location without its table.
 */
export const SEQUENCES: Record<SelectedEnvironment, Step[]> = {
  linux: [
    { command: 'pwd', output: [{ text: '/home/user' }] },
    { command: 'ls', output: [LS_HOME] },
    { command: 'cd projets', output: [], into: 'projets' },
    { command: 'mkdir site', output: [] },
    { command: 'ls', output: [LS_PROJECT] },
  ],
  macos: [
    { command: 'pwd', output: [{ text: '/Users/user' }] },
    { command: 'ls', output: [LS_HOME_MAC] },
    { command: 'cd projets', output: [], into: 'projets' },
    { command: 'mkdir site', output: [] },
    { command: 'ls', output: [LS_PROJECT] },
  ],
  windows: [
    {
      // The whole list (12 lines) is taller than the demo window.
      command: 'Get-ChildItem -Name D*',
      output: ['Desktop', 'Documents', 'Downloads'].map((text) => ({ text })),
    },
    { command: 'Set-Location projets', output: [], into: 'projets' },
    { command: 'New-Item -ItemType Directory site | Out-Null', output: [] },
    { command: 'Get-ChildItem -Name', output: ['site', '.env', 'README.md', 'script.sh'].map((text) => ({ text })) },
  ],
};

/** Scene 1 of the showreel: the same question asked to each system. */
export const SYSTEM_DEMOS: Record<SelectedEnvironment, Step> = {
  linux: SEQUENCES.linux[1],
  macos: SEQUENCES.macos[1],
  windows: SEQUENCES.windows[0],
};

/** Scene 2: the real exercise of `git/git-init`, typed on Linux. `dir` is where each command is typed. */
export const EXERCISE_LESSON = { moduleId: 'git', lessonId: 'git-init' } as const;
export const EXERCISE_DEMO: (Step & { dir: string })[] = [
  { command: 'mkdir mon-projet', dir: '~', output: [] },
  { command: 'cd mon-projet', dir: '~', output: [], into: 'mon-projet' },
  {
    command: 'git init',
    dir: '~/mon-projet',
    output: [{ text: 'Initialized empty Git repository in /home/user/mon-projet/.git/' }],
  },
];

/** Scene 5: the script of the `permissions/chmod` lesson, before the learner makes it executable. */
export const TUTOR_DEMO = {
  command: './projets/script.sh',
  output: [{ text: 'bash: ./projets/script.sh: Permission denied' }],
  /** What the tutor tells the learner to look at. */
  check: 'ls -l projets/script.sh',
} as const;
