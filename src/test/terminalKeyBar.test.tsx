import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TerminalKeyBar, INSERT_KEYS } from '../app/components/TerminalKeyBar';
import { LESSON_SOLUTIONS } from '../app/data/lessonSolutions';
import { APP_COPY } from '../app/i18n/app';

const ENVS = ['linux', 'macos', 'windows'] as const;

function setup() {
  const onInsert = vi.fn();
  const onTab = vi.fn();
  const onHistoryPrev = vi.fn();
  const onHistoryNext = vi.fn();
  render(
    <TerminalKeyBar
      onInsert={onInsert}
      onTab={onTab}
      onHistoryPrev={onHistoryPrev}
      onHistoryNext={onHistoryNext}
    />,
  );
  return { onInsert, onTab, onHistoryPrev, onHistoryNext };
}

describe('TerminalKeyBar (THI-307)', () => {
  it('renders an accessible toolbar', () => {
    setup();
    const toolbar = screen.getByRole('toolbar', { name: /touches spéciales du terminal/i });
    expect(toolbar).toBeInTheDocument();
    expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it.each(ENVS)('labels every key and keeps the pipe first on %s', (env) => {
    const keys = INSERT_KEYS[env];
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      expect(APP_COPY.fr.terminal.key[key]?.trim().length, key).toBeGreaterThan(0);
      expect(APP_COPY.en.terminal.key[key]?.trim().length, key).toBeGreaterThan(0);
    }
    expect(keys[0]).toBe('|');
  });

  // What is typed in an editor follows ⌨, with its keys between angle brackets (<End>, <^X>): they have their own buttons.
  const typed = (step: string) => step.replace(/ ⌨.*$/, (keys) => keys.slice(2).replace(/<[^>]+>/g, ''));

  // Letters, digits, spaces, `.` and `,` are one tap away on every phone keyboard.
  it.each(ENVS)('has a key for every special character the %s exercises need', (env) => {
    const missing = Object.entries(LESSON_SOLUTIONS).flatMap(([lesson, solution]) =>
      [...new Set((solution[env] ?? solution.all ?? []).map(typed).join(''))]
        .filter((char) => !/[\p{L}\d .,]/u.test(char) && !INSERT_KEYS[env].includes(char))
        .map((char) => `${lesson}: ${char}`),
    );
    expect(missing).toEqual([]);
  });

  it('puts the backslash within reach on Windows', () => {
    render(<TerminalKeyBar onInsert={vi.fn()} onTab={vi.fn()} onHistoryPrev={vi.fn()} onHistoryNext={vi.fn()} environment="windows" />);
    // After ↑, ↓ and Tab: the pipe, then the backslash.
    expect(screen.getAllByRole('button')[4]).toHaveTextContent('\\');
  });

  it('inserts the pipe character on tap', () => {
    const { onInsert } = setup();
    fireEvent.click(screen.getByRole('button', { name: /insérer pipe/i }));
    expect(onInsert).toHaveBeenCalledWith('|');
  });

  it('inserts the append-redirection token', () => {
    const { onInsert } = setup();
    fireEvent.click(screen.getByRole('button', { name: /insérer redirection en ajout/i }));
    expect(onInsert).toHaveBeenCalledWith('>>');
  });

  it('wires the Tab and history controls', () => {
    const { onTab, onHistoryPrev, onHistoryNext } = setup();
    fireEvent.click(screen.getByRole('button', { name: /autocomplétion/i }));
    fireEvent.click(screen.getByRole('button', { name: /commande précédente/i }));
    fireEvent.click(screen.getByRole('button', { name: /commande suivante/i }));
    expect(onTab).toHaveBeenCalledTimes(1);
    expect(onHistoryPrev).toHaveBeenCalledTimes(1);
    expect(onHistoryNext).toHaveBeenCalledTimes(1);
  });

  it('keeps the input focused (prevents default pointerdown so the keyboard stays open)', () => {
    setup();
    const pipe = screen.getByRole('button', { name: /insérer pipe/i });
    // iOS Safari fires pointerdown (not mousedown) on buttons; preventing its
    // default is what keeps the input focused so the keyboard stays open.
    const ev = fireEvent.pointerDown(pipe);
    // fireEvent returns false when a handler called preventDefault().
    expect(ev).toBe(false);
  });

  it('uses type="button" so taps never submit the surrounding form', () => {
    setup();
    for (const btn of screen.getAllByRole('button')) {
      expect(btn).toHaveAttribute('type', 'button');
    }
  });

  it('keeps touch keys out of the physical-keyboard Tab order (tabIndex=-1)', () => {
    setup();
    for (const btn of screen.getAllByRole('button')) {
      expect(btn).toHaveAttribute('tabindex', '-1');
    }
  });

  it('gives every key a ≥44px tap target (h-11)', () => {
    setup();
    for (const btn of screen.getAllByRole('button')) {
      expect(btn.className).toMatch(/\bh-11\b/);
      expect(btn.className).toMatch(/min-w-\[2\.75rem\]/);
    }
  });
});
