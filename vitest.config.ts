import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import path from 'path';

// The folder of public/python/ that scripts/build-python.mjs fills.
const pyodide = JSON.parse(readFileSync(path.resolve(import.meta.dirname, 'node_modules/pyodide/package.json'), 'utf8')) as { version: string };

export default defineConfig({
  define: { __PYODIDE_VERSION__: JSON.stringify(pyodide.version), __MACHINE_READY__: 'true' },
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    exclude: ['node_modules/**', 'e2e/**'],
    coverage: {
      reporter: ['text', 'lcov'],
      exclude: ['node_modules/', 'src/test/'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      // Project root, as in vite.config.ts (STORY.md?raw, CHANGELOG.md?raw)
      '~': path.resolve(import.meta.dirname, '.'),
    },
  },
});
