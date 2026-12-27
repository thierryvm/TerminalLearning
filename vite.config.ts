import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { curriculumOutlinePlugin } from './scripts/vite-curriculum-outline.ts'

// The folder of public/python/ that scripts/build-python.mjs fills.
const pyodide = JSON.parse(readFileSync(path.resolve(import.meta.dirname, 'node_modules/pyodide/package.json'), 'utf8')) as { version: string }
// The virtual machine of /app/machine, written by scripts/build-machine.mjs: without its image, the page stays closed.
const machine = JSON.parse(readFileSync(path.resolve(import.meta.dirname, 'src/lib/machine/image.json'), 'utf8')) as { version: string }
const machineReady = existsSync(path.resolve(import.meta.dirname, 'public/vm', machine.version, 'state.bin.zst'))

/** Same header as vercel.json: the frame of the machine has no origin, its script would be refused. */
const machineHeaders = (server: ViteDevServer | PreviewServer) => {
  server.middlewares.use((request, response, next) => {
    if (request.url?.startsWith('/vm/')) response.setHeader('Access-Control-Allow-Origin', '*');
    next();
  });
};

export default defineConfig({
  define: { __PYODIDE_VERSION__: JSON.stringify(pyodide.version), __MACHINE_READY__: JSON.stringify(machineReady) },
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    curriculumOutlinePlugin(),
    { name: 'machine-headers', configureServer: machineHeaders, configurePreviewServer: machineHeaders },
    // Upload source maps and create releases on Vercel builds only
    // Uses SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT from env
    ...(process.env.SENTRY_AUTH_TOKEN ? [sentryVitePlugin({ telemetry: false })] : []),
  ],
  // Dev server: without this, Vite also reads the page of the Linux machine, whose
  // player.mjs only exists after its own build. The scan failed, dependencies were
  // found one by one, and each one reloaded the page (and failed a browser test).
  optimizeDeps: { entries: ['index.html'] },
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(import.meta.dirname, './src'),
      // Alias ~ to the project root (for markdown imports)
      '~': path.resolve(import.meta.dirname, '.'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],

  build: {
    rolldownOptions: {
      output: {
        // Vite 8 (Rolldown): codeSplitting groups replace the deprecated
        // manualChunks function. Same buckets as before.
        codeSplitting: {
          groups: [
            // Exact names: `react-markdown` and its parser are for the few pages that need them.
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router|react-helmet-async|scheduler)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/]motion/ },
            { name: 'sentry', test: /node_modules[\\/]@sentry/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase/ },
            { name: 'charts', test: /node_modules[\\/]recharts/ },
            { name: 'icons', test: /node_modules[\\/]lucide-react/ },
          ],
        },
      },
    },
  },
})
