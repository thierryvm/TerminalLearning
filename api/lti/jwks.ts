/**
 * LTI 1.3 — the tool's public key set (GET /api/lti/jwks), read by Moodle to verify the
 * grade-service assertion (phase 4, lot 3, ADR-011). The key comes from
 * LTI_TOOL_PRIVATE_KEY; only its public half is served (src/lib/lti/ags.ts).
 * Espace enseignement, phase 4 (ADR-011).
 *
 * Gated by LTI_ENABLED === 'true' (503 otherwise, THI-133): stays off in
 * production until a real Moodle has been tried end to end (lot 4).
 *
 * The flow itself (registry lookup, signed state cookie, RS256 + nonce +
 * deployment checks, launch ticket) lives in src/lib/lti/oidc.ts and
 * src/lib/lti/http.ts, bundled with jose into api/_lti/lti-core.mjs by
 * `npm run build` and shipped through vercel.json `includeFiles`: Vercel's
 * Node bundler does not reliably follow cross-file .ts imports (THI-135), and
 * loading the heavy code only after the gate keeps the 503 path cold-start
 * cheap (THI-134).
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import type { VercelRequest, VercelResponse } from '../_vercel-types';

const CORE_FILE = path.join(process.cwd(), 'api', '_lti', 'lti-core.mjs');

interface LtiCore {
  serveJwks: (req: VercelRequest, res: VercelResponse) => Promise<void>;
}

function unavailable(res: VercelResponse, text: string): void {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(503).send(text);
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (process.env.LTI_ENABLED !== 'true') {
    unavailable(res, 'LTI endpoint not available');
    return;
  }
  let core: LtiCore;
  try {
    core = (await import(pathToFileURL(CORE_FILE).href)) as LtiCore;
  } catch {
    unavailable(res, 'LTI indisponible. / LTI unavailable.');
    return;
  }
  await core.serveJwks(req, res);
}
