/** True when this build holds the image of the machine (scripts/build-machine.mjs). */
export const MACHINE_READY = __MACHINE_READY__;
/** A protected preview refuses its files to a frame without cookies: the machine cannot start there. No window while the site is built. */
export const ON_PREVIEW = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
