/**
 * A teacher request never leaves without a name: whoever reviews it, then the
 * school, reads that name (migration 062). Real hook, stand-in database.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { accountName } from '@/lib/accountName';
import { useMyClassesAndRequest } from '@/lib/hooks/useMyClassesAndRequest';

const db = await vi.hoisted(async () => (await import('./fakeRpc')).fakeRpc());
const updateUser = vi.hoisted(() => vi.fn(async (_request: unknown): Promise<{ error: unknown }> => ({ error: null })));
const user = vi.hoisted(() => ({ id: 'u1', user_metadata: { full_name: 'Google Name' } }));
vi.mock('@/app/context/AuthContext', () => ({ useAuth: () => ({ user, initialized: true }) }));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: db.rpc,
    auth: { updateUser },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: 'student', institution_id: null }, error: null }) }) }),
    }),
  },
}));

const sent = () => db.rpc.mock.calls.map(([name]) => name).filter((name) => name !== 'get_my_classes');

async function ready() {
  const view = renderHook(() => useMyClassesAndRequest());
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  return view.result;
}

beforeEach(() => {
  db.rpc.mockClear();
  updateUser.mockClear();
  db.answers.get_my_classes = () => [];
  db.answers.request_teacher_role = () => null;
  db.answers.join_institution_as_staff = () => null;
});

it('saves the name, then sends the request', async () => {
  const hook = await ready();
  expect(hook.current.accountName).toBe('Google Name');
  await act(async () => expect(await hook.current.requestTeacher(' Alix Martin ', 'Informatique, 5e et 6e')).toBe(true));
  expect(updateUser).toHaveBeenCalledWith({ data: { chosen_name: 'Alix Martin' } });
  expect(sent()).toEqual(['request_teacher_role']);
});

it('sends nothing without a name, nor when the name could not be saved', async () => {
  const hook = await ready();
  await act(async () => expect(await hook.current.joinSchool('   ', 'EC0123456789AB')).toBe(false));
  expect(hook.current.error).toMatch(/Écris ton nom/);
  updateUser.mockResolvedValueOnce({ error: { message: 'offline' } });
  await act(async () => expect(await hook.current.joinSchool('Alix', 'EC0123456789AB')).toBe(false));
  expect(sent()).toEqual([]);
});

it('prefers the chosen name to the one of Google or GitHub', () => {
  const named = (user_metadata: Record<string, unknown>) => accountName({ user_metadata });
  expect(named({ chosen_name: 'Alix', full_name: 'Real', user_name: 'octo' })).toBe('Alix');
  expect(named({ chosen_name: ' ', full_name: 'Real' })).toBe('Real');
  expect(named({ full_name: 12, user_name: 'octo' })).toBe('octo');
  expect(accountName(null)).toBe('');
});
