import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import type { TerminalEnv } from '@/app/data/terminalEngine';
import type { Manual, TopicManual } from '@/app/data/manual/types';
import real from './fixtures/manualTopics.json';

/**
 * The pages on the shell itself: pipes, redirections, variables, tests. Each
 * row marked ✓ is played on one line, and says what the real shell said:
 * GNU bash 5.2 and PowerShell 7.7, in a folder holding `mots.txt` (motb, mota),
 * `motz.txt` and the folder `d`.
 */
const files = import.meta.glob<Manual>('../app/data/manual/pages/*.ts', { import: 'default', eager: true });
const topics = Object.values(files).filter((p): p is TopicManual => p.kind === 'topic');
const marked = (page: TopicManual) => page.sections.flatMap((s) => s.rows).filter((row) => row[3]).map((row) => row[0]);

const PLACE: Record<TerminalEnv, string[]> = {
  linux: ["printf 'motb\\nmota\\n' > mots.txt", 'echo z > motz.txt', 'mkdir d'],
  macos: ["printf 'motb\\nmota\\n' > mots.txt", 'echo z > motz.txt', 'mkdir d'],
  windows: ["Set-Content mots.txt 'motb','mota'", 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser'],
};
const FOLDER: Record<TerminalEnv, string> = { linux: 'mkdir essai && cd essai', macos: 'mkdir essai && cd essai', windows: 'New-Item -ItemType Directory essai; Set-Location essai' };

function play(line: string, env: TerminalEnv): string[] {
  const place = [FOLDER[env], ...PLACE[env]].reduce((state, l) => processCommand(state, l, env).newState, createInitialState(env));
  return processCommand(place, line, env).lines.flatMap((l) => l.text.split('\n'));
}
/** The page, its system and the lines played for it. */
const tables: Array<[page: string, env: TerminalEnv, lines: Record<string, [line: string, said: string[]]>]> = [
  ['bash', 'linux', real.bash as never], ['zsh', 'macos', real.bash as never], ...topics.filter((p) => p.name.startsWith('about_')).map((p): [string, TerminalEnv, never] => [p.name, 'windows', real.powershell as never]),
];

/** At the keyboard, zsh takes `#` for a word: the row says so. */
const NOT_THERE: Record<string, string[]> = { zsh: ['# note'] };
/** These speak of the session itself: tried in the tests of the terminal (tasks: backgroundJobs.test.ts). */
const SESSION = ['history', 'alias, unalias', 'a &', 'jobs, fg, bg, kill, wait'];

describe.each(tables)('%s', (name, env, lines) => {
  const page = topics.find((p) => p.name === name)!;
  it.each(marked(page).filter((term) => !SESSION.includes(term) && !NOT_THERE[name]?.includes(term)))('✓ %s', (term) => {
    expect(lines[term], 'a line played on the real shell').toBeDefined();
    const [line, said] = lines[term];
    expect(play(line, env), line).toEqual(said);
  });
});
