/**
 * ADR-010 brique 2b: when a signed-in learner passes an exercise, LessonPage
 * sends the transcript of that terminal session to /api/verify-lesson and
 * shows the server's answer. Anonymous learners send nothing.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { LessonPage } from '../app/components/LessonPage';

let auth: { user: unknown; session: unknown } = { user: null, session: null };
vi.mock('../app/context/ProgressContext', () => ({
  useProgress: () => ({ completeLesson: vi.fn(), isLessonCompleted: () => false, isModuleUnlocked: () => true }),
}));
vi.mock('../app/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../app/context/EnvironmentContext', () => ({ useEnvironment: () => ({ selectedEnv: 'linux' }) }));
vi.mock('../app/hooks/useLessonSEO', () => ({ useLessonSEO: () => undefined }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'student' }) }));
vi.mock('../app/components/ai/AiTutorPanel', () => ({ AiTutorPanel: () => null, isAiTutorEnabled: () => false }));

const fetchMock = vi.fn();

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/learn/:moduleId/:lessonId" element={<LessonPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function type(command: string) {
  const input = screen.getByLabelText('Commande terminal');
  fireEvent.change(input, { target: { value: command } });
  fireEvent.submit(input.closest('form')!);
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  auth = { user: null, session: null };
});
afterEach(() => vi.unstubAllGlobals());

describe('LessonPage — réussite vérifiée', () => {
  it('sends the whole session transcript and shows the verified pass', async () => {
    auth = { user: { id: 'u1', email: 'eleve@example.test' }, session: { access_token: 'jwt-eleve' } };
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ verified: true, verifiedAt: 'x' }), { status: 200 }));
    open('/app/learn/navigation/pwd');
    type('ls');
    type('mkdir x && clear'); // clears the screen but changes the state: the replay needs it
    type('pwd');
    await waitFor(() => expect(screen.getByTestId('verified-pass').dataset.status).toBe('verified'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/verify-lesson');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt-eleve');
    expect(JSON.parse(init.body)).toEqual({ lessonKey: 'navigation/pwd', env: 'linux', commands: ['ls', 'mkdir x && clear', 'pwd'] });
    expect(screen.getByTestId('verified-pass').textContent).toMatch(/^Réussite vérifiée par le serveur/);
  });

  it('keeps the lesson completed when the server cannot verify', async () => {
    auth = { user: { id: 'u1' }, session: { access_token: 'jwt' } };
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 }));
    open('/app/learn/navigation/pwd');
    type('pwd');
    await waitFor(() => expect(screen.getByTestId('verified-pass').dataset.status).toBe('unavailable'));
    expect(screen.getByTestId('verified-pass').textContent).toMatch(/La leçon reste validée/);
  });

  it('sends nothing for an anonymous learner', () => {
    open('/app/learn/navigation/pwd');
    type('pwd');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId('verified-pass')).toBeNull();
  });

  it('keeps the work in progress when the nickname changes in another tab', () => {
    auth = { user: { id: 'u1', user_metadata: { terminal_name: 'thierry' } }, session: null };
    const page = () => (
      <MemoryRouter initialEntries={['/app/learn/navigation/pwd']}>
        <Routes>
          <Route path="/app/learn/:moduleId/:lessonId" element={<LessonPage />} />
        </Routes>
      </MemoryRouter>
    );
    const { rerender, container } = render(page());
    expect(container.textContent).toContain('thierry@terminal-lab');
    // Nothing typed yet: the new name shows at once.
    auth = { user: { id: 'u1', user_metadata: { terminal_name: 'lea' } }, session: null };
    rerender(page());
    expect(container.textContent).toContain('lea@terminal-lab');
    type('echo MARKER42');
    auth = { user: { id: 'u1', user_metadata: { terminal_name: 'neo' } }, session: null };
    rerender(page());
    expect(container.textContent).toContain('MARKER42');
    expect(container.textContent).toContain('lea@terminal-lab');
  });
});
