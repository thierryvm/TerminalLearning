-- Migration 044 — Espace enseignement, phase 3, brique 4: the certificate.
--
-- A learner freezes, at a given moment, the lessons the SERVER verified for
-- them (ADR-010, progress.verified_at) into a certificate. Anyone holding its
-- link can check it on terminallearning.dev/attestation/<id>, and print it to
-- PDF. The link is the proof: what it shows comes from this table, never from
-- the browser of the person who shows it.
--
-- Rules, all enforced here:
--   • only issue_certificate(name) writes a certificate: no insert or update
--     policy, the client cannot forge a list of lessons;
--   • it holds only lessons with verified_at (a lesson merely ticked by the
--     browser never appears): the lesson and its environment, never the time
--     of day; and the name the learner chose to show (the page says that
--     Terminal Learning does not check identities);
--   • at most 10 certificates per learner, and 3 issued per day, counted in a
--     log the learner cannot empty (deleting then re-issuing does not reset it);
--   • the learner reads and deletes their own; deleting one makes its link
--     answer « not found »; deleting the account deletes them all (cascade);
--   • verify_certificate(id) is the only public read: one certificate by its
--     random id (gen_random_uuid, 122 bits), no listing, no search by name.
--
-- Rollback:
--   drop function if exists public.verify_certificate(uuid);
--   drop function if exists public.issue_certificate(text);
--   drop table if exists public.certificate_issues;
--   drop table if exists public.certificates;

begin;

create table if not exists public.certificates (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  holder_name   text not null check (char_length(holder_name) between 1 and 80),
  lessons       jsonb not null check (jsonb_typeof(lessons) = 'array'),
  lesson_count  integer not null check (lesson_count between 1 and 1000),
  issued_at     timestamptz not null default now()
);

create index if not exists certificates_user_idx on public.certificates (user_id, issued_at desc);

alter table public.certificates enable row level security;

drop policy if exists "certificates: select own" on public.certificates;
create policy "certificates: select own"
  on public.certificates for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "certificates: delete own" on public.certificates;
create policy "certificates: delete own"
  on public.certificates for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.certificates from anon, authenticated;
grant select, delete on public.certificates to authenticated;

-- Every issue, kept even when the certificate is deleted: the daily limit
-- counts these. No policy and no grant: only issue_certificate() touches it.
create table if not exists public.certificate_issues (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  issued_at  timestamptz not null default now()
);
create index if not exists certificate_issues_user_idx on public.certificate_issues (user_id, issued_at desc);
alter table public.certificate_issues enable row level security;
revoke all on public.certificate_issues from anon, authenticated;

-- ─── Issue: the caller's verified lessons, frozen ───────────────────────────
create or replace function public.issue_certificate(p_name text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  name text;
  items jsonb;
  n integer;
  new_id uuid;
begin
  if uid is null then
    raise exception 'sign in to get a certificate' using errcode = '42501';
  end if;
  -- One issue at a time per learner, so the limits below cannot be raced.
  perform pg_advisory_xact_lock(hashtext('issue_certificate'), hashtext(uid::text));
  if (select count(*) from public.certificates where user_id = uid) >= 10 then
    raise exception 'at most 10 certificates: delete an old one first' using errcode = 'P0001';
  end if;
  if (select count(*) from public.certificate_issues where user_id = uid and issued_at > now() - interval '1 day') >= 3 then
    raise exception 'at most 3 certificates a day' using errcode = 'P0001';
  end if;

  -- The name the learner typed, shown publicly: control, invisible and
  -- text-direction characters removed (visual spoofing), 1 to 80 characters.
  name := nullif(btrim(regexp_replace(coalesce(p_name, ''),
            '[\x01-\x1F\x7F-\x9F\u00AD\u061C\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF\U000E0000-\U000E007F]', '', 'g')), '');
  if name is null or char_length(name) > 80 then
    raise exception 'a name of 1 to 80 characters is needed' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('lesson', pr.lesson_id, 'env', pr.verified_env)
                            order by pr.lesson_id), '[]'::jsonb),
         count(*)
    into items, n
    from public.progress pr
   where pr.user_id = uid and pr.verified_at is not null;
  if n = 0 then
    raise exception 'no lesson verified by the server yet' using errcode = 'P0001';
  end if;

  insert into public.certificates (user_id, holder_name, lessons, lesson_count)
  values (uid, name, items, n)
  returning id into new_id;
  insert into public.certificate_issues (user_id) values (uid);
  return new_id;
end;
$$;

revoke execute on function public.issue_certificate(text) from public, anon;
grant execute on function public.issue_certificate(text) to authenticated;

-- ─── Verify: one certificate by its id, for anyone with the link ─────────────
create or replace function public.verify_certificate(p_id uuid)
returns table (
  holder_name   text,
  issued_at     timestamptz,
  lesson_count  integer,
  lessons       jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.holder_name, c.issued_at, c.lesson_count, c.lessons
    from public.certificates c
   where c.id = p_id;
$$;

revoke execute on function public.verify_certificate(uuid) from public;
grant execute on function public.verify_certificate(uuid) to anon, authenticated;

comment on table public.certificates is
  'Phase 3 brique 4 (ADR-010) — a frozen copy of the lessons the server verified for a learner. Written only by issue_certificate(name); read by its owner; public check by id through verify_certificate().';

commit;
