-- ─── 041: Verified lesson pass (Espace enseignement, phase 3, brique 2) ──────
--
-- A lesson row in `progress` is written by the learner's browser: any signed-in
-- user can mark any lesson completed through the API. ADR-010 adds a second,
-- server-checked mark: `verified_at`. The endpoint api/verify-lesson replays
-- the commands the learner typed (src/lib/verify/replayExercise.ts) and, only
-- if the replay completes the exercise, signs (user, lesson, env, time) with a
-- secret it shares with this database. This function checks that signature and
-- is the ONLY way to set `verified_at`.
--
-- Least privilege (decided 15/12/2026): no service_role key in Vercel. The
-- shared secret can do one thing only: mark one lesson verified, for the user
-- whose own JWT calls the function, within 60 s of the signature.
--
--   • progress.verified_at / verified_env: new columns, NULL by default.
--   • guard_progress_verified trigger: a client INSERT/UPDATE can never set or
--     change them (kept as they were); only record_verified_pass can, through a
--     transaction-local flag.
--   • record_verified_pass(p_lesson, p_env, p_issued_at, p_sig):
--       caller = auth.uid() (the learner's JWT, forwarded by the endpoint);
--       signature = hex(HMAC-SHA256(secret, uid|lesson|env|issued_at_ms));
--       |now - issued_at| ≤ 60 s; secret read from Supabase Vault, name
--       'verify_lesson_hmac'. Without that secret the function refuses
--       everything (fail closed).
--
-- Setup outside this file (never in git): create the Vault secret and the same
-- value as VERIFY_LESSON_SECRET in Vercel. See docs/adr/ADR-010.
--
-- Rollback:
--   drop function if exists public.record_verified_pass(text, text, bigint, text);
--   drop trigger if exists guard_progress_verified_trigger on public.progress;
--   drop function if exists public.guard_progress_verified();
--   alter table public.progress drop column if exists verified_env, drop column if exists verified_at;

-- ─── 1. Columns ─────────────────────────────────────────────────────────────
alter table public.progress
  add column if not exists verified_at  timestamptz,
  add column if not exists verified_env text;

alter table public.progress drop constraint if exists progress_verified_env_check;
alter table public.progress
  add constraint progress_verified_env_check
  check (verified_env is null or verified_env in ('linux', 'macos', 'windows'));

-- ─── 2. Only the server-checked path may write them ─────────────────────────
create or replace function public.guard_progress_verified()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if coalesce(current_setting('tl.recording_verified_pass', true), '') = 'on' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.verified_at := null;
    new.verified_env := null;
  else
    new.verified_at := old.verified_at;
    new.verified_env := old.verified_env;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_progress_verified() from public, anon, authenticated;

drop trigger if exists guard_progress_verified_trigger on public.progress;
create trigger guard_progress_verified_trigger
  before insert or update on public.progress
  for each row execute function public.guard_progress_verified();

-- ─── 3. The signed write ────────────────────────────────────────────────────
create or replace function public.record_verified_pass(
  p_lesson    text,
  p_env       text,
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
  if p_lesson is null or char_length(p_lesson) > 129
     or p_lesson !~ '^[a-z0-9-]{1,64}/[a-z0-9-]{1,64}$' then
    raise exception 'invalid lesson' using errcode = '22023';
  end if;
  if p_env is null or p_env not in ('linux', 'macos', 'windows') then
    raise exception 'invalid environment' using errcode = '22023';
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
      convert_to(caller::text || '|' || p_lesson || '|' || p_env || '|' || p_issued_at::text, 'UTF8'),
      convert_to(secret, 'UTF8'),
      'sha256'
    ),
    'hex'
  );
  if expected is distinct from p_sig then
    raise exception 'invalid signature' using errcode = '42501';
  end if;

  perform set_config('tl.recording_verified_pass', 'on', true);
  insert into public.progress (user_id, lesson_id, completed, verified_at, verified_env)
    values (caller, p_lesson, true, now(), p_env)
  on conflict (user_id, lesson_id) do update
    set completed = true,
        verified_at = coalesce(public.progress.verified_at, excluded.verified_at),
        verified_env = coalesce(public.progress.verified_env, excluded.verified_env)
  returning verified_at into stamped;
  perform set_config('tl.recording_verified_pass', 'off', true);
  return stamped;
end;
$$;

revoke execute on function public.record_verified_pass(text, text, bigint, text) from public, anon;
grant execute on function public.record_verified_pass(text, text, bigint, text) to authenticated;

comment on column public.progress.verified_at is
  'ADR-010 — set only by record_verified_pass after a server replay of the learner''s commands. NULL = declared by the browser only.';
comment on function public.record_verified_pass(text, text, bigint, text) is
  'ADR-010 brique 2 — marks the caller''s lesson verified when api/verify-lesson signed (uid|lesson|env|issued_at) with the Vault secret verify_lesson_hmac. 60 s validity.';
