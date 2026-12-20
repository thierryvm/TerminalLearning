-- Migration 045 — Parcours métier : résultats des épreuves de niveau.
--
-- Décision @thierry (19-20/12/2026) : les leçons des modules ne valident PAS
-- un parcours. Un niveau du parcours se valide seulement par son épreuve, et
-- ce résultat vit dans sa propre table, séparée de `progress`.
--
-- The endpoint api/verify-lesson replays the commands typed during an épreuve
-- (src/lib/verify/replayExam.ts) on the scenario drawn from the caller's id
-- and attempt number. Only if every task is met does it sign
-- (exam|user|exam id|env|time) with the secret it already shares with this
-- database for verified lessons (Vault 'verify_lesson_hmac', migration 041).
-- The 'exam|' prefix keeps the two kinds of signature apart: a lesson
-- signature can never be replayed here, nor the reverse.
--
-- Rules, all enforced here:
--   • only record_exam_pass writes a result: no insert, update or delete
--     policy; the browser cannot declare an épreuve passed;
--   • one row per learner and épreuve: the first pass is kept (passed_at never
--     moves), a later pass only counts the attempts;
--   • the learner reads their own rows; deleting the account deletes them
--     (cascade from profiles);
--   • the signature is valid 60 s and bound to auth.uid() of the JWT the
--     endpoint forwards.
--
-- Rollback:
--   drop function if exists public.record_exam_pass(text, text, integer, bigint, text);
--   drop table if exists public.career_exam_results;

begin;

create table if not exists public.career_exam_results (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  exam_id    text not null check (exam_id in ('fondations')),
  env        text not null check (env in ('linux', 'macos', 'windows')),
  attempt    integer not null check (attempt between 0 and 9999),
  passed_at  timestamptz not null default now(),
  passes     integer not null default 1 check (passes >= 1),
  primary key (user_id, exam_id)
);

alter table public.career_exam_results enable row level security;

drop policy if exists "career_exam_results_select_own" on public.career_exam_results;
create policy "career_exam_results_select_own" on public.career_exam_results
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Supabase's default privileges grant ALL on new public tables: keep only SELECT.
revoke all on public.career_exam_results from anon, authenticated;
grant select on public.career_exam_results to authenticated;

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
  if p_exam is null or p_exam not in ('fondations') then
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

comment on table public.career_exam_results is
  'Épreuves de niveau des parcours métier réussies, écrites seulement par record_exam_pass après rejeu serveur. Séparé de progress (décision 19/12/2026).';

commit;
