/** What the page and the frame of the virtual machine say to each other. */
export type ToMachine =
  | { type: 'start'; script: string }
  | { type: 'run'; id: number; script: string };

export type FromMachine =
  | { type: 'loaded' }
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'preparing' }
  | { type: 'ready' }
  | { type: 'answer'; id: number; text: string }
  | { type: 'leave' }
  | { type: 'failed' };

const PLAIN = ['loaded', 'preparing', 'ready', 'leave', 'failed'];

/** The learner is root in that machine: what its frame sends is checked, not trusted. */
export function isFromMachine(data: unknown): data is FromMachine {
  if (!data || typeof data !== 'object') return false;
  const m = data as Record<string, unknown>;
  if (m.type === 'progress') return Number.isFinite(m.loaded) && Number.isFinite(m.total);
  if (m.type === 'answer') return Number.isInteger(m.id) && typeof m.text === 'string';
  return typeof m.type === 'string' && PLAIN.includes(m.type);
}
