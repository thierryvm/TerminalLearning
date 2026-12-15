// @vitest-environment node
/**
 * Réussite vérifiée (ADR-010, brique 2) — test réel contre la PROD, avec l'élève
 * de test de l'École A. Ignoré sans .env.test (CI, cloud).
 *
 * Lancement (PC de Thierry, dossier du dépôt) :
 *   npx vitest run src/test/verifyLesson.integration.test.ts
 *
 * Vérifie, comme le fera la page de leçon :
 *   1. une mauvaise transcription n'est pas certifiée ;
 *   2. la bonne transcription de navigation/pwd l'est (worker, signature, RPC) ;
 *   3. la ligne progress porte verified_at et verified_env ;
 *   4. l'élève ne peut pas effacer la marque lui-même.
 * Reste en base : la leçon navigation/pwd réussie et vérifiée pour l'élève de test.
 */
import { config as loadEnv } from 'dotenv';
import { existsSync } from 'fs';
import path from 'path';

const ENV_TEST = path.resolve(process.cwd(), '.env.test');
loadEnv({ path: ENV_TEST, quiet: true });
loadEnv({ path: path.resolve(process.cwd(), '.env.local'), quiet: true });

import { describe, it, expect, beforeAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const env = (...names: string[]) => names.map((n) => process.env[n]).find(Boolean) ?? '';
const SUPABASE_URL = env('VITE_SUPABASE_URL');
const ANON = env('VITE_SUPABASE_ANON_KEY');
const EMAIL = env('TEST_STUDENT_EMAIL', 'TEST_EMAIL_STUDENT');
const PASSWORD = env('TEST_STUDENT_PASSWORD', 'TEST_USER_PASSWORD');
const ENDPOINT = process.env.VERIFY_LESSON_URL ?? 'https://terminallearning.dev/api/verify-lesson';
const MISSING = [
  ['VITE_SUPABASE_URL'], ['VITE_SUPABASE_ANON_KEY'],
  ['TEST_STUDENT_EMAIL', 'TEST_EMAIL_STUDENT'], ['TEST_STUDENT_PASSWORD', 'TEST_USER_PASSWORD'],
].filter((n) => !env(...n)).map((n) => n.join(' ou '));
const SKIP = MISSING.length > 0;

describe.runIf(SKIP && existsSync(ENV_TEST))('Réussite vérifiée — configuration', () => {
  it('trouve les variables nécessaires', () => {
    expect(MISSING, `Variables manquantes : ${MISSING.join(', ')}`).toEqual([]);
  });
});

describe.skipIf(SKIP)('Réussite vérifiée — bout en bout en prod (élève de test)', () => {
  let client: SupabaseClient;
  let token = '';
  let userId = '';

  beforeAll(async () => {
    client = createClient(SUPABASE_URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
    if (error || !data.session) throw new Error('Connexion impossible pour l’élève de test');
    token = data.session.access_token;
    userId = data.user.id;
  }, 30_000);

  const post = (commands: string[]) =>
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lessonKey: 'navigation/pwd', env: 'linux', commands }),
    });

  it('1. une mauvaise transcription n’est pas certifiée', async () => {
    const res = await post(['ls']);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ verified: false });
  }, 20_000);

  it('2. la bonne transcription est certifiée par le serveur', async () => {
    const res = await post(['pwd']);
    const body = (await res.json()) as { verified?: boolean; error?: string };
    // 503 = secret absent côté Vercel ; 502 = signature refusée par la base (secrets différents).
    expect({ status: res.status, body }).toMatchObject({ status: 200, body: { verified: true } });
  }, 20_000);

  it('3. la ligne de progression porte la marque', async () => {
    const { data, error } = await client
      .from('progress')
      .select('completed, verified_at, verified_env')
      .eq('user_id', userId)
      .eq('lesson_id', 'navigation/pwd')
      .single();
    expect(error?.message).toBeUndefined();
    expect(data?.completed).toBe(true);
    expect(data?.verified_at).toBeTruthy();
    expect(data?.verified_env).toBe('linux');
  });

  it('4. l’élève ne peut pas effacer la marque lui-même', async () => {
    await client.from('progress').update({ verified_at: null, verified_env: null }).eq('user_id', userId).eq('lesson_id', 'navigation/pwd');
    const { data } = await client.from('progress').select('verified_at').eq('user_id', userId).eq('lesson_id', 'navigation/pwd').single();
    expect(data?.verified_at).toBeTruthy();
  });
});
