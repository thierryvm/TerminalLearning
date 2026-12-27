import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PasswordField } from '@/app/components/auth/PasswordField';
import { AUTH_COPY } from '@/app/i18n/auth';

const { suggest: T, password: EYE } = AUTH_COPY.fr;

function Field({ sending }: { sending?: boolean }) {
  const [value, setValue] = useState('');
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <PasswordField id="pw" aria-label="field" autoComplete="new-password" value={value} onType={setValue} onSuggest={setValue} disabled={sending} />
      <button type="submit">send</button>
    </form>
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

describe('the eye of a password field', () => {
  it('starts closed, opens and closes', () => {
    render(<Field />);
    fireEvent.change(field(), { target: { value: 'my own words' } });
    expect(field()).toHaveAttribute('type', 'password');
    press(EYE.show);
    expect(field()).toHaveAttribute('type', 'text');
    press(EYE.hide);
    expect(field()).toHaveAttribute('type', 'password');
    expect(field()).toHaveValue('my own words');
  });

  it('keeps what can be read away from the correction and spelling services', () => {
    render(<Field />);
    press(EYE.show);
    expect(field()).toHaveAttribute('spellcheck', 'false');
    expect(field()).toHaveAttribute('autocorrect', 'off');
    expect(field()).toHaveAttribute('autocapitalize', 'none');
  });

  it('is closed when the form leaves, and open again if it was refused at once', async () => {
    render(<Field />);
    press(T.ask);
    const password = field().value;
    fireEvent.click(screen.getByText('send'));
    expect(field()).toHaveAttribute('type', 'password');
    expect(await screen.findByText(password)).toBeInTheDocument();
    expect(field()).toHaveAttribute('type', 'text');
  });

  it('stays closed, and cannot be opened, while the form is being sent', () => {
    const { rerender } = render(<Field />);
    press(T.ask);
    rerender(<Field sending />);
    expect(field()).toHaveAttribute('type', 'password');
    expect(screen.queryByText(field().value)).not.toBeInTheDocument();
    expect(button(EYE.show)).toBeDisabled();
    rerender(<Field />);
    expect(screen.getByText(field().value)).toBeInTheDocument();
  });

  it('leaves nothing listening on the form it is taken out of', () => {
    const Box = ({ id }: { id: string }) => <PasswordField key={id} id={id} aria-label="field" autoComplete="new-password" value="" onType={() => {}} />;
    const { container, rerender } = render(<form><Box id="first" /></form>);
    const form = container.querySelector('form')!;
    const added = vi.spyOn(form, 'addEventListener');
    const removed = vi.spyOn(form, 'removeEventListener');
    rerender(<form><Box id="second" /></form>);
    rerender(<form />);
    const listeners = (spy: typeof added | typeof removed) => spy.mock.calls.filter(([event]) => event === 'submit');
    expect(listeners(added)).toHaveLength(1);
    // The first box and the second one.
    expect(listeners(removed)).toHaveLength(2);
    expect(listeners(removed)[1][1]).toBe(listeners(added)[0][1]);
  });

  it('closes on a password typed in place of the suggested one, unless it was opened on purpose', () => {
    render(<Field />);
    press(T.ask);
    fireEvent.change(field(), { target: { value: 'm' } });
    expect(field()).toHaveAttribute('type', 'password');
    press(EYE.show);
    press(T.ask);
    fireEvent.change(field(), { target: { value: 'my' } });
    expect(field()).toHaveAttribute('type', 'text');
  });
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
    press(EYE.hide);
    expect(screen.queryByText(password)).not.toBeInTheDocument();
    expect(field()).toHaveValue(password);
    expect(field()).toHaveAttribute('type', 'password');
    press(EYE.show);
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
