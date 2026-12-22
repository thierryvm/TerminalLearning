import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TerminalEmulator } from '@/app/components/TerminalEmulator';

const input = () => document.querySelector('input') as HTMLInputElement;
const type = (value: string) => {
  fireEvent.change(input(), { target: { value } });
  fireEvent.submit(input().closest('form') as HTMLFormElement);
};

describe('the ssh-keygen questions on screen', () => {
  it('asks one question at a time, hides the passphrase and records only the command', async () => {
    const onTyped = vi.fn();
    const onCommand = vi.fn();
    render(<TerminalEmulator onTyped={onTyped} onCommand={onCommand} />);
    type('ssh-keygen -t ed25519');
    expect(screen.getByRole('log').textContent).toContain('Enter file in which to save the key');
    expect(onCommand).not.toHaveBeenCalled();
    type('');
    expect(input().type).toBe('password');
    type('motdepasse1');
    type('motdepasse1');
    await screen.findByText(/Your identification has been saved/);
    expect(input().type).toBe('text');
    expect(screen.getByRole('log').textContent).not.toContain('motdepasse1');
    expect(onTyped.mock.calls).toEqual([['ssh-keygen -t ed25519']]);
    expect(onCommand.mock.calls[0][0]).toBe('ssh-keygen -t ed25519');
    // Nothing of the passphrase reaches what judges the exercise or replays it.
    expect(JSON.stringify(onCommand.mock.calls)).not.toContain('motdepasse1');
  });

  it('gives the command up on Ctrl+C', () => {
    const onTyped = vi.fn();
    render(<TerminalEmulator onTyped={onTyped} />);
    type('ssh-keygen');
    fireEvent.keyDown(input(), { key: 'c', ctrlKey: true });
    expect(screen.getByRole('log').textContent).toContain('^C');
    type('ls ~/.ssh');
    expect(screen.getByRole('log').textContent).toContain('No such file or directory');
    expect(onTyped.mock.calls).toEqual([['ls ~/.ssh']]);
  });
});
