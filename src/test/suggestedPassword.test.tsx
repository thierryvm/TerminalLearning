import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SuggestedPassword } from '@/app/components/auth/SuggestedPassword';
import { AUTH_COPY } from '@/app/i18n/auth';

const T = AUTH_COPY.fr.suggest;

function Field() {
  const [value, setValue] = useState('');
  return (
    <>
      <input aria-label="field" value={value} onChange={(e) => setValue(e.target.value)} />
      <SuggestedPassword value={value} onSuggest={setValue} />
    </>
  );
}

const field = () => screen.getByLabelText<HTMLInputElement>('field');
const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.click(button(name));
const status = () => screen.getByRole('status');

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the suggested password', () => {
  it('fills the field and shows the same words, which a translator leaves alone', () => {
    render(<Field />);
    press(T.ask);
    expect(field().value.split('-')).toHaveLength(5);
    expect(screen.getByText(field().value)).toHaveAttribute('translate', 'no');
  });

  it('gives another one', () => {
    render(<Field />);
    press(T.ask);
    const first = field().value;
    press(T.anotherLabel);
    expect(field().value).not.toBe(first);
    expect(screen.queryByText(first)).not.toBeInTheDocument();
  });

  it('stops showing it once the field holds something else', () => {
    render(<Field />);
    press(T.ask);
    const first = field().value;
    fireEvent.change(field(), { target: { value: `${first}x` } });
    expect(screen.queryByText(first)).not.toBeInTheDocument();
    expect(button(T.ask)).toBeInTheDocument();
  });

  it('can be hidden from the people around, then read again', () => {
    render(<Field />);
    press(T.ask);
    const password = field().value;
    press(T.hide);
    expect(screen.queryByText(password)).not.toBeInTheDocument();
    expect(field().value).toBe(password);
    press(T.show);
    expect(screen.getByText(password)).toBeInTheDocument();
  });

  it('announces each replacement', () => {
    render(<Field />);
    press(T.ask);
    press(T.anotherLabel);
    expect(status()).toHaveTextContent(T.replaced);
    const said = status().firstChild;
    press(T.anotherLabel);
    expect(status().firstChild).not.toBe(said);
  });

  it('does not say copied when another one took its place meanwhile', async () => {
    let allow = () => {};
    const writeText = vi.fn(() => new Promise<void>((resolve) => { allow = resolve; }));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<Field />);
    press(T.ask);
    press(T.copyLabel);
    press(T.anotherLabel);
    await act(async () => allow());
    expect(status()).not.toHaveTextContent(T.copied);
    expect(button(T.copyLabel)).toBeInTheDocument();
  });

  it('copies it, without ever announcing the password itself', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<Field />);
    press(T.ask);
    expect(status()).toHaveTextContent(T.filled);
    await act(async () => press(T.copyLabel));
    expect(writeText).toHaveBeenCalledWith(field().value);
    expect(status()).toHaveTextContent(T.copied);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(status()).toHaveTextContent(/^$/);
  });

  it.each([
    ['refuses the copy', { writeText: vi.fn().mockRejectedValue(new Error('denied')) }],
    ['has no clipboard', undefined],
  ])('says when the browser %s, and leaves the time to read it', async (_, clipboard) => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', { ...navigator, clipboard });
    render(<Field />);
    press(T.ask);
    await act(async () => press(T.copyLabel));
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(status()).toHaveTextContent(T.copyRefused);
  });
});
