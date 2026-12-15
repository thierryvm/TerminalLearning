// Bundles the replay worker (src/lib/verify/replayWorker.ts, the terminal
// engine and the curriculum) into one self-contained file that the Vercel
// Function api/verify-lesson.ts starts with worker_threads. Vercel's Node
// bundler does not reliably follow cross-file .ts imports (see api/lti/launch.ts),
// so the function itself imports nothing from src/ and loads this file instead
// (vercel.json `includeFiles`). Generated, git-ignored; run by `npm run build`.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

await build({
  entryPoints: [path.join(root, 'src/lib/verify/replayWorker.ts')],
  outfile: path.join(root, 'api/_verify/replay-worker.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  alias: { '@': path.join(root, 'src'), '~': root },
  // Lesson data may import markdown or JSON as raw text.
  loader: { '.md': 'text' },
  legalComments: 'none',
  logLevel: 'warning',
});
console.log('verify worker → api/_verify/replay-worker.mjs');
