import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { TerminalEmulator } from '@/app/components/TerminalEmulator';

const input = () => document.querySelector('input') as HTMLInputElement;

describe('Ctrl+A and Ctrl+E on the command line', () => {
  it.each(['linux', 'macos'] as const)('go to the start and the end of the line, as in bash and zsh (%s)', (environment) => {
    render(<TerminalEmulator environment={environment} />);
    fireEvent.change(input(), { target: { value: 'apt update' } });
    expect(fireEvent.keyDown(input(), { key: 'a', ctrlKey: true })).toBe(false);
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, 0]);
    fireEvent.keyDown(input(), { key: 'e', ctrlKey: true });
    expect([input().selectionStart, input().selectionEnd]).toEqual([10, 10]);
  });

  it('leaves Ctrl+A to the browser in PowerShell, where it selects the line', () => {
    render(<TerminalEmulator environment="windows" />);
    expect(fireEvent.keyDown(input(), { key: 'a', ctrlKey: true })).toBe(true);
  });
});
