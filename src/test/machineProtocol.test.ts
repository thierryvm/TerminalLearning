import { describe, expect, it, vi } from 'vitest';
import agent from '~/machine/image/agent.sh?raw';
import { MACHINE_COPY } from '@/app/i18n/machine';
import image from '@/lib/machine/image.json';
import { isFromMachine } from '@/lib/machine/messages';
import { drawVariant, OUTAGES, OUTAGE_IDS } from '@/lib/machine/outages';
import { createAnswerReader, encodeRequest } from '@/lib/machine/player/serial';
import { curriculum } from '@/app/data/curriculum';

const locales = ['fr', 'en'] as const;

describe('serial link with the machine', () => {
  it('sends an id, short lines and a dot, and no other line break', () => {
    const lines = new TextDecoder().decode(encodeRequest('r1', `echo a\n${'x'.repeat(2500)}`)).split('\n');
    expect(lines[0]).toBe('r1');
    expect(lines.slice(-2)).toEqual(['.', '']);
    expect(lines.every((line) => line.length <= 1000)).toBe(true);
    expect(lines.slice(1, -2).join('')).toBe(`echo a\x1f${'x'.repeat(2500)}`);
  });

  it('gives back whole answers, with line breaks and angle brackets', () => {
    const got = vi.fn();
    const read = createAnswerReader(got);
    for (const byte of new TextEncoder().encode('noise\n<r1 <h1\x1eInétranet\x1ftwo >\n<r2 ok>')) read(byte);
    expect(got.mock.calls).toEqual([['r1', '<h1>Inétranet\ntwo'], ['r2', 'ok']]);
  });

  it('throws away an answer that never ends', () => {
    const got = vi.fn();
    const read = createAnswerReader(got);
    for (let i = 0; i < 200_000; i += 1) read(0);
    for (const byte of new TextEncoder().encode('\n<r1 ok>')) read(byte);
    expect(got).toHaveBeenCalledWith('r1', 'ok');
  });

  it('uses the same two stand-in characters as the agent of the image', () => {
    expect(agent).toContain('\\x1f');
    expect(agent).toContain('\\x1e');
  });
});

describe('messages of the frame', () => {
  it('accepts the known shapes only', () => {
    for (const good of [{ type: 'ready' }, { type: 'answer', id: 1, text: 'ok' }]) {
      expect(isFromMachine(good)).toBe(true);
    }
    for (const bad of [null, 'ready', {}, { type: 'start' }, { type: 'constructor' }, { type: 'answer', id: 1, text: {} }]) {
      expect(isFromMachine(bad)).toBe(false);
    }
  });
});

describe('the image', () => {
  it('is only published with its address in this repository and its fingerprint', () => {
    if (!image.published) return;
    expect(image.url).toMatch(/^https:\/\/github\.com\/thierryvm\/TerminalLearning\/releases\/download\//);
    expect(image.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe.each(OUTAGE_IDS)('outage %s', (id) => {
  const words = [...OUTAGES[id].check.matchAll(/echo ([a-z-]+)/g)].map((m) => m[1]);

  it.each(locales)('explains every word its check can print, and no other (%s)', (locale) => {
    expect(new Set(Object.keys(MACHINE_COPY[locale].outages[id].reasons))).toEqual(new Set(words.filter((word) => word !== 'ok')));
    expect(words).toContain('ok');
  });

  it.each(locales)('has three hints that never give a full command (%s)', (locale) => {
    const { hints, solution } = MACHINE_COPY[locale].outages[id];
    expect(hints).toHaveLength(3);
    for (const { cmd } of OUTAGES[id].setups.flatMap((_, variant) => solution(variant))) for (const hint of hints) expect(hint).not.toContain(cmd);
  });

  it.each(locales)('sends to lessons that exist (%s)', (locale) => {
    for (const { to } of MACHINE_COPY[locale].outages[id].lessons) {
      const [, , , module, lesson] = to.split('/');
      expect(curriculum.find((m) => m.id === module)?.lessons.map((l) => l.id)).toContain(lesson);
    }
  });

  it('shows the same commands in both languages', () => {
    for (const variant of OUTAGES[id].setups.keys()) {
      const commands = locales.map((locale) => MACHINE_COPY[locale].outages[id].solution(variant).map((s) => s.cmd));
      expect(commands[1]).toEqual(commands[0]);
    }
  });

  it.each(locales)('has a solution of its own for each variant (%s)', (locale) => {
    const { solution } = MACHINE_COPY[locale].outages[id];
    const texts = OUTAGES[id].setups.map((_, variant) => JSON.stringify(solution(variant)));
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts.join()).not.toContain('undefined');
  });

  it('draws every variant, and never the one just seen', () => {
    const draws = (seen?: number) => new Set([0, 0.4, 0.99].map((at) => { vi.spyOn(Math, 'random').mockReturnValueOnce(at); return drawVariant(id, seen); }));
    expect(draws()).toEqual(new Set([0, 1, 2]));
    for (const seen of [0, 1, 2]) expect(draws(seen)).toEqual(new Set([0, 1, 2].filter((v) => v !== seen)));
  });
});
