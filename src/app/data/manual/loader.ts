import { keepManual, manualOf } from './store';
import type { Manual } from './types';

const files = import.meta.glob<Manual>('./pages/*.ts', { import: 'default' });

/** Fetches the pages that are not there yet. One that does not come is left out: the terminal then prints its short help. */
/** A page that takes longer is left out too: nobody waits for a manual in front of a frozen prompt. */
const PATIENCE = 6_000;

export async function loadManuals(ids: readonly string[]): Promise<void> {
  const late = new Promise<void>((done) => { setTimeout(done, PATIENCE); });
  await Promise.race([late, Promise.all(ids.map(async (id) => {
    const load = files[`./pages/${id}.ts`];
    if (manualOf(id) || !load) return;
    try {
      keepManual(id, await load());
    } catch {
      // Offline, or a new version of the site went live: nothing to add.
    }
  }))]);
}
