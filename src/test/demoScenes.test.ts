/// <reference types="node" />
/**
 * Guard: the two GIFs of the README show what the terminal really answers.
 *
 * `scripts/generate-demo-gifs.cjs` types the commands of
 * `scripts/demo-scenes.json` in the lesson terminal of the site and films it.
 * Until 22 December 2026 the GIFs still announced 64 lessons and 27 commands,
 * and nothing noticed. This test replays the same commands in the engine.
 *
 * When it fails, the terminal has changed: update the expected output from a
 * real shell, then film again with `npm run generate-demo`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv } from '../app/data/terminalEngine';
import { curriculum } from '../app/data/curriculum';

interface Scene {
  output: string;
  page: string;
  terminals: { env: TerminalEnv; tab: string; commands: { input: string; output: string[] }[] }[];
}

const read = (relPath: string) => readFileSync(resolve(process.cwd(), relPath), 'utf-8');
const scenes = JSON.parse(read('scripts/demo-scenes.json')) as Scene[];

describe('README GIFs — what they show is what the terminal answers', () => {
  it('every GIF of the README is one that the script films, and exists', () => {
    const shown = [...read('README.md').matchAll(/\]\((public\/[^)]+\.gif)\)/g)].map((m) => m[1]);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.sort()).toEqual(scenes.map((s) => s.output).sort());
    for (const file of shown) expect(existsSync(resolve(process.cwd(), file)), file).toBe(true);
  });

  it.each(scenes)('$output is filmed on a lesson that exists', ({ page }) => {
    const [moduleId, lessonId] = page.split('/').slice(-2);
    expect(curriculum.find((m) => m.id === moduleId)?.lessons.some((l) => l.id === lessonId)).toBe(true);
  });

  it.each(scenes.flatMap((s) => s.terminals.map((t) => ({ gif: s.output, ...t }))))(
    '$gif, $env: same output as the engine',
    ({ env, commands }) => {
      let state = createInitialState();
      for (const { input, output } of commands) {
        const result = processCommand(state, input, env);
        expect(result.lines.map((l) => l.text), input).toEqual(output);
        state = result.newState;
      }
    },
  );
});
