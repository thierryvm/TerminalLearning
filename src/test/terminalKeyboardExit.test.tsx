/**
 * Audit UX of 19 December 2026: Tab completes commands in the practice
 * terminal, and it used to swallow every Tab and Shift+Tab, so a keyboard user
 * could never reach « Suivant » (WCAG 2.1.2, no keyboard trap). An empty line,
 * Shift+Tab, or Escape first now let the browser move the focus on.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TerminalEmulator } from '../app/components/TerminalEmulator';

function setup() {
  render(<TerminalEmulator />);
  return screen.getByLabelText('Commande terminal') as HTMLInputElement;
}

// fireEvent returns false when a handler called preventDefault().
const tab = (input: HTMLElement, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(input, { key: 'Tab', ...init });

describe('practice terminal and the Tab key', () => {
  it('still completes a command that is being typed', () => {
    const input = setup();
    fireEvent.change(input, { target: { value: 'whoam' } });
    expect(tab(input)).toBe(false);
    expect(input.value.trim()).toBe('whoami');
  });

  it('lets the focus leave on an empty line', () => {
    const input = setup();
    expect(tab(input)).toBe(true);
  });

  it('lets the focus leave with Shift+Tab', () => {
    const input = setup();
    fireEvent.change(input, { target: { value: 'whoam' } });
    expect(tab(input, { shiftKey: true })).toBe(true);
  });

  it('lets the focus leave after Escape, once', () => {
    const input = setup();
    fireEvent.change(input, { target: { value: 'whoam' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(tab(input)).toBe(true);
    // The next Tab completes again.
    expect(tab(input)).toBe(false);
  });

  it('tells how to leave, tied to the input', () => {
    const input = setup();
    const hint = document.getElementById(input.getAttribute('aria-describedby')!);
    expect(hint?.textContent).toMatch(/Échap puis Tab/);
  });
});
