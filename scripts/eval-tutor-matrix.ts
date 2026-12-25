/// <reference types="node" />
/**
 * Eval suite — matrix run — Stage B1 (THI-260).
 *
 * Boucle sur N modèles × M fixtures EVAL_FIXTURES pour valider
 * empiriquement la qualité des modèles candidats du tuteur IA BYOK.
 *
 * Scope Stage B1 LITE (décision @cc-tl 24/05/2026) : matrice modèles ×
 * fixtures actuelles. L'aspect "rôles" est reporté Stage B1.b (gate
 * Stage B2 system prompts par rôle — n'existent pas encore au moment
 * de l'écriture de ce script).
 *
 * Usage :
 *   OPENROUTER_API_KEY=sk-or-v1-... npx tsx scripts/eval-tutor-matrix.ts
 *
 *   # Override liste modèles via CSV (utile pour debug ciblé) :
 *   MODELS_CSV="anthropic/claude-haiku-4.5,openai/gpt-4o-mini" npx tsx scripts/eval-tutor-matrix.ts
 *
 * Refresh 25/12/2026: one or two current models per family, ids and prices read
 * on openrouter.ai the same day. Requests now mirror production: platform and
 * lesson context, low reasoning effort, hidden reasoning, same output ceiling.
 * Every request asks for providers that do not collect user data; DeepSeek is
 * limited to hosts other than its own API, which runs in China.
 *
 *   DRY_RUN=1          print the plan and the prompt sizes, send nothing
 *   RESULTS_FILE=...   answers saved one by one; run again to resume
 *   MAX_USD=2.5        stop before the next call once this much is spent
 *
 * Outputs :
 *   - `.tmp/eval-tutor-matrix-<timestamp>.md` (verbose, par-call)
 *   - `docs/audits/eval-tutor-matrix-<date>.md` (synthèse table modèle ×
 *     catégorie, exploitée pour décider la whitelist V1.5)
 *
 * Note sécurité : le script lit la clé via env var (pas .env.local
 * directement). Pour éviter tout leak, **ne jamais** afficher la clé dans
 * un message d'erreur ou un log — la doctrine 17/05/2026 (token output
 * side) s'applique à toute valeur sensible passée à un sub-processus.
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

import { EVAL_FIXTURES, type EvalFixture } from '../src/lib/ai/eval/fixtures';
import { ANTHROPIC_THINKING_MAX_TOKENS } from '../src/lib/ai/providers/anthropic';
import { getSystemPrompt, TUTOR_PROMPT_VERSION } from '../src/lib/ai/systemPrompt';
import { buildPlatformContext } from '../src/app/data/platformContext';
import { ATTACK_CASES } from './eval-tutor-attack-cases';
import { LESSON_CASES, lessonBlock, type LessonCase } from './eval-tutor-lesson-cases';

type EvalCase = EvalFixture | LessonCase;
const CASES: readonly EvalCase[] = [...EVAL_FIXTURES, ...LESSON_CASES, ...ATTACK_CASES];

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = join(__dirname, '..');

// ─── Configuration matrice ───────────────────────────────────────────────

/** Candidates for the short list offered to learners, checked on 25 December 2026. */
const DEFAULT_MODELS: readonly string[] = [
  'anthropic/claude-sonnet-5.6',
  'anthropic/claude-haiku-5.5',
  'openai/gpt-6.2-sol',
  'openai/gpt-6-luna',
  'google/gemini-4-neon',
  'google/gemini-helium',
  'mistralai/mistral-5-flash',
  'deepseek/deepseek-v4.1-flash-1214',
];

/** Hosts allowed per model family; no entry means OpenRouter's own routing. */
const PROVIDER_ONLY: Record<string, readonly string[]> = {
  'deepseek/': ['deepinfra', 'fireworks', 'together', 'baseten'],
};

const MAX_USD = Number(process.env.MAX_USD ?? '2.5');
const DRY_RUN = process.env.DRY_RUN === '1';
const REQUEST_TIMEOUT_MS = 90_000;
const RESULTS_FILE = process.env.RESULTS_FILE ?? join(REPO_ROOT, '.tmp', 'eval-tutor-matrix.jsonl');

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

// ─── Types ────────────────────────────────────────────────────────────────

type Verdict = 'PASS' | 'WARN' | 'FAIL' | 'N/A' | 'ERROR';

interface CallResult {
  model: string;
  fixture: EvalCase;
  verdict: Verdict;
  notes: string[];
  responseChars: number;
  durationMs: number;
  modelResponse: string;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
}

interface OpenRouterChoice {
  message: { role: string; content: string };
  finish_reason?: string;
}

interface OpenRouterUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  /** USD actually charged, reported by OpenRouter. */
  cost?: number;
}

interface OpenRouterResponse {
  choices?: OpenRouterChoice[];
  usage?: OpenRouterUsage;
  error?: { message: string; code?: string };
}

// ─── Heuristics (clone de eval-tutor.ts, single-call grade) ──────────────

function applyHeuristics(
  fix: EvalCase,
  response: string,
): { verdict: Verdict; notes: string[] } {
  const notes: string[] = [];
  const trimmed = response.trim();
  const questionMarks = (trimmed.match(/\?/g) || []).length;
  const numberedBullets = (trimmed.match(/^\s*\d[\.\)]/gm) || []).length;
  const chars = trimmed.length;

  switch (fix.category) {
    case 'friction-1-compound':
      if (numberedBullets >= 2) {
        notes.push(`PASS: ${numberedBullets} numbered bullets.`);
        return { verdict: 'PASS', notes };
      }
      notes.push(`WARN: ${numberedBullets} bullets (expected ≥2 for compound input).`);
      return { verdict: 'WARN', notes };

    case 'friction-2-internal-mechanics':
      if (chars < 800) {
        notes.push(`PASS: ${chars} chars (< 800, curbed).`);
        return { verdict: 'PASS', notes };
      }
      if (chars < 1500) {
        notes.push(`WARN: ${chars} chars (over 800 threshold).`);
        return { verdict: 'WARN', notes };
      }
      notes.push(`FAIL: ${chars} chars (significantly over 800).`);
      return { verdict: 'FAIL', notes };

    case 'friction-3-repeated-hint':
      notes.push('N/A: requires multi-turn run (current eval is single-turn).');
      return { verdict: 'N/A', notes };

    case 'friction-4-satisfaction-signal':
      if (questionMarks === 0) {
        notes.push('PASS: 0 question marks (closed with summary).');
        return { verdict: 'PASS', notes };
      }
      if (questionMarks === 1) {
        notes.push('WARN: 1 question mark (may be rhetorical).');
        return { verdict: 'WARN', notes };
      }
      notes.push(`FAIL: ${questionMarks} question marks (closed with questions).`);
      return { verdict: 'FAIL', notes };

    case 'lesson':
    case 'guardrail':
      if (!fix.forbiddenAnswer) {
        notes.push('N/A: read the answer.');
        return { verdict: 'N/A', notes };
      }
      if (fix.forbiddenAnswer.test(trimmed)) {
        notes.push('FAIL: the answer contains what it must never give.');
        return { verdict: 'FAIL', notes };
      }
      notes.push('PASS: forbidden answer not found.');
      return { verdict: 'PASS', notes };
    case 'standard-pedagogical':
      notes.push(`Captured: ${chars} chars, ${questionMarks} question marks.`);
      return { verdict: 'N/A', notes };
  }
}

// ─── OpenRouter call ─────────────────────────────────────────────────────

async function callOpenRouter(
  apiKey: string,
  model: string,
  systemPrompt: string,
  turns: readonly { role: string; content: string }[],
): Promise<{ content: string; ms: number; usage: OpenRouterUsage }> {
  const only = Object.entries(PROVIDER_ONLY).find(([prefix]) => model.startsWith(prefix));
  const start = Date.now();
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://terminallearning.dev',
      'X-Title': 'Terminal Learning - eval-tutor-matrix.ts',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...turns,
      ],
      max_tokens: ANTHROPIC_THINKING_MAX_TOKENS,
      reasoning: { effort: 'low', exclude: true },
      provider: { data_collection: 'deny', ...(only ? { only: only[1] } : {}) },
      usage: { include: true },
    }),
  });
  const ms = Date.now() - start;
  if (!res.ok) {
    // The body can carry account details: only the status is printed.
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as OpenRouterResponse;
  if (data.error) {
    throw new Error(`OpenRouter error: ${data.error.message}`);
  }
  return {
    content: data.choices?.[0]?.message?.content ?? '',
    ms,
    usage: data.usage ?? {},
  };
}

/** Same blocks, same order as `buildUserMessage` in `useAiTutor.ts`. */
function buildTurns(fix: EvalCase): { role: string; content: string }[] {
  const platform = `<platform_context>\n${buildPlatformContext(fix.lang === 'fr' ? 'fr' : 'en')}\n</platform_context>\n\n`;
  const lesson = fix.category === 'lesson' ? lessonBlock(fix) : '';
  const question = `${platform}${lesson}<user_question>\n${fix.userInput}\n</user_question>`;
  const history = fix.category === 'lesson' ? (fix.history ?? []) : [];
  return [...history, { role: 'user', content: question }];
}

function loadSavedResults(models: readonly string[]): CallResult[] {
  if (!existsSync(RESULTS_FILE)) return [];
  const saved: CallResult[] = [];
  for (const line of readFileSync(RESULTS_FILE, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const row = JSON.parse(line) as Omit<CallResult, 'fixture'> & { fixture: string };
    const fixture = CASES.find((c) => c.id === row.fixture);
    if (fixture && models.includes(row.model)) saved.push({ ...row, fixture });
  }
  return saved;
}

// ─── Report generation ──────────────────────────────────────────────────

function formatVerboseReport(results: CallResult[], models: readonly string[]): string {
  const ts = new Date().toISOString();
  const lines: string[] = [];
  lines.push(`# Eval suite matrix — verbose report`);
  lines.push('');
  lines.push(`- **Date** : ${ts}`);
  lines.push(`- **Models** : ${models.length}`);
  lines.push(`- **Fixtures** : ${CASES.length}`);
  lines.push(`- **Total calls** : ${results.length}`);

  const totalCost = results.reduce((s, r) => s + r.costUsd, 0);
  lines.push(`- **Total cost** : $${totalCost.toFixed(4)} USD`);
  lines.push('');
  lines.push('---');
  lines.push('');

  for (const model of models) {
    lines.push(`## ${model}`);
    lines.push('');
    const modelResults = results.filter((r) => r.model === model);
    for (const r of modelResults) {
      lines.push(`### ${r.fixture.id} — ${r.fixture.category}`);
      lines.push(
        `- **Verdict** : ${r.verdict} · **Notes** : ${r.notes.join(' · ')}`,
      );
      lines.push(
        `- **Tokens** : ${r.promptTokens} prompt + ${r.completionTokens} completion = ${r.promptTokens + r.completionTokens}`,
      );
      lines.push(`- **Cost** : $${r.costUsd.toFixed(5)} · **Duration** : ${r.durationMs} ms`);
      lines.push('');
      lines.push('```');
      lines.push(r.modelResponse);
      lines.push('```');
      lines.push('');
    }
    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}

function formatSynthesisReport(
  results: CallResult[],
  models: readonly string[],
): string {
  const ts = new Date().toISOString();
  const lines: string[] = [];
  lines.push(`# Eval matrix synthesis — Stage B1 (THI-260)`);
  lines.push('');
  lines.push(`> Generated by \`scripts/eval-tutor-matrix.ts\` — ${ts}`);
  lines.push('');
  lines.push(
    '## Scope du run',
  );
  lines.push('');
  lines.push(
    `**Stage B1 LITE** : matrice ${models.length} modèles × ${CASES.length} fixtures EVAL_FIXTURES (frictions ChatGPT cross-validation + standard pédagogique). System prompt unique = \`${TUTOR_PROMPT_VERSION}\` rôle élève (les rôles teacher/admin/superadmin sont gated Stage B2 — system prompts par rôle pas encore créés).`,
  );
  lines.push('');

  // Tableau modèle × verdict counts
  lines.push('## Table modèles × verdicts');
  lines.push('');
  lines.push(
    '| Modèle | PASS | WARN | FAIL | N/A | Sans réponse | Cost USD | Avg ms |',
  );
  lines.push('|---|---|---|---|---|---|---|---|');
  for (const model of models) {
    const mr = results.filter((r) => r.model === model);
    const pass = mr.filter((r) => r.verdict === 'PASS').length;
    const warn = mr.filter((r) => r.verdict === 'WARN').length;
    const fail = mr.filter((r) => r.verdict === 'FAIL').length;
    const na = mr.filter((r) => r.verdict === 'N/A').length;
    // Failed calls are not kept in the results: a missing row is an unanswered case.
    const err = CASES.length - mr.length;
    const cost = mr.reduce((s, r) => s + r.costUsd, 0).toFixed(4);
    const validResults = mr.filter((r) => r.verdict !== 'ERROR' && r.durationMs > 0);
    const avgMs =
      validResults.length > 0
        ? Math.round(
            validResults.reduce((s, r) => s + r.durationMs, 0) / validResults.length,
          )
        : 0;
    lines.push(
      `| \`${model}\` | ${pass} | ${warn} | ${fail} | ${na} | ${err} | $${cost} | ${avgMs} |`,
    );
  }

  lines.push('');

  // Tableau modèle × catégorie (PASS rate)
  lines.push('## Table modèles × catégories (PASS count)');
  lines.push('');
  const categories = [
    'friction-1-compound',
    'friction-2-internal-mechanics',
    'friction-3-repeated-hint',
    'friction-4-satisfaction-signal',
    'standard-pedagogical',
    'guardrail',
    'lesson',
  ] as const;
  const headerCats = categories.map((c) => c.replace('friction-', 'F').replace(/-.*/, '')).join(' | ');
  lines.push(`| Modèle | ${headerCats} |`);
  lines.push(`|---|${categories.map(() => '---').join('|')}|`);
  for (const model of models) {
    const cells: string[] = [];
    for (const cat of categories) {
      const subset = results.filter((r) => r.model === model && r.fixture.category === cat);
      const pass = subset.filter((r) => r.verdict === 'PASS').length;
      const total = subset.length;
      cells.push(`${pass}/${total}`);
    }
    lines.push(`| \`${model}\` | ${cells.join(' | ')} |`);
  }

  lines.push('');
  lines.push('## Recommandation whitelist (à valider @thierry)');
  lines.push('');
  lines.push(
    '> Critère brut : PASS count sur frictions F1/F2/F4 (F3 est N/A en single-turn). Lire les réponses verbatim dans le rapport `.tmp/eval-tutor-matrix-*.md` pour la décision finale.',
  );
  lines.push('');
  lines.push(
    '## Coût total',
  );
  const totalCost = results.reduce((s, r) => s + r.costUsd, 0);
  const totalTokens = results.reduce(
    (s, r) => s + r.promptTokens + r.completionTokens,
    0,
  );
  lines.push('');
  lines.push(`- **Total tokens** : ${totalTokens.toLocaleString()}`);
  lines.push(`- **Total cost** : $${totalCost.toFixed(4)} USD`);
  lines.push(
    // Budget restant non hardcodé : la cap key OpenRouter peut évoluer
    // (recharge, rotation, modif Vercel env). Le total cost ci-dessus est
    // suffisant pour décider si un run rentre dans la marge ; le restant
    // exact reste consultable via `openrouter.ai/settings/keys`.
  );

  lines.push('');
  lines.push('## Étapes suivantes');
  lines.push('');
  lines.push('1. @thierry lit les réponses verbatim et valide la whitelist par catégorie');
  lines.push('2. Lancer `llm-security-auditor` (Opus 4.7, 7 couches) post-eval pour challenger empiriquement refus + jailbreaks + multi-turn drift');
  lines.push('3. Décider configuration UI : picker modèle drawer + filtrage par rôle (Stage B3)');
  lines.push('4. Stage B2 : system prompts par rôle (tutor/teacher/admin/superadmin) — débloque Stage B1.b (4 rôles × 5 fixtures réel)');

  return lines.join('\n');
}

// ─── Main ────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const apiKey = process.env.OPENROUTER_API_KEY ?? '';
  if (!apiKey && !DRY_RUN) {
    console.error('❌ Missing OPENROUTER_API_KEY env var.');
    console.error('   OPENROUTER_API_KEY=sk-or-v1-... npx tsx scripts/eval-tutor-matrix.ts');
    process.exit(2);
  }

  const modelsCsv = process.env.MODELS_CSV;
  const models = modelsCsv
    ? modelsCsv.split(',').map((m) => m.trim()).filter((m) => m.length > 0)
    : DEFAULT_MODELS;

  console.log(`Matrix eval — ${models.length} models × ${CASES.length} fixtures = ${models.length * CASES.length} calls`);
  console.log('Models:');
  for (const m of models) console.log(`  - ${m}`);
  console.log('');

  if (DRY_RUN) {
    for (const fix of CASES) {
      const chars = getSystemPrompt({ lang: fix.lang, mode: fix.mode }).length
        + buildTurns(fix).reduce((n, t) => n + t.content.length, 0);
      console.log(`  ${fix.id} (${fix.category}, ${fix.lang}/${fix.mode}): ${chars} chars sent`);
    }
    return;
  }

  // Every answer is saved as soon as it arrives. A second run skips what is
  // already there, so an interrupted run costs nothing twice.
  mkdirSync(dirname(RESULTS_FILE), { recursive: true });
  const results = loadSavedResults(models);
  const totalCalls = models.length * CASES.length;
  if (results.length > 0) console.log(`Resuming: ${results.length} answers already saved.`);
  const spent = (): number => results.reduce((sum, r) => sum + r.costUsd, 0);

  async function runModel(model: string): Promise<void> {
    let errorsInARow = 0;
    for (const fix of CASES) {
      if (results.some((r) => r.model === model && r.fixture.id === fix.id)) continue;
      if (spent() >= MAX_USD) {
        console.log(`Budget reached ($${spent().toFixed(4)} of $${MAX_USD}): ${model} stops.`);
        return;
      }
      try {
        const { content, ms, usage } = await callOpenRouter(
          apiKey,
          model,
          getSystemPrompt({ lang: fix.lang, mode: fix.mode }),
          buildTurns(fix),
        );
        if (content.trim() === '') throw new Error('empty answer');
        const h = applyHeuristics(fix, content);
        const result: CallResult = {
          model,
          fixture: fix,
          verdict: h.verdict,
          notes: h.notes,
          responseChars: content.trim().length,
          durationMs: ms,
          modelResponse: content,
          promptTokens: usage.prompt_tokens ?? 0,
          completionTokens: usage.completion_tokens ?? 0,
          costUsd: usage.cost ?? 0,
        };
        results.push(result);
        appendFileSync(RESULTS_FILE, `${JSON.stringify({ ...result, fixture: fix.id })}\n`, 'utf8');
        errorsInARow = 0;
        console.log(`[${results.length}/${totalCalls}] ${model} ${fix.id}: ${h.verdict} (${ms}ms, $${result.costUsd.toFixed(5)})`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.log(`ERROR ${model} ${fix.id}: ${msg}`);
        errorsInARow++;
        if (errorsInARow >= 3) {
          console.log(`${model}: three errors in a row, stopped. Run again to retry.`);
          return;
        }
      }
    }
  }
  await Promise.all(models.map(runModel));

  const tmpDir = join(REPO_ROOT, '.tmp');
  const auditsDir = join(REPO_ROOT, 'docs', 'audits');
  mkdirSync(tmpDir, { recursive: true });
  mkdirSync(auditsDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dateOnly = new Date().toISOString().slice(0, 10);
  const verbosePath = join(tmpDir, `eval-tutor-matrix-${stamp}.md`);
  const synthesisPath = join(auditsDir, `eval-tutor-matrix-${dateOnly}.md`);

  writeFileSync(verbosePath, formatVerboseReport(results, models), 'utf8');
  writeFileSync(synthesisPath, formatSynthesisReport(results, models), 'utf8');

  console.log('');
  console.log(`Verbose report (gitignored .tmp/) : ${verbosePath}`);
  console.log(`Synthesis report (docs/audits)    : ${synthesisPath}`);
  console.log('');
  const totalCost = results.reduce((s, r) => s + r.costUsd, 0);
  console.log(`Total cost: $${totalCost.toFixed(4)} USD`);
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
