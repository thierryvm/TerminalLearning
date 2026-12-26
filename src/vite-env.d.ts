/// <reference types="vite/client" />

declare module '*.md?raw' {
  const content: string;
  export default content;
}

interface ImportMetaEnv {
  /** 'true' shows the Moodle (LTI) screens in the app; off until the lot 4 go-live. */
  readonly VITE_LTI_ENABLED?: string;
}

/** Version of Pyodide in node_modules (vite.config.ts, vitest.config.ts). */
declare const __PYODIDE_VERSION__: string;

/** The virtual machine of /app/machine (vite.config.ts, scripts/build-machine.mjs). */
declare const __MACHINE_READY__: boolean;
declare const __MACHINE_MEMORY_MB__: number;
