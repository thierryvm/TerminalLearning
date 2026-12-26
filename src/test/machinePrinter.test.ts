import { describe, expect, it, vi } from 'vitest';
import { createPrinter } from '@/lib/machine/player/printer';

const KB = 1024;

describe('the printer of the virtual machine', () => {
  it('gives small pieces, in order and complete', () => {
    const seen: number[] = [];
    const print = createPrinter((bytes, drawn) => { expect(bytes.length).toBeLessThanOrEqual(KB); seen.push(...bytes); drawn(); }, vi.fn());
    const text = Uint8Array.from({ length: 10_000 }, (_, i) => i % 251);
    print(text);
    expect(seen).toEqual([...text]);
  });

  it('makes the machine wait when the screen is late, once, then wakes it up', () => {
    const late: (() => void)[] = [];
    const hold = vi.fn();
    const print = createPrinter((_, drawn) => late.push(drawn), hold);
    print(new Uint8Array(32 * KB));
    expect(hold).not.toHaveBeenCalled();
    print(new Uint8Array(4 * KB));
    print(new Uint8Array(4 * KB));
    expect(hold.mock.calls).toEqual([[true]]);
    late.splice(0, 30).forEach((drawn) => drawn());
    expect(hold).toHaveBeenCalledOnce();
    late.splice(0).forEach((drawn) => drawn());
    expect(hold.mock.calls).toEqual([[true], [false]]);
  });
});
