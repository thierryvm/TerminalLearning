// Runs inside the container `terminal-learning-test-site` (docker/README.md): the
// site on port 15320 and the one endpoint a learner needs, /api/verify-lesson.
import { createServer } from 'vite';

/** Vercel gives its functions a parsed body and two helpers; Vite does not. */
async function asVercel(req, res) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  try { req.body = JSON.parse(Buffer.concat(chunks).toString()); } catch { req.body = null; }
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); return res; };
}

const api = {
  name: 'test-stack',
  // The page opens a connection to the real Supabase ahead of time: not from here.
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<link\b[^>]*\.supabase\.co[^>]*>/g, '') },
  configureServer(server) {
    server.middlewares.use('/api/', async (req, res) => {
      await asVercel(req, res);
      const name = req.originalUrl.split('?')[0].replace(/^\/api\//, '');
      try {
        if (name === 'verify-lesson') await (await server.ssrLoadModule('/api/verify-lesson.ts')).default(req, res);
        // Moodle, Sentry and the email to the administrator need outside services.
        else res.status(501).json({ error: 'not_in_test_stack' });
      } catch (error) {
        console.error(`[api] ${name}:`, error);
        if (!res.headersSent) res.status(500).json({ error: 'test_stack' });
      }
      console.log(`[api] ${req.method} ${name} ${res.statusCode}`);
    });
  },
};

// The learner's browser reaches Supabase through the computer, this server through the Docker network.
const server = await createServer({ plugins: [api], server: { host: '0.0.0.0', port: 15320, strictPort: true, watch: null, hmr: false } });
process.env.VITE_SUPABASE_URL = process.env.SUPABASE_INTERNAL_URL;
await server.listen();
console.log('ready');
