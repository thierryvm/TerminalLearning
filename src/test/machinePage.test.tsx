import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EnvironmentProvider, useEnvironment } from '@/app/context/EnvironmentContext';
import { STALL_MS } from '@/app/components/machine/download';
import { MachineHost } from '@/app/components/machine/MachineHost';
import { MACHINE_URL } from '@/app/components/machine/useMachine';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { MACHINE_COPY } from '@/app/i18n/machine';
import { setFreeAccess } from '@/app/lib/freeAccess';
import { OUTAGE_LESSONS, outagesOpenedBy } from '@/lib/machine/outageLessons';
import { ENGLISH_MANUALS, OUTAGE_IDS, OUTAGES, QUIET } from '@/lib/machine/outages';

const report = vi.hoisted(() => vi.fn());
vi.mock('@/lib/failures/report', () => ({ reportFailure: report }));
const ready = vi.hoisted(() => ({ MACHINE_READY: true, ON_PREVIEW: false }));
vi.mock('@/lib/machine/ready', () => ready);

// The lessons done at least once: all of them, unless a test says otherwise.
const progress = vi.hoisted(() => ({ isLessonEarned: (_module: string, _lesson: string): boolean => true }));
vi.mock('@/app/context/ProgressContext', () => ({ useProgress: () => progress }));

/** The layout's part: the machine beside the pages, seen on its own page only. */
function Shell({ locale }: { locale: Locale }) {
  return (
    <EnvironmentProvider>
      <LocaleProvider locale={locale}><MachineHost visible={useLocation().pathname === '/app/machine'} onRun={onRun} /><Env /></LocaleProvider>
    </EnvironmentProvider>
  );
}
const Env = () => <p data-testid="env">{useEnvironment().selectedEnv}</p>;
const onRun = vi.fn();
let router: ReturnType<typeof createMemoryRouter>;
const open = (locale: Locale = 'fr') => {
  router = createMemoryRouter([{ path: '*', element: <Shell locale={locale} /> }], { initialEntries: ['/app/machine'] });
  render(<RouterProvider router={router} />);
};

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
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // The first variant.
    ready.MACHINE_READY = true;
    progress.isLessonEarned = () => true;
    act(() => setFreeAccess(false));
    report.mockClear();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array(4))));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('stays closed while no image is published', () => {
    ready.MACHINE_READY = false;
    open();
    expect(screen.getByText(/pas encore ouverte/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('opens an outage once its lessons are done, and names the ones that miss', () => {
    progress.isLessonEarned = (_, lesson) => lesson === 'services' || lesson === 'editeur-nano';
    open();
    const card = (name: string) => within(screen.getByRole('heading', { name }).closest('li')!);
    expect(card('Le site ne démarre plus').getByRole('button', { name: /^Démarrer/ })).toBeTruthy();
    const disk = card('La sauvegarde a échoué');
    expect(disk.queryByRole('button')).toBeNull();
    expect(disk.getByText('Encore 2 leçons avant d’ouvrir cette panne.')).toBeTruthy();
    expect(disk.getAllByLabelText('faite')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Tout débloquer' }));
    expect(screen.getAllByRole('button', { name: /^Démarrer/ })).toHaveLength(3);
  });

  it('never closes an outage again because of a lesson written later: it only recommends it', () => {
    progress.isLessonEarned = (_, lesson) => lesson !== 'droits-dossiers';
    open();
    const rights = within(screen.getByRole('heading', { name: 'Accès refusé pour tout le monde' }).closest('li')!);
    expect(rights.getByRole('button', { name: /^Démarrer/ })).toBeTruthy();
    expect(rights.getByText('(conseillée)')).toBeTruthy();
  });

  it('advises that lesson before the outage opens too, and counts only the required ones', () => {
    progress.isLessonEarned = (_, lesson) => lesson === 'comprendre-permissions' || lesson === 'chmod';
    open();
    const rights = within(screen.getByRole('heading', { name: 'Accès refusé pour tout le monde' }).closest('li')!);
    expect(rights.queryByRole('button')).toBeNull();
    expect(rights.getByText('Encore une leçon avant d’ouvrir cette panne.')).toBeTruthy();
    expect(rights.getByText('(conseillée)')).toBeTruthy();
  });

  it('drops the advice once the lesson is done', () => {
    progress.isLessonEarned = () => true;
    open();
    expect(screen.queryByText('(conseillée)')).toBeNull();
  });

  it('only the folder lesson is advised: it neither closes an outage nor hides its link', () => {
    const later = OUTAGE_IDS.flatMap((id) => OUTAGE_LESSONS[id]).filter((l) => l.addedLater);
    expect(later.map((l) => l.lessonId)).toEqual(['droits-dossiers']);
    const before = (_: string, id: string) => id !== 'droits-dossiers';
    expect(outagesOpenedBy('permissions', 'chmod', before)).toEqual(['rights']);
    expect(outagesOpenedBy('permissions', 'chmod', (_, id) => id !== 'chmod')).toEqual([]);
  });

  it.each(['fr', 'en'] as const)('shows the very lessons that open each outage, in %s', (locale) => {
    for (const id of OUTAGE_IDS) {
      expect(MACHINE_COPY[locale].outages[id].lessons.map((l) => l.to)).toEqual(OUTAGE_LESSONS[id].map((l) => `/app/learn/${l.moduleId}/${l.lessonId}`));
    }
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
    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    const [message, , transfer] = post.mock.calls[0] as unknown as [{ state: ArrayBuffer }, string, ArrayBuffer[]];
    expect(message).toMatchObject({ type: 'start', script: QUIET + OUTAGES.config.setups[0] });
    expect(message.state.byteLength).toBe(4);
    expect(transfer).toEqual([message.state]);
    expect(button).toHaveProperty('disabled', true);
    await say({ type: 'ready' });

    fireEvent.click(button);
    expect(post).toHaveBeenLastCalledWith({ type: 'run', id: 1, script: OUTAGES.config.check }, '*', []);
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
    const { post, say } = start();
    await say({ type: 'loaded' });
    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    await say({ type: 'failed' });
    expect(screen.getByRole('alert').textContent).toMatch(/est téléchargée, mais elle n’a pas démarré/);
    expect(report.mock.calls).toEqual([['machine', 'start_failed', '']]);
    expect(document.querySelector('iframe')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(document.querySelector('iframe')).not.toBeNull();
  });

  it.each([429, 403])('tells to wait when the firewall answers %i, and reports nothing', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status })));
    const { say } = start();
    await say({ type: 'loaded' });
    expect((await screen.findByRole('alert')).textContent).toMatch(/Attends dix minutes/);
    expect(report).not.toHaveBeenCalled();
  });

  it('waits for a frame that is slow to come, and downloads the machine only then', async () => {
    vi.useFakeTimers();
    const { say } = start();
    await act(async () => { await vi.advanceTimersByTimeAsync(45_000); });
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    await say({ type: 'loaded' });
    vi.useRealTimers();
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('carries on a download that went silent, from the last byte, and says that the connection is slow', async () => {
    vi.useFakeTimers();
    const asked: (string | null)[] = [];
    const flow = (signal: AbortSignal) => new ReadableStream({
      start(control) {
        control.enqueue(new Uint8Array(3));
        signal.addEventListener('abort', () => control.error(signal.reason));
      },
    });
    vi.stubGlobal('fetch', vi.fn(async (_: string, { headers, signal }: { headers: HeadersInit; signal: AbortSignal }) => {
      asked.push(new Headers(headers).get('Range'));
      return asked.length === 1 ? new Response(flow(signal)) : new Response(new Uint8Array(2), { status: 206 });
    }));
    const { post, say } = start();
    await say({ type: 'loaded' });
    await act(async () => { await vi.advanceTimersByTimeAsync(STALL_MS); });
    expect(screen.getByText(/Ta connexion est lente/)).toBeTruthy();
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
    vi.useRealTimers();
    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    expect(asked).toEqual([null, 'bytes=3-']);
    expect((post.mock.calls[0][0] as { state: ArrayBuffer }).state.byteLength).toBe(5);
    expect(report).not.toHaveBeenCalled();
  });

  it('stops a download left between two tries, and gives the bytes to the next machine', async () => {
    vi.useFakeTimers();
    const asked: (string | null)[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_: string, { headers }: { headers: HeadersInit }) => {
      asked.push(new Headers(headers).get('Range'));
      if (asked.length > 1) return new Response(new Uint8Array(2), { status: 206 });
      let sent = false;
      return new Response(new ReadableStream({ pull(control) { if (sent) control.error(new TypeError('cut')); else control.enqueue(new Uint8Array(3)); sent = true; } }));
    }));
    const { say } = start();
    await say({ type: 'loaded' });
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    fireEvent.click(screen.getByRole('button', { name: 'Recommencer cette panne' }));
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(asked).toEqual([null]);
    const frame = screen.getByTitle<HTMLIFrameElement>('Terminal de la machine virtuelle');
    const post = vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => undefined);
    await say({ type: 'loaded' }, frame.contentWindow);
    vi.useRealTimers();
    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    expect(asked).toEqual([null, 'bytes=3-']);
  });

  it('does not count the time spent in another tab against a check', async () => {
    const { say } = start();
    await say({ type: 'ready' });
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Vérifier la réparation' }));
    const tab = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await vi.advanceTimersByTimeAsync(300_000); });
    expect(report).not.toHaveBeenCalled();
    tab.mockReturnValue(false);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    vi.useRealTimers();
    expect(report.mock.calls).toEqual([['machine', 'check_failed']]);
  });

  it('opens the manuals in the language of the site', async () => {
    open('en');
    fireEvent.click(screen.getByRole('button', { name: /^Start the machine \(Access denied/ }));
    const frame = screen.getByTitle<HTMLIFrameElement>('Terminal of the virtual machine');
    const post = vi.spyOn(frame.contentWindow!, 'postMessage').mockImplementation(() => undefined);
    await act(async () => { window.dispatchEvent(new MessageEvent('message', { data: { type: 'loaded' }, source: frame.contentWindow })); });
    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    expect((post.mock.calls[0][0] as { script: string }).script).toContain(ENGLISH_MANUALS);
  });

  it('names the lessons before the start, and opens them in their Linux version', async () => {
    localStorage.setItem('tl-environment', 'windows');
    open();
    fireEvent.click(screen.getAllByRole('link', { name: 'Relancer un service' })[0]);
    await waitFor(() => expect(router.state.location.pathname).toBe('/app/learn/depannage/services'));
    expect(await screen.findByTestId('env')).toHaveProperty('textContent', 'linux');
    // Lent, not chosen: the learner stays on Windows.
    expect(localStorage.getItem('tl-environment')).toBe('windows');
  });

  it('reports a download that breaks, by the name of its error alone', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('https://example.org/private'); }));
    const { say } = start();
    await say({ type: 'loaded' });
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    vi.useRealTimers();
    expect((await screen.findByRole('alert')).textContent).toMatch(/Vérifie ta connexion/);
    expect(report.mock.calls).toEqual([['machine', 'load_failed', 'TypeError']]);
  });

  it('reports a start that never ends', async () => {
    vi.useFakeTimers();
    const { say } = start();
    await say({ type: 'preparing' });
    act(() => { vi.advanceTimersByTime(90_000); });
    vi.useRealTimers();
    expect(report.mock.calls).toEqual([['machine', 'load_timeout', '']]);
  });

  it('reports a check without an answer, not a learner who leaves', async () => {
    vi.useFakeTimers();
    const { say } = start();
    await say({ type: 'ready' });
    const button = screen.getByRole('button', { name: 'Vérifier la réparation' });
    fireEvent.click(button);
    await act(async () => { vi.advanceTimersByTime(60_000); });
    expect(report.mock.calls).toEqual([['machine', 'check_failed']]);
    fireEvent.click(button);
    cleanup();
    vi.advanceTimersByTime(200_000);
    vi.useRealTimers();
    expect(report).toHaveBeenCalledOnce();
  });

  it('survives a frame that repeats itself', async () => {
    const { frame, post, say } = start();
    await say({ type: 'loaded' });
    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    vi.useFakeTimers();
    for (let i = 0; i < 3; i += 1) await say({ type: 'preparing' });
    await say({ type: 'ready' });
    act(() => { vi.advanceTimersByTime(200_000); });
    vi.useRealTimers();
    expect(document.querySelector('iframe')).toBe(frame);
    // Loaded again: its machine is gone.
    await say({ type: 'loaded' });
    expect(post).toHaveBeenCalledOnce();
    expect((await screen.findByRole('alert')).textContent).toMatch(/s’est arrêtée/);
    expect(report.mock.calls).toEqual([['machine', 'crashed', '']]);
  });

  it('gives the keyboard once: a frame cannot take it back', async () => {
    const { frame, say } = start();
    await say({ type: 'preparing' });
    await say({ type: 'ready' });
    expect(document.activeElement).toBe(frame);
    const button = screen.getByRole('button', { name: 'Vérifier la réparation' });
    button.focus();
    await say({ type: 'preparing' });
    await say({ type: 'ready' });
    expect(document.activeElement).toBe(button);
  });

  it('says so when the machine cannot be downloaded', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })));
    const { say } = start();
    await say({ type: 'loaded' });
    expect((await screen.findByRole('alert')).textContent).toMatch(/téléchargement .* a échoué/);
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

  it('keeps the same machine while the learner reads a lesson', async () => {
    const { frame, post, say } = start();
    await say({ type: 'ready' });
    const confirm = vi.spyOn(window, 'confirm');
    await act(() => router.navigate('/app/learn/administration/services'));
    expect(document.querySelector('iframe')).toBe(frame);
    expect(frame.closest('[inert]')).not.toBeNull();
    expect(post).toHaveBeenLastCalledWith({ type: 'sleep', on: true }, '*', []);
    await act(() => router.navigate('/app/machine'));
    expect(document.querySelector('iframe')).toBe(frame);
    expect(frame.closest('[inert]')).toBeNull();
    expect(post).toHaveBeenLastCalledWith({ type: 'sleep', on: false }, '*', []);
    expect(confirm).not.toHaveBeenCalled();
    expect(onRun).toHaveBeenLastCalledWith(true);
  });

  it('asks before a page that would end the machine', async () => {
    const { say } = start();
    await say({ type: 'ready' });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await act(() => router.navigate('/et-apres'));
    expect(confirm).toHaveBeenCalledOnce();
    expect(router.state.location.pathname).toBe('/app/machine');
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(false);
    confirm.mockReturnValue(true);
    await act(() => router.navigate('/en/app'));
    expect(router.state.location.pathname).toBe('/en/app');
  });

  it('starts over with another variant, and the solution that goes with it', async () => {
    const { say } = start();
    await say({ type: 'ready' });
    const solution = () => {
      for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: /^(Afficher l’indice|Voir une réparation)/ }));
      return screen.getByText(/point-virgule oublié après/).textContent;
    };
    expect(solution()).toContain('/srv/intranet');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Recommencer cette panne' }));
    expect(solution()).toContain('listen 80');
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
