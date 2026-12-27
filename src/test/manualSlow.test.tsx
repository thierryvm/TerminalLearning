/** A manual that takes its time: the line typed meanwhile must not be lost. */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { TerminalEmulator } from '@/app/components/TerminalEmulator';

const page = vi.hoisted(() => ({ arrives: () => {} }));
vi.mock('@/app/data/manual/loader', () => ({ loadManuals: () => new Promise<void>((done) => { page.arrives = done; }) }));

const field = () => screen.getByRole('textbox') as HTMLInputElement;
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const enter = () => fireEvent.submit(field().closest('form')!);

it('shows the line at once, once, and keeps what is typed while the page loads', async () => {
  render(<TerminalEmulator environment="linux" />);
  type('man ls');
  enter();
  expect(field().value).toBe('');
  expect(screen.getAllByText('man ls')).toHaveLength(1);
  type('cd documents');
  enter();
  await act(async () => { page.arrives(); });
  expect(field().value).toBe('cd documents');
  expect(screen.getAllByText('man ls')).toHaveLength(1);
});

it('Ctrl+C lets the line go', async () => {
  const onCommand = vi.fn(() => []);
  render(<TerminalEmulator environment="linux" onCommand={onCommand} />);
  type('man ls');
  enter();
  fireEvent.keyDown(field(), { key: 'c', ctrlKey: true });
  await act(async () => { page.arrives(); });
  expect(onCommand).not.toHaveBeenCalled();
});
