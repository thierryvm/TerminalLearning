/**
 * « Recommencer à zéro » (@thierry, 14 and 21 December 2026): every lesson to
 * do again, nothing locked again, here and in the account (migration 049).
 */
import { afterEach, describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

type Row = { lesson_id: string; completed: boolean; archived_at: string | null };

const account = vi.hoisted(() => ({ userId: null as string | null, rows: [] as unknown[], refuseRestart: false, readGate: null as Promise<void> | null, writeGate: null as Promise<void> | null }));
const rows = () => account.rows as Row[];

// A tiny in-memory `progress` table with the calls ProgressContext makes.
vi.mock('../lib/supabase', () => {
  type Result = { data: unknown; error: Error | null };
  const request = (run: (filter: string) => Result, gate?: Promise<void> | null) => {
    let filter = '';
    const promise = async () => {
      await gate;
      return new Promise<Result>((resolve) => { setTimeout(() => resolve(run(filter)), 0); });
    };
    const builder = {
      eq: () => builder,
      is: () => builder,
      or: (value: string) => { filter = value; return builder; },
      abortSignal: () => promise(),
      then: (ok: (r: Result) => unknown, ko?: (e: unknown) => unknown) => promise().then(ok, ko),
    };
    return builder;
  };
  const session = () => (account.userId ? { user: { id: account.userId } } : null);
  return {
    supabase: {
      from: () => ({
        // The rows as they are when asked, answered once the test opens the gate.
        select: () => {
          const data = rows().map((r) => ({ ...r }));
          const answer = async () => {
            await account.readGate;
            return { data, error: null };
          };
          const builder = { eq: () => builder, abortSignal: answer };
          return builder;
        },
        update: (values: Partial<Row>) => request((filter) => {
          if (account.refuseRestart) return { data: null, error: new Error('offline') };
          const modules = [...filter.matchAll(/lesson_id\.like\.([a-z0-9-]+\/)\*/g)].map((m) => m[1]);
          const matches = (r: Row) => filter === '' || modules.some((m) => r.lesson_id.startsWith(m));
          for (const r of rows()) if (r.archived_at === null && matches(r)) Object.assign(r, values);
          return { data: null, error: null };
        }),
        upsert: (input: Row | Row[]) => request(() => {
          for (const { lesson_id, completed, archived_at } of [input].flat()) {
            const row = rows().find((r) => r.lesson_id === lesson_id);
            if (row) Object.assign(row, { completed, archived_at });
            else account.rows.push({ lesson_id, completed, archived_at });
          }
          return { data: null, error: null };
        }, account.writeGate),
      }),
      auth: {
        getSession: () => Promise.resolve({ data: { session: session() } }),
        onAuthStateChange: (cb: (event: string, s: unknown) => void) => {
          cb('INITIAL_SESSION', session());
          return { data: { subscription: { unsubscribe: () => {} } } };
        },
      },
    },
  };
});

import { GUEST_OWNER, ProgressProvider, useProgress } from '../app/context/ProgressContext';
import { ModuleRestart } from '../app/components/dashboard/ModuleRestart';
import { RestartCard } from '../app/components/dashboard/RestartCard';
import { curriculumOutline as curriculum } from '../app/data/curriculumOutline';

const wrapper = ({ children }: { children: ReactNode }) => <ProgressProvider>{children}</ProgressProvider>;
const mount = async () => {
  const view = renderHook(() => useProgress(), { wrapper });
  await waitFor(() => expect(view.result.current.unlockTree.length).toBe(curriculum.length));
  return view;
};
const navigation = curriculum.find((m) => m.id === 'navigation')!;
const next = curriculum.find((m) => m.prerequisites?.length === 1 && m.prerequisites[0] === 'navigation')!;
const doNavigation = (p: ReturnType<typeof useProgress>) => navigation.lessons.forEach((l) => p.completeLesson('navigation', l.id));
const archived = () => rows().filter((r) => r.archived_at !== null).length;

beforeEach(() => {
  localStorage.clear();
  account.userId = null;
  account.rows = [];
  account.refuseRestart = false;
  account.readGate = null;
  account.writeGate = null;
});

describe('restart as a guest', () => {
  it('shows every lesson as to do and keeps the next module open, after a reload too', async () => {
    const first = await mount();
    expect(first.result.current.isModuleUnlocked(next.id)).toBe(false);
    act(() => doNavigation(first.result.current));
    expect(first.result.current.isModuleUnlocked(next.id)).toBe(true);

    act(() => first.result.current.resetProgress());
    const check = (p: ReturnType<typeof useProgress>) => {
      expect(p.totalCompleted).toBe(0);
      expect(p.isLessonCompleted('navigation', 'pwd')).toBe(false);
      expect(p.isLessonEarned('navigation', 'pwd')).toBe(true);
      expect(p.getModuleProgress('navigation').completed).toBe(0);
      expect(p.isModuleUnlocked(next.id)).toBe(true);
      const tree = p.unlockTree.find((u) => u.moduleId === 'navigation');
      expect(tree).toMatchObject({ unlocked: true, completed: false, earned: true });
    };
    check(first.result.current);
    first.unmount();
    check((await mount()).result.current);
  });
});

describe('restart in another tab', () => {
  it('is adopted here, so the next lesson does not bring the old ones back', async () => {
    const view = await mount();
    act(() => doNavigation(view.result.current));
    const lessons = JSON.parse(localStorage.getItem('terminal-master-progress') ?? '{}').completedLessons;
    localStorage.setItem('terminal-master-progress', JSON.stringify({ completedLessons: {}, archivedLessons: lessons }));
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'terminal-master-progress' })); });
    act(() => view.result.current.completeLesson('navigation', 'pwd'));
    expect(view.result.current.totalCompleted).toBe(1);
    expect(view.result.current.isModuleUnlocked(next.id)).toBe(true);
  });
});

describe('restart when signed in', () => {
  beforeEach(() => {
    account.userId = 'user-1';
    account.rows = navigation.lessons.map((l) => ({ lesson_id: `navigation/${l.id}`, completed: true, archived_at: null }));
  });
  const synced = (view: Awaited<ReturnType<typeof mount>>) =>
    waitFor(() => expect(view.result.current.syncStatus).toBe('synced'));

  it('survives the next sync, on this device and on a new one', async () => {
    const view = await mount();
    await synced(view);
    expect(view.result.current.totalCompleted).toBe(navigation.lessons.length);

    act(() => view.result.current.resetProgress());
    await waitFor(() => expect(archived()).toBe(navigation.lessons.length));
    // Nothing is erased in the account: the teacher and the certificates still see it.
    expect(rows().every((r) => r.completed)).toBe(true);
    view.unmount();

    localStorage.clear();
    const other = await mount();
    await synced(other);
    expect(other.result.current.totalCompleted).toBe(0);
    expect(other.result.current.isModuleUnlocked(next.id)).toBe(true);
  });

  it('counts a lesson done again right after the restart', async () => {
    const view = await mount();
    await synced(view);
    act(() => {
      view.result.current.resetProgress();
      view.result.current.completeLesson('navigation', 'pwd');
    });
    await waitFor(() => expect(archived()).toBe(navigation.lessons.length - 1));
    expect(rows().find((r) => r.lesson_id === 'navigation/pwd')?.archived_at).toBeNull();
    view.unmount();
    const again = await mount();
    await synced(again);
    expect(again.result.current.totalCompleted).toBe(1);
  });

  it('sends a restart that failed at the next sync, without undoing it', async () => {
    const view = await mount();
    await synced(view);
    account.refuseRestart = true;
    act(() => view.result.current.resetProgress());
    await waitFor(() => expect(view.result.current.syncStatus).toBe('error'));
    act(() => view.result.current.completeLesson('navigation', 'pwd'));
    await synced(view);
    view.unmount();

    account.refuseRestart = false;
    const again = await mount();
    await synced(again);
    expect(again.result.current.totalCompleted).toBe(1);
    expect(archived()).toBe(navigation.lessons.length - 1);
    expect(JSON.parse(localStorage.getItem('terminal-master-progress') ?? '{}').restartPending).toBeUndefined();
  });

  it('is not undone by a sync that was already reading the account', async () => {
    let open = () => {};
    account.readGate = new Promise((resolve) => { open = resolve; });
    const view = await mount();
    await waitFor(() => expect(view.result.current.syncStatus).toBe('syncing'));
    act(() => view.result.current.resetProgress());
    await waitFor(() => expect(archived()).toBe(navigation.lessons.length));
    await synced(view);
    await act(async () => {
      open();
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(view.result.current.totalCompleted).toBe(0);
  });

  it('a lesson done again while a sync reads the account stays done', async () => {
    account.rows = rows().map((r) => ({ ...r, archived_at: '2026-12-21T00:00:00Z' }));
    let open = () => {};
    account.readGate = new Promise((resolve) => { open = resolve; });
    const view = await mount();
    await waitFor(() => expect(view.result.current.syncStatus).toBe('syncing'));
    act(() => view.result.current.completeLesson('navigation', 'pwd'));
    await synced(view);
    await act(async () => {
      open();
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(view.result.current.isLessonCompleted('navigation', 'pwd')).toBe(true);
  });

  it('is not undone by a lesson write that was already on its way', async () => {
    account.rows = [];
    const view = await mount();
    await synced(view);
    let open = () => {};
    account.writeGate = new Promise((resolve) => { open = resolve; });
    act(() => view.result.current.completeLesson('navigation', 'pwd'));
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    act(() => view.result.current.resetProgress());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
      open();
    });
    await waitFor(() => expect(archived()).toBe(1));
  });

  it('a lesson waiting for the restart never lands in the next account', async () => {
    const view = await mount();
    await synced(view);
    account.rows = [];
    act(() => {
      view.result.current.resetProgress();
      view.result.current.completeLesson('navigation', 'pwd');
      account.userId = 'user-2';
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
    expect(rows()).toEqual([]);
  });

  it('what a guest restarted is not sent to the account signed in afterwards', async () => {
    account.userId = null;
    account.rows = [];
    const guest = await mount();
    act(() => guest.result.current.completeLesson('navigation', 'pwd'));
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    act(() => guest.result.current.resetProgress());
    guest.unmount();
    account.userId = 'user-2';
    const view = await mount();
    await synced(view);
    expect(rows()).toEqual([]);
  });

  it('a guest restart does not restart the account signed in afterwards', async () => {
    account.userId = null;
    const guest = await mount();
    act(() => guest.result.current.completeLesson('navigation', 'pwd'));
    act(() => guest.result.current.resetProgress());
    guest.unmount();
    account.userId = 'user-1';
    const view = await mount();
    await synced(view);
    expect(view.result.current.totalCompleted).toBe(navigation.lessons.length);
  });
});

describe('restart of one module', () => {
  const other = curriculum.find((m) => m.id === 'fichiers')!;
  const otherKey = `fichiers/${other.lessons[0].id}`;
  const synced = (view: Awaited<ReturnType<typeof mount>>) =>
    waitFor(() => expect(view.result.current.syncStatus).toBe('synced'));
  const stored = () => JSON.parse(localStorage.getItem('terminal-master-progress') ?? '{}');
  const signIn = () => {
    account.userId = 'user-1';
    account.rows = [...navigation.lessons.map((l) => `navigation/${l.id}`), otherKey]
      .map((lesson_id) => ({ lesson_id, completed: true, archived_at: null }));
  };

  it('puts only its lessons back to do, and locks nothing', async () => {
    const view = await mount();
    act(() => {
      doNavigation(view.result.current);
      view.result.current.completeLesson('fichiers', other.lessons[0].id);
    });
    act(() => view.result.current.resetModule('navigation'));
    expect(view.result.current.getModuleProgress('navigation').completed).toBe(0);
    expect(view.result.current.getModuleProgress('fichiers').completed).toBe(1);
    expect(view.result.current.isModuleUnlocked(next.id)).toBe(true);
  });

  it('archives only its lessons in the account', async () => {
    signIn();
    const view = await mount();
    await synced(view);
    act(() => view.result.current.resetModule('navigation'));
    await waitFor(() => expect(archived()).toBe(navigation.lessons.length));
    expect(rows().find((r) => r.lesson_id === otherKey)?.archived_at).toBeNull();
    await waitFor(() => expect(stored().restartPending).toBeUndefined());
    view.unmount();
    localStorage.clear();
    const again = await mount();
    await synced(again);
    expect(again.result.current.totalCompleted).toBe(1);
  });

  it('two modules in a row both reach the account, and a lesson done in between stays done', async () => {
    signIn();
    const view = await mount();
    await synced(view);
    act(() => view.result.current.resetModule('navigation'));
    act(() => view.result.current.completeLesson('navigation', 'pwd'));
    act(() => view.result.current.resetModule('fichiers'));
    await waitFor(() => expect(archived()).toBe(navigation.lessons.length));
    await waitFor(() => expect(stored().restartPending).toBeUndefined());
    expect(rows().find((r) => r.lesson_id === 'navigation/pwd')?.archived_at).toBeNull();
    expect(rows().find((r) => r.lesson_id === otherKey)?.archived_at).not.toBeNull();
  });

  it('the same module restarted twice, with a lesson in between, ends at zero in the account', async () => {
    signIn();
    const view = await mount();
    await synced(view);
    act(() => view.result.current.resetModule('navigation'));
    act(() => view.result.current.completeLesson('navigation', 'pwd'));
    act(() => view.result.current.resetModule('navigation'));
    await waitFor(() => expect(stored().restartPending).toBeUndefined());
    expect(archived()).toBe(navigation.lessons.length);
    expect(view.result.current.getModuleProgress('navigation').completed).toBe(0);
  });

  it('is sent again at the next sync after a failure, without touching the other modules', async () => {
    signIn();
    const view = await mount();
    await synced(view);
    account.refuseRestart = true;
    act(() => view.result.current.resetModule('navigation'));
    await waitFor(() => expect(view.result.current.syncStatus).toBe('error'));
    view.unmount();
    account.refuseRestart = false;
    const again = await mount();
    await synced(again);
    expect(archived()).toBe(navigation.lessons.length);
    expect(again.result.current.totalCompleted).toBe(1);
    expect(stored().restartPending).toBeUndefined();
  });

  it('a full restart that succeeds settles the module restart that had failed before', async () => {
    signIn();
    const view = await mount();
    await synced(view);
    account.refuseRestart = true;
    act(() => view.result.current.resetModule('navigation'));
    await waitFor(() => expect(view.result.current.syncStatus).toBe('error'));
    account.refuseRestart = false;
    act(() => view.result.current.resetProgress());
    await waitFor(() => expect(archived()).toBe(rows().length));
    await waitFor(() => expect(stored().restartPending).toBeUndefined());
  });

  it('reads a full restart left pending by the previous version', async () => {
    signIn();
    const done = Object.fromEntries(rows().map((r) => [r.lesson_id, true]));
    localStorage.setItem('terminal-master-progress', JSON.stringify({ completedLessons: {}, archivedLessons: done, restartPending: true }));
    localStorage.setItem('terminal-master-progress-owner', 'user-1');
    const view = await mount();
    await synced(view);
    expect(archived()).toBe(rows().length);
    expect(view.result.current.totalCompleted).toBe(0);
  });
});

describe('ModuleRestart', () => {
  it('asks before acting, never opens the module, and says it is done', () => {
    const onRestart = vi.fn();
    const openModule = vi.fn();
    const card = (completed: number) => (
      <div onClick={openModule}><ModuleRestart title="Navigation" completed={completed} onRestart={onRestart} /></div>
    );
    const { rerender } = render(card(2));
    fireEvent.click(screen.getByRole('button', { name: /^Recommencer ce module\s*\(Navigation\)$/ }));
    expect(onRestart).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Oui, recommencer' }));
    expect(onRestart).toHaveBeenCalledTimes(1);
    rerender(card(0));
    expect(screen.getByRole('status')).toHaveTextContent('remis à zéro');
    expect(openModule).not.toHaveBeenCalled();
  });

  it('is absent from a module not started', () => {
    const { container } = render(<ModuleRestart title="Navigation" completed={0} onRestart={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('a lesson added to a module already finished', () => {
  const journaux = curriculum.find((m) => m.id === 'journaux')!;
  const permissions = curriculum.find((m) => m.id === 'permissions')!;
  // As stored before the addition: the modules `journaux` asks for, all done.
  const before = journaux.prerequisites!.flatMap((id) =>
    curriculum.find((m) => m.id === id)!.lessons.map((l) => `${id}/${l.id}`));
  const flags = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, true]));
  const store = (state: object) => {
    localStorage.setItem('terminal-master-progress', JSON.stringify(state));
    localStorage.setItem('terminal-master-progress-owner', GUEST_OWNER);
  };
  const stored = () => JSON.parse(localStorage.getItem('terminal-master-progress')!);
  const lessons = permissions.lessons;
  const add = (mark: { addedLater?: true }) => {
    permissions.lessons = [lessons[0], { ...lessons[0], id: 'added-lesson', ...mark }, ...lessons.slice(1)];
  };
  beforeEach(() => add({ addedLater: true }));
  afterEach(() => { permissions.lessons = lessons; });

  const checkOpen = (p: ReturnType<typeof useProgress>) => {
    expect(p.isModuleUnlocked('journaux')).toBe(true);
    expect(p.unlockTree.find((u) => u.moduleId === 'journaux')).toMatchObject({ unlocked: true, missingPrerequisites: [] });
    // The new lesson is offered, never counted as done.
    expect(p.isLessonCompleted('permissions', 'added-lesson')).toBe(false);
    expect(p.isModuleCompleted('permissions')).toBe(false);
    expect(p.unlockTree.find((u) => u.moduleId === 'permissions')).toMatchObject({ completed: false, earned: true });
  };

  it('keeps the next module open for a guest, and their progress as it was', async () => {
    store({ completedLessons: flags(before) });
    const { result } = await mount();
    checkOpen(result.current);
    expect(result.current.getModuleProgress('permissions')).toEqual({ completed: lessons.length, total: lessons.length + 1 });
    expect(stored()).toEqual({ completedLessons: flags(before) });
  });

  it('keeps it open after a restart made before the addition', async () => {
    store({ completedLessons: {}, archivedLessons: flags(before) });
    const { result } = await mount();
    checkOpen(result.current);
    expect(result.current.totalCompleted).toBe(0);
    expect(stored()).toEqual({ completedLessons: {}, archivedLessons: flags(before) });
  });

  it('keeps it open for an account on a new device, and writes nothing to it', async () => {
    account.userId = 'user-1';
    account.rows = before.map((lesson_id) => ({ lesson_id, completed: true, archived_at: null }));
    const rowsBefore = structuredClone(account.rows);
    const { result } = await mount();
    await waitFor(() => expect(result.current.syncStatus).toBe('synced'));
    checkOpen(result.current);
    expect(account.rows).toEqual(rowsBefore);
  });

  it('opens nothing for who had not finished the module', async () => {
    store({ completedLessons: flags(before.filter((k) => k !== 'permissions/chmod')) });
    const { result } = await mount();
    expect(result.current.isModuleUnlocked('journaux')).toBe(false);
    expect(result.current.unlockTree.find((u) => u.moduleId === 'journaux')?.missingPrerequisites).toEqual(['permissions']);
  });

  it('still asks for a lesson that is not marked as added later', async () => {
    add({});
    store({ completedLessons: flags(before) });
    const { result } = await mount();
    expect(result.current.totalCompleted).toBe(before.length);
    expect(result.current.isModuleUnlocked('journaux')).toBe(false);
  });
});

describe('RestartCard', () => {
  it('asks before acting, and says what stays open once done', () => {
    const onRestart = vi.fn();
    const { rerender } = render(<RestartCard totalCompleted={3} onRestart={onRestart} />);
    fireEvent.click(screen.getByRole('button', { name: 'Recommencer à zéro' }));
    expect(onRestart).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    fireEvent.click(screen.getByRole('button', { name: 'Recommencer à zéro' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, tout recommencer' }));
    expect(onRestart).toHaveBeenCalledTimes(1);
    rerender(<RestartCard totalCompleted={0} onRestart={onRestart} />);
    expect(screen.getByRole('status')).toHaveTextContent('reste ouvert');
  });

  it('is absent when there is nothing to start over', () => {
    const { container } = render(<RestartCard totalCompleted={0} onRestart={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
