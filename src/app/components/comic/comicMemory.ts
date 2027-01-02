import { LAST_PLATE } from '../../i18n/comic';

/** What this browser keeps of the reader's habits: where they stopped, and how they like to read. */
const PLATE = 'tl-comic-plate';
const VIEW = 'tl-comic-view';
const FIT = 'tl-comic-fit';

/** On a wide screen: the whole plate at once, or as wide as it goes. Neither: a size made to be read. */
export type Fit = 'page' | 'width' | null;

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* private mode: nothing to remember */ }
}

export function savedPlate(): number {
  const n = Number(read(PLATE));
  return Number.isInteger(n) && n > 0 && n <= LAST_PLATE ? n : 0;
}
export const savePlate = (n: number | null) => write(PLATE, n === null ? null : String(n));

/** Panel by panel on a phone, where a whole plate is too small to read, unless the reader chose otherwise. */
export function savedCases(): boolean {
  const view = read(VIEW);
  if (view === 'cases' || view === 'plates') return view === 'cases';
  return window.matchMedia('(max-width: 767px)').matches;
}
export const saveCases = (cases: boolean) => write(VIEW, cases ? 'cases' : 'plates');

export function savedFit(): Fit {
  const fit = read(FIT);
  return fit === 'page' || fit === 'width' ? fit : null;
}
export const saveFit = (fit: Fit) => write(FIT, fit);
