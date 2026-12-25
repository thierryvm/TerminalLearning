/**
 * The last account signed in on this device, to notice that another one has
 * taken its place. Kept twice: by this tab, whose memory still holds the first
 * learner's data, and by the browser, for a page opened by the link itself.
 */
const DEVICE_ACCOUNT_KEY = 'tl-device-account';
let inThisTab: string | null = null;
let newcomer: string | null = null;

/** Records `id`, and says whether someone else was signed in just before. */
export function isAnotherAccount(id: string): boolean {
  let onDevice: string | null = null;
  try {
    onDevice = window.localStorage.getItem(DEVICE_ACCOUNT_KEY);
    if (onDevice !== id) window.localStorage.setItem(DEVICE_ACCOUNT_KEY, id);
  } catch {
    // Storage refused: only this tab can tell.
  }
  const before = [inThisTab, onDevice];
  inThisTab = id;
  const another = before.some((other) => other !== null && other !== id);
  if (another) newcomer = id;
  return another;
}

/** True for an account that took someone else's place: what is left on the device is not theirs. */
export const tookOver = (id: string): boolean => newcomer === id;

/** After a sign-out, which clears everything by itself. */
export function forgetAccount(): void {
  inThisTab = null;
  newcomer = null;
  try {
    window.localStorage.removeItem(DEVICE_ACCOUNT_KEY);
  } catch {
    // Nothing was stored.
  }
}
