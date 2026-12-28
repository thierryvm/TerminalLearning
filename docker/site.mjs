// Runs inside the container of the site (docker/README.md), on port 15320: the site,
// the door to Supabase, the one endpoint a learner needs (/api/verify-lesson) and the
// texts of the emails.
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const SITE_URL = 'http://localhost:15320';

/** Vercel gives its functions a parsed body and two helpers; Vite does not. */
async function asVercel(req, res) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  try { req.body = JSON.parse(Buffer.concat(chunks).toString()); } catch { req.body = null; }
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); return res; };
}

const stack = {
  name: 'test-stack',
  // The page opens a connection to the real Supabase ahead of time: not from here.
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<link\b[^>]*\.supabase\.co[^>]*>/g, '') },
  configureServer(server) {
    // The emails of production, with links that open the local site.
    server.middlewares.use('/emails/', async (req, res) => {
      const name = /^\/?([a-z_]+\.html)$/.exec(req.url)?.[1];
      const text = name && await readFile(`supabase/email-templates/${name}`, 'utf8').catch(() => '');
      if (!text) { res.statusCode = 404; res.end(); return; }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(text.replaceAll('https://terminallearning.dev', SITE_URL));
    });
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

/** Like the gateway of Supabase: the key of the site stands for a visitor without a session. */
const door = (prefix, target) => ({
  target,
  rewrite: (path) => path.slice(prefix.length),
  configure: (proxy) => proxy.on('proxyReq', (out, req) => {
    if (!req.headers.authorization && req.headers.apikey) out.setHeader('Authorization', `Bearer ${req.headers.apikey}`);
  }),
});

const server = await createServer({
  plugins: [stack],
  server: {
    host: '0.0.0.0', port: 15320, strictPort: true, watch: null, hmr: false,
    allowedHosts: ['site'],
    proxy: {
      '/auth/v1': door('/auth/v1', 'http://auth:9999'),
      '/rest/v1': door('/rest/v1', 'http://rest:3000'),
      '/storage/v1': door('/storage/v1', 'http://storage:5000'),
    },
  },
});
await server.listen();
console.log('ready');
