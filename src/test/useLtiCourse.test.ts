/**
 * useLtiCourse (migration 053): reads the course of the last launch, keeps
 * what is shown when a read fails, and shows the linked class from the
 * database's answer.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: db.rpc } }));

const { useLtiCourse } = await import('@/lib/hooks/useLtiCourse');

afterEach(() => db.rpc.mockReset());

describe('useLtiCourse', () => {
  it('shows nothing when the read fails', async () => {
    db.rpc.mockResolvedValue({ data: null, error: { message: 'boom' } });
    const { result } = renderHook(() => useLtiCourse());
    await waitFor(() => expect(db.rpc).toHaveBeenCalledWith('get_my_lti_course'));
    expect(result.current.course).toBeNull();
  });

  it('links a course and shows the class from the answer', async () => {
    db.rpc
      .mockResolvedValueOnce({ data: [{ platform_label: 'Moodle A', course_role: 'instructor', state: 'unlinked', class_id: null, class_name: null }], error: null })
      .mockResolvedValueOnce({ data: [{ class_id: 'c1', class_name: 'Bash 101' }], error: null });
    const { result } = renderHook(() => useLtiCourse());
    await waitFor(() => expect(result.current.course?.state).toBe('unlinked'));
    let failed: unknown = 'x';
    await act(async () => {
      failed = await result.current.linkCourse('c1');
    });
    expect(failed).toBeNull();
    expect(db.rpc).toHaveBeenLastCalledWith('link_lti_course', { p_class_id: 'c1' });
    expect(result.current.course).toEqual({ role: 'instructor', state: 'linked', className: 'Bash 101', classId: 'c1' });
  });

  it('words a refusal with a fixed code and keeps the course as it was', async () => {
    db.rpc
      .mockResolvedValueOnce({ data: [{ platform_label: 'Moodle A', course_role: 'instructor', state: 'unlinked', class_id: null, class_name: null }], error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'lti: course_linked_elsewhere' } });
    const { result } = renderHook(() => useLtiCourse());
    await waitFor(() => expect(result.current.course?.state).toBe('unlinked'));
    let failed: unknown = null;
    await act(async () => {
      failed = await result.current.linkCourse('c1');
    });
    expect(failed).toBe('course_linked_elsewhere');
    expect(result.current.course?.state).toBe('unlinked');
  });
});
