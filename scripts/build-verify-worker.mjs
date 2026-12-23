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

// LTI 1.3 (phase 4, ADR-011): same reason, the endpoints api/lti/login.ts and
// api/lti/launch.ts load the OIDC flow (src/lib/lti/oidc.ts + jose) from this
// one generated file (src/lib/lti/http.ts is the entry).
await build({
  entryPoints: [path.join(root, 'src/lib/lti/http.ts')],
  outfile: path.join(root, 'api/_lti/lti-core.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  alias: { '@': path.join(root, 'src'), '~': root },
  legalComments: 'none',
  logLevel: 'warning',
});
console.log('LTI core → api/_lti/lti-core.mjs');

// LTI grade passback (lot 3b, ADR-011): api/verify-lesson.ts loads it after a
// verified lesson, only when LTI is on. It counts the course's lessons, so it
// carries the curriculum (same loader as the replay worker).
await build({
  entryPoints: [path.join(root, 'src/lib/lti/grade.ts')],
  outfile: path.join(root, 'api/_lti/lti-grade.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  alias: { '@': path.join(root, 'src'), '~': root },
  loader: { '.md': 'text' },
  legalComments: 'none',
  logLevel: 'warning',
});
console.log('LTI grade → api/_lti/lti-grade.mjs');
