import { act, fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MachinePage } from '@/app/components/machine/MachinePage';
import { MACHINE_URL } from '@/app/components/machine/useMachine';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { OUTAGES } from '@/lib/machine/outages';

const ready = vi.hoisted(() => ({ MACHINE_READY: true }));
vi.mock('@/lib/machine/ready', () => ready);

const open = (locale: Locale = 'fr') =>
  render(
    <HelmetProvider>
      <MemoryRouter><LocaleProvider locale={locale}><MachinePage /></LocaleProvider></MemoryRouter>
    </HelmetProvider>,
  );

/** Starts the first outage; the frame is played by the test. */
function start() {
  open();
  fireEvent.click(screen.getByRole('button', { name: /^Démarrer la machine \(Le site ne démarre plus/ }));
  const frame = screen.getByTitle<HTMLIFrameElement>('Terminal de la machine virtuelle');
  const post = vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => undefined);
  const say = (data: unknown, source: MessageEventSource | null = frame.contentWindow) =>
    act(async () => { window.dispatchEvent(new MessageEvent('message', { data, source })); });
  return { frame, post, say };
}

describe('MachinePage', () => {
  beforeEach(() => { ready.MACHINE_READY = true; });

  it('stays closed while no image is published', () => {
    ready.MACHINE_READY = false;
    open();
    expect(screen.getByText(/pas encore ouverte/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('downloads nothing before a click, then keeps the machine without any right on the site', () => {
    open('en');
    expect(document.querySelector('iframe')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Start the machine \(Access denied/ }));
    const frame = document.querySelector('iframe')!;
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
    expect(frame.getAttribute('src')).toBe(MACHINE_URL);
  });

  it('breaks the machine, refuses a repair that is not one, then accepts it', async () => {
    const { post, say } = start();
    const button = screen.getByRole('button', { name: 'Vérifier la réparation' });
    await say({ type: 'loaded' });
    expect(post).toHaveBeenLastCalledWith({ type: 'start', script: OUTAGES.config.setup }, '*');
    await say({ type: 'progress', loaded: 1, total: 4 });
    expect(screen.getByText('Téléchargement de la machine : 25 %')).toBeTruthy();
    expect(button).toHaveProperty('disabled', true);
    await say({ type: 'ready' });

    fireEvent.click(button);
    expect(post).toHaveBeenLastCalledWith({ type: 'run', id: 1, script: OUTAGES.config.check }, '*');
    await say({ type: 'answer', id: 1, text: 'stopped' });
    expect(screen.getByText(/ne tourne toujours pas/)).toBeTruthy();
    fireEvent.click(button);
    await say({ type: 'answer', id: 1, text: 'ok' }); // an old answer
    expect(screen.queryByText('Réparé !')).toBeNull();
    await say({ type: 'answer', id: 2, text: 'ok' });
    expect(screen.getByText('Réparé !')).toBeTruthy();
  });

  it('ignores what does not come from its frame, and words it does not know', async () => {
    const { say } = start();
    await say({ type: 'ready' }, window);
    expect(screen.getByRole('button', { name: 'Vérifier la réparation' })).toHaveProperty('disabled', true);
    await say({ type: 'ready' });
    fireEvent.click(screen.getByRole('button', { name: 'Vérifier la réparation' }));
    await say({ type: 'answer', id: 1, text: '<b>constructor</b>' });
    expect(screen.getByText('Pas encore réparé.')).toBeTruthy();
  });

  it('says so when the machine cannot start, and offers to try again', async () => {
    const { say } = start();
    await say({ type: 'failed' });
    expect(document.querySelector('iframe')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(document.querySelector('iframe')).not.toBeNull();
  });

  it('gives the hints one by one, then a repair', () => {
    start();
    for (const n of [1, 2, 3]) {
      expect(screen.queryByText('sudo nginx -t')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: `Afficher l’indice ${n} sur 3` }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Voir une réparation possible' }));
    expect(screen.getByText('sudo nginx -t')).toBeTruthy();
  });

  it('asks before throwing a machine away', async () => {
    const { say } = start();
    await say({ type: 'ready' });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(screen.getByRole('button', { name: 'Choisir une autre panne' }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(document.querySelector('iframe')).not.toBeNull();
  });
});
