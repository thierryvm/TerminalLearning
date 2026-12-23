// @vitest-environment node
/**
 * Devoirs (phase 2) — test réel de bout en bout contre la base Supabase de prod,
 * avec les comptes de test de l'École A (migration 006) et de l'École B (022b).
 *
 * Lancement (sur le PC de Thierry, dans le dossier du dépôt, où vit .env.test) :
 *   npx vitest run src/test/assignmentsE2E.integration.test.ts
 * Sans .env.test (CI, cloud), tout est ignoré. Aucun mot de passe n'est affiché :
 * les logins se font avec les variables de .env.test, les erreurs ne citent que le rôle.
 *
 * Parcours vérifié, comme un vrai enseignant et un vrai élève :
 *   1. l'enseignant crée la classe « E2E devoirs <date> » et lit son code ;
 *   2. l'élève rejoint la classe avec ce code ;
 *   3. l'enseignant donne le parcours « developpeur » en devoir ;
 *   4. l'élève voit ce devoir (get_my_assignments) ;
 *   5. l'enseignant voit l'élève dans le suivi de classe (get_class_progress) ;
 *   6. refus attendus : l'élève ne peut pas donner de devoir, un enseignant d'une
 *      autre école ne voit pas les devoirs ni le suivi, un second devoir ouvert
 *      sur le même parcours est refusé ;
 *   7. nettoyage : devoir clos, élève retiré, classe archivée. L'élève ne voit plus rien.
 * Restes attendus en base : une classe archivée et un devoir clos (jamais supprimés, par conception).
 */
import { config as loadEnv } from 'dotenv';
import { existsSync } from 'fs';
import path from 'path';

// .env.test first; .env.local fills what it lacks (VITE_SUPABASE_* often live there). No override.
const ENV_TEST = path.resolve(process.cwd(), '.env.test');
loadEnv({ path: ENV_TEST, quiet: true });
loadEnv({ path: path.resolve(process.cwd(), '.env.local'), quiet: true });

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY ?? '';

// Two naming conventions coexist in the repo's .env.test (rbac vs approveTeacher tests):
// the per-role one (TEST_TEACHER_EMAIL / TEST_TEACHER_PASSWORD) is read first.
const env = (...names: string[]) => names.map((n) => process.env[n]).find(Boolean) ?? '';
const ACCOUNTS = {
  teacherA: {
    email: env('TEST_TEACHER_EMAIL', 'TEST_EMAIL_TEACHER'),
    password: env('TEST_TEACHER_PASSWORD', 'TEST_USER_PASSWORD'),
  },
  studentA: {
    email: env('TEST_STUDENT_EMAIL', 'TEST_EMAIL_STUDENT'),
    password: env('TEST_STUDENT_PASSWORD', 'TEST_USER_PASSWORD'),
  },
  teacherB: { email: env('TEST_TEACHER_B_EMAIL'), password: env('TEST_TEACHER_B_PASSWORD') },
} as const;
type Who = keyof typeof ACCOUNTS;

// Names only, never values. Each entry lists the accepted names, any one is enough.
const REQUIRED = [
  ['VITE_SUPABASE_URL'],
  ['VITE_SUPABASE_ANON_KEY'],
  ['TEST_TEACHER_EMAIL', 'TEST_EMAIL_TEACHER'],
  ['TEST_TEACHER_PASSWORD', 'TEST_USER_PASSWORD'],
  ['TEST_STUDENT_EMAIL', 'TEST_EMAIL_STUDENT'],
  ['TEST_STUDENT_PASSWORD', 'TEST_USER_PASSWORD'],
  ['TEST_TEACHER_B_EMAIL'],
  ['TEST_TEACHER_B_PASSWORD'],
];
const MISSING = REQUIRED.filter((names) => !env(...names)).map((names) => names.join(' ou '));
const SKIP = MISSING.length > 0;

// On a machine that has .env.test (Thierry's PC), a missing variable is an error that names it,
// instead of a silent skip. Without .env.test (CI, cloud), everything is skipped as before.
describe.runIf(SKIP && existsSync(ENV_TEST))('Devoirs — configuration', () => {
  it('trouve toutes les variables nécessaires dans .env.test ou .env.local', () => {
    expect(MISSING, `Variables manquantes : ${MISSING.join(', ')}`).toEqual([]);
  });
});

const PATH_SLUG = 'developpeur';
const CLASS_NAME = `E2E devoirs ${new Date().toISOString().slice(0, 10)}`;

async function login(who: Who): Promise<{ client: SupabaseClient; id: string }> {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword(ACCOUNTS[who]);
  // Only the role name in the message: never the email or the password.
  if (error || !data.user) throw new Error(`Connexion impossible pour ${who}`);
  return { client, id: data.user.id };
}

describe.skipIf(SKIP)('Devoirs — bout en bout en prod (comptes de test)', () => {
  let teacher: { client: SupabaseClient; id: string };
  let student: { client: SupabaseClient; id: string };
  let otherTeacher: { client: SupabaseClient; id: string };
  let classId = '';
  let code = '';
  let assignmentId = '';

  beforeAll(async () => {
    teacher = await login('teacherA');
    student = await login('studentA');
    otherTeacher = await login('teacherB');
  }, 30_000);

  afterAll(async () => {
    // Cleanup even if a step failed: close, remove, archive. Never delete.
    if (assignmentId) {
      await teacher.client.from('class_assignments').update({ archived_at: new Date().toISOString() }).eq('id', assignmentId);
    }
    if (classId) {
      await teacher.client.from('class_enrollments').delete().eq('class_id', classId).eq('student_id', student.id);
      await teacher.client.from('classes').update({ archived_at: new Date().toISOString() }).eq('id', classId);
    }
    await Promise.all([teacher, student, otherTeacher].filter(Boolean).map((s) => s.client.auth.signOut()));
  }, 30_000);

  it('1. l’enseignant crée une classe et reçoit un code d’invitation', async () => {
    const { data: profile } = await teacher.client.from('profiles').select('institution_id').eq('id', teacher.id).single();
    const { data, error } = await teacher.client
      .from('classes')
      .insert({ name: CLASS_NAME, teacher_id: teacher.id, institution_id: profile?.institution_id ?? null })
      .select('id, invitation_code')
      .single();
    expect(error?.message).toBeUndefined();
    classId = data!.id;
    code = data!.invitation_code;
    expect(code).toMatch(/\S+/);
  });

  it('2. l’élève rejoint la classe avec le code', async () => {
    const { data, error } = await student.client.rpc('join_class_by_code', { code });
    expect(error?.message).toBeUndefined();
    expect(data?.[0]?.class_id).toBe(classId);
  });

  it('3. l’enseignant donne un parcours métier en devoir', async () => {
    const dueOn = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
    const { data, error } = await teacher.client
      .from('class_assignments')
      .insert({ class_id: classId, path_slug: PATH_SLUG, due_on: dueOn, note: 'Test réel E2E, à ignorer' })
      .select('id')
      .single();
    expect(error?.message).toBeUndefined();
    assignmentId = data!.id;
  });

  it('4. l’élève voit le devoir', async () => {
    const { data, error } = await student.client.rpc('get_my_assignments');
    expect(error?.message).toBeUndefined();
    const mine = (data ?? []).filter((a: { assignment_id: string }) => a.assignment_id === assignmentId);
    expect(mine).toHaveLength(1);
    expect(mine[0].path_slug).toBe(PATH_SLUG);
    expect(mine[0].class_name).toBe(CLASS_NAME);
  });

  it('5. l’enseignant voit l’élève dans le suivi de la classe', async () => {
    const { data, error } = await teacher.client.rpc('get_class_progress', { p_class_id: classId });
    expect(error?.message).toBeUndefined();
    expect((data ?? []).some((r: { student_id: string }) => r.student_id === student.id)).toBe(true);
  });

  it('6a. l’élève ne peut pas donner de devoir', async () => {
    const { data, error } = await student.client
      .from('class_assignments')
      .insert({ class_id: classId, path_slug: 'admin-systeme-devops' })
      .select('id');
    expect(error).not.toBeNull();
    expect(data ?? []).toHaveLength(0);
  });

  it('6b. un enseignant d’une autre école ne voit ni les devoirs ni le suivi', async () => {
    const { data: rows } = await otherTeacher.client.from('class_assignments').select('id').eq('class_id', classId);
    expect(rows ?? []).toHaveLength(0);
    const { data: progress, error } = await otherTeacher.client.rpc('get_class_progress', { p_class_id: classId });
    // Either refused or empty: never the other school's students.
    expect(error !== null || (progress ?? []).length === 0).toBe(true);
    const { data: closed } = await otherTeacher.client
      .from('class_assignments')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', assignmentId)
      .select('id');
    expect(closed ?? []).toHaveLength(0);
  });

  it('6c. un second devoir ouvert sur le même parcours est refusé', async () => {
    const { error } = await teacher.client.from('class_assignments').insert({ class_id: classId, path_slug: PATH_SLUG }).select('id');
    expect(error).not.toBeNull();
  });

  it('7. après clôture et archivage, l’élève ne voit plus le devoir', async () => {
    const { data: closed, error: closeError } = await teacher.client
      .from('class_assignments')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', assignmentId)
      .select('id');
    expect(closeError?.message).toBeUndefined();
    expect(closed).toHaveLength(1);
    // A closed assignment is frozen: reopening is refused.
    const { data: reopened } = await teacher.client
      .from('class_assignments')
      .update({ archived_at: null })
      .eq('id', assignmentId)
      .select('id');
    expect(reopened ?? []).toHaveLength(0);
    const { error: archiveError } = await teacher.client
      .from('classes')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', classId);
    expect(archiveError?.message).toBeUndefined();
    const { data } = await student.client.rpc('get_my_assignments');
    expect((data ?? []).some((a: { assignment_id: string }) => a.assignment_id === assignmentId)).toBe(false);
  });
});
