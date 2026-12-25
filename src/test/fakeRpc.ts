import { vi } from 'vitest';

type Answer = { data: unknown; error: { message: string } | null };

/**
 * A stand-in for supabase.rpc: `answers` gives the result of each function by
 * name. The rules themselves are tested against Postgres (supabase/tests).
 */
export function fakeRpc() {
  const answers: Record<string, (args: Record<string, unknown>) => unknown> = {};
  const rpc = vi.fn(async (name: string, args: Record<string, unknown> = {}): Promise<Answer> => {
    const answer = answers[name];
    if (!answer) return { data: null, error: { message: `unexpected call: ${name}` } };
    try {
      return { data: answer(args) ?? null, error: null };
    } catch (error) {
      return { data: null, error: { message: (error as Error).message } };
    }
  });
  const refuse = (message: string) => () => {
    throw new Error(message);
  };
  return { answers, rpc, refuse };
}
