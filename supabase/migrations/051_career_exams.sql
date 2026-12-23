-- Migration 051 — Parcours métier : les épreuves de chaque métier.
--
-- Migration 045 knew one épreuve, 'fondations'. Each career path now has its
-- own, for levels 2 and 3, named `<path>-n2` and `<path>-n3`
-- (src/app/data/exams/examIndex.ts).
--
-- The database checks the SHAPE of the name, no longer a list: which épreuve
-- exists is decided by the endpoint api/verify-lesson, the only holder of the
-- signing secret. It refuses an unknown name before it signs, and
-- record_exam_pass still refuses everything it did not sign. A caller
-- therefore gains nothing: same signature, same 60 seconds, same auth.uid().
--
-- record_exam_pass is the function of migration 045 with that single check
-- changed. Policies, grants and rows are untouched.
--
-- Rollback (only while no row uses a new name):
--   alter table public.career_exam_results drop constraint career_exam_results_exam_id_check;
--   alter table public.career_exam_results add constraint career_exam_results_exam_id_check check (exam_id in ('fondations'));
--   then run again the `create or replace function` of migration 045.

begin;

alter table public.career_exam_results drop constraint if exists career_exam_results_exam_id_check;
alter table public.career_exam_results add constraint career_exam_results_exam_id_check
  check (exam_id ~ '^(fondations|[a-z][a-z-]{1,40}-n[23])$');

create or replace function public.record_exam_pass(
  p_exam      text,
  p_env       text,
  p_attempt   integer,
  p_issued_at bigint,
  p_sig       text
)
returns timestamptz
language plpgsql
volatile
security definer
-- Empty search_path: every name below is schema-qualified (pg_catalog is implicit).
set search_path = ''
as $$
declare
  caller   uuid := auth.uid();
  secret   text;
  expected text;
  now_ms   bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  stamped  timestamptz;
begin
  if caller is null then
    raise exception 'must be authenticated' using errcode = '42501';
  end if;
  if p_exam is null or p_exam !~ '^(fondations|[a-z][a-z-]{1,40}-n[23])$' then
    raise exception 'invalid exam' using errcode = '22023';
  end if;
  if p_env is null or p_env not in ('linux', 'macos', 'windows') then
    raise exception 'invalid environment' using errcode = '22023';
  end if;
  if p_attempt is null or p_attempt < 0 or p_attempt > 9999 then
    raise exception 'invalid attempt' using errcode = '22023';
  end if;
  if p_issued_at is null or abs(now_ms - p_issued_at) > 60000 then
    raise exception 'signature expired' using errcode = '42501';
  end if;
  if p_sig is null or p_sig !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid signature' using errcode = '42501';
  end if;

  select decrypted_secret into secret
    from vault.decrypted_secrets
   where name = 'verify_lesson_hmac'
   limit 1;
  if secret is null or char_length(secret) < 32 then
    raise exception 'verification is not configured' using errcode = '42501';
  end if;

  expected := encode(
    extensions.hmac(
      convert_to(
        'exam|' || caller::text || '|' || p_exam || '|' || p_env || '|' || p_attempt::text || '|' || p_issued_at::text,
        'UTF8'
      ),
      convert_to(secret, 'UTF8'),
      'sha256'
    ),
    'hex'
  );
  if expected is distinct from p_sig then
    raise exception 'invalid signature' using errcode = '42501';
  end if;

  insert into public.career_exam_results (user_id, exam_id, env, attempt)
    values (caller, p_exam, p_env, p_attempt)
  on conflict (user_id, exam_id) do update
    set passes = public.career_exam_results.passes + 1
  returning passed_at into stamped;
  return stamped;
end;
$$;

revoke execute on function public.record_exam_pass(text, text, integer, bigint, text) from public, anon;
grant execute on function public.record_exam_pass(text, text, integer, bigint, text) to authenticated;

commit;
