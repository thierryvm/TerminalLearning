/** The page while a command holds the terminal: Ctrl+C, Ctrl+Z, Enter, and what the server will replay. */
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TerminalEmulator } from '../app/components/TerminalEmulator';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import type { TerminalEnv } from '../app/data/commands/types';

const input = () => screen.getByLabelText('Commande terminal');
function type(command: string) {
  fireEvent.change(input(), { target: { value: command } });
  fireEvent.submit(input().closest('form')!);
}
function open(environment: TerminalEnv = 'linux') {
  const typed: string[] = [];
  render(<TerminalEmulator environment={environment} onTyped={(c) => typed.push(c)} />);
  return typed;
}
const prompts = () => screen.queryAllByText('user@terminal-lab:~$').length;

afterEach(() => vi.unstubAllGlobals());

describe('TerminalEmulator: a command holds the terminal', () => {
  it('has no prompt until Ctrl+C, which the server gets too', () => {
    const typed = open();
    type('sleep 600');
    expect(prompts()).toBe(1); // the line typed, no new prompt
    type('ls');
    expect(screen.queryByText('Documents')).toBeNull();
    fireEvent.keyDown(input(), { key: 'c', ctrlKey: true });
    expect(prompts()).toBe(2);
    expect(typed).toEqual(['sleep 600', 'ls', '^C']);
  });

  it('suspends with Ctrl+Z, and leaves Ctrl+Z to the browser at the prompt', () => {
    const typed = open();
    expect(fireEvent.keyDown(input(), { key: 'z', ctrlKey: true })).toBe(true);
    type('sleep 600');
    expect(fireEvent.keyDown(input(), { key: 'z', ctrlKey: true })).toBe(false);
    expect(screen.getByText(/Stopped\s+sleep 600/)).toBeInTheDocument();
    expect(typed).toEqual(['sleep 600', '^Z']);
  });

  it('does not take the two characters ^C for the key, and reads it with Caps Lock', () => {
    const typed = open();
    type('sleep 600');
    type('^C');
    expect(prompts()).toBe(1);
    expect(typed).toEqual(['sleep 600', '^']);
    fireEvent.keyDown(input(), { key: 'C', ctrlKey: true });
    expect(prompts()).toBe(2);
  });

  it('frees the terminal when the pause is over', () => {
    const typed = open();
    type('sleep 24');
    for (let i = 0; i < 4; i++) type('');
    expect(prompts()).toBe(1);
    type('');
    expect(prompts()).toBe(2);
    expect(typed).toEqual(['sleep 24', '', '', '', '', '']);
  });

  it('leaves Ctrl+Z alone in PowerShell', () => {
    const typed = open('windows');
    type('Start-Sleep 600');
    fireEvent.keyDown(input(), { key: 'z', ctrlKey: true });
    expect(typed).toEqual(['Start-Sleep 600']);
  });

  it('gives Enter alone to the tasks, and to the server, only while there is one', () => {
    const typed = open();
    type('');
    type('sleep 6 &');
    type('');
    type('');
    expect(screen.getByText(/Done\s+sleep 6/)).toBeInTheDocument();
    type('');
    expect(typed).toEqual(['sleep 6 &', '', '']);
  });

  it('does not fill the transcript when Enter stays down', () => {
    const typed = open();
    type('sleep 600 &');
    for (let i = 0; i < 60; i++) type('');
    expect(typed).toHaveLength(21);
  });

  it('is still held when the learner comes back', () => {
    const left = JSON.parse(JSON.stringify(processCommand(createInitialState(), 'sleep 600', 'linux').newState));
    render(<TerminalEmulator initialState={() => left} />);
    expect(prompts()).toBe(0);
    fireEvent.keyDown(input(), { key: 'c', ctrlKey: true });
    expect(prompts()).toBe(1);
  });

  it('shows the two keys on a phone, and only then', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    const typed = open();
    expect(screen.queryByLabelText('arrêter la commande (Ctrl+C)')).toBeNull();
    type('sleep 600');
    expect(screen.getByLabelText('suspendre la commande (Ctrl+Z)')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('arrêter la commande (Ctrl+C)'));
    expect(typed).toEqual(['sleep 600', '^C']);
    expect(screen.queryByLabelText('arrêter la commande (Ctrl+C)')).toBeNull();
  });
});
