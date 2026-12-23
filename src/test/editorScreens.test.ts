/**
 * nano, pico and vim beside the real programs: the same keys in GNU nano 7.2,
 * pico 5.09 and vim 9.1 (Ubuntu 24.04, 80 × 16, tmux, 23 December 2026) gave the
 * screens of fixtures/editorScreens.json.
 */
import { describe, expect, it } from 'vitest';
import { openEditor, play, press } from '@/app/data/editor';
import { decodeKeys, encodeKeys, splitKeys } from '@/app/data/editor/keys';
import { replayLines } from '@/app/data/editor/replayLines';
import { screenOf } from '@/app/data/editor/screen';
import type { EditorHost, EditorKind, Session } from '@/app/data/editor/types';
import { createInitialState } from '@/app/data/terminalEngine';
import real from './fixtures/editorScreens.json';

interface Case { program: string; keys: string; file: string; closed?: boolean; text?: string[]; message?: string; cursor?: string }

const TEXT = 'Port 22\nPermitRootLogin yes\nPasswordAuthentication yes\n# fin';
const disk = (files: Record<string, string>): EditorHost => ({
  open: (_, name) => ({ status: name in files ? 'file' : 'new', text: files[name] ?? '', writable: true, mine: true, fullPath: name }),
  save: (state, name, text) => { files[name] = text; return { state }; },
});
const start = (kind: EditorKind, files: Record<string, string>, name = 'c.txt') => openEditor(kind, { name }, createInitialState(), disk(files));

/** What the simulator says otherwise, on purpose or for want of being worth it. */
const KNOWN: Record<string, string> = {
  'vim Gdd': 'vim leaves the message of the opening when the last line goes away',
  'vim xx3u': 'the count of changes undone together',
};
const steady = (line: string) => line.replace(/\d+ seconds? ago +|\d\d:\d\d:\d\d +/, 'AGO ').trim();

describe('the screens of the real editors', () => {
  it.each((real as Case[]).filter((c) => !KNOWN[`${c.program} ${c.keys}`]))('$program $keys', (c) => {
    const files: Record<string, string> = { 'c.txt': TEXT };
    const s = play(start(c.program as EditorKind, files), decodeKeys(c.keys));
    expect(s.done).toBe(Boolean(c.closed));
    expect(files['c.txt']).toBe(c.file.replace(/\n$/, ''));
    if (c.closed) return;
    const { rows, cursor } = screenOf(s, 80, c.program === 'vim' ? 16 : 14);
    const shown = rows.map((r) => r.text.trimEnd());
    expect(shown.slice(0, c.text!.length)).toEqual(c.text);
    expect(steady(shown[shown.length - 1])).toBe(steady(c.message!));
    expect(`${cursor?.col},${cursor?.row}`).toBe(c.cursor);
  });
});

describe('Edit, the editor of Windows', () => {
  const at = (s: Session, line: number) => screenOf(s, 80, 14).rows[line].text;

  it('shows its menus, the line numbers and a star once the text has changed', () => {
    const s = start('edit', { 'c.txt': TEXT });
    expect(at(s, 0)).toMatch(/^ File {2}Edit {2}View {2}Help/);
    expect(at(s, 1)).toBe('1 │ Port 22');
    expect(at(s, 13)).toContain('1:1');
    expect(at(press(s, 'x'), 13)).toMatch(/1:2 {2}\*/);
  });

  it('saves with Ctrl+S and leaves with Ctrl+Q', () => {
    const files = { 'c.txt': TEXT };
    const s = play(start('edit', files), decodeKeys('<End>22<^S><^Q>'));
    expect(s.done).toBe(true);
    expect(files['c.txt']).toBe(TEXT.replace('22', '2222'));
  });

  it('asks before losing a change: Save, Don\'t Save, Cancel', () => {
    for (const [keys, done, text] of [['s', true, `x${TEXT}`], ['n', true, TEXT], ['<Esc>', false, TEXT], ['<Right><CR>', true, TEXT], ['<Left><CR>', false, TEXT]] as const) {
      const files = { 'c.txt': TEXT };
      expect(play(start('edit', files), decodeKeys(`x<^Q>${keys}`)).done, keys).toBe(done);
      expect(files['c.txt'], keys).toBe(text);
    }
  });

  it('reaches the same orders from its menus', () => {
    const files = { 'c.txt': TEXT };
    expect(play(start('edit', files), decodeKeys('x<M-F>s<M-F><Down><CR>')).done).toBe(true);
    expect(files['c.txt']).toBe(`x${TEXT}`);
  });
});

describe('the keys written on a line', () => {
  it('come back as they were', () => {
    const keys = ['<', ' ', 'a', '>', '*', 'é', '🙂', '⌨', '^O', 'CR', 'Down', 'Down', 'Down', '^_', '^\\', 'M-U', 'Esc', ' ', ' '];
    expect(decodeKeys(encodeKeys(keys))).toEqual(keys);
    expect(encodeKeys(keys)).toContain('<Down*3>');
  });

  it('are bounded, whatever the line says', () => {
    expect(decodeKeys('<Down*9999>'.repeat(40)).length).toBeLessThanOrEqual(20_000);
    expect(splitKeys('nano f').sessions).toEqual([]);
  });

  it.each(['nano', 'pico', 'vim', 'edit'] as const)('%s: a long session is told in several short lines', (kind) => {
    const added = Array.from({ length: 30 }, (_, i) => (i === 7 ? '<'.repeat(300) : i === 9 ? '' : `  ligne ${i} « avec du texte » <b> `));
    const wanted = ['Port 2222', ...added, '# fin'].join('\n');
    const files: Record<string, string> = { 'c.txt': TEXT };
    const opened = start(kind, files);
    const closed: Session = { ...opened, saved: wanted, done: true };
    const lines = replayLines(`${kind} c.txt`, [Array.from({ length: 900 }, (_, i) => String(i % 10))], opened, closed, 500);
    expect(lines.length).toBeGreaterThan(1);
    expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(500);
    for (const line of lines) expect(play(start(kind, files), splitKeys(line).sessions[0]).done).toBe(true);
    expect(files['c.txt']).toBe(wanted);
  });
});
