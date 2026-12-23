-- Migration 059 — Parcours métier : l'attestation porte les niveaux réussis.
--
-- A certificate (044) froze the lessons the server verified. It now also
-- freezes the levels of the career paths: the exams recorded by
-- record_exam_pass (045, 051), which only the server's signature can write.
--
-- What changes:
--   • certificates.exams: a list of {exam, env, on}. `on` is a day, never the
--     time (same rule as the lessons). Old certificates keep an empty list;
--   • a learner with a level and no verified lesson can have a certificate,
--     one with neither is still refused;
--   • verify_certificate(id) returns that list too. Its result has one more
--     column, so it is dropped and created again, with the same grants.
--
-- What does not: who issues, reads and deletes, the limits (10 in all, 3 a
-- day), the rules on the name (048). issue_certificate is the function of 048
-- with the reading of career_exam_results added.
--
-- Apply it just BEFORE the site that reads it goes online: the older site
-- ignores the new list, while the newer one without it would issue
-- certificates that miss the learner's levels.
--
-- Rollback (one transaction; lesson_count keeps accepting 0, so that no link
-- already shared stops answering):
--   begin;
--   run again the `create or replace function` of issue_certificate in 048;
--   drop function public.verify_certificate(uuid); then its block in 044;
--   alter table public.certificates drop constraint certificates_not_empty;
--   alter table public.certificates drop column exams;
--   commit;

begin;

alter table public.certificates add column if not exists exams jsonb not null default '[]'::jsonb;

alter table public.certificates drop constraint if exists certificates_exams_check;
alter table public.certificates add constraint certificates_exams_check check (jsonb_typeof(exams) = 'array');
alter table public.certificates drop constraint if exists certificates_lesson_count_check;
alter table public.certificates add constraint certificates_lesson_count_check check (lesson_count between 0 and 1000);
alter table public.certificates drop constraint if exists certificates_not_empty;
alter table public.certificates add constraint certificates_not_empty check (lesson_count > 0 or exams <> '[]'::jsonb);

-- ─── Issue: verified lessons and passed levels, frozen together ─────────────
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
  levels jsonb;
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
            '[\x01-\x1F\x7F-\x9F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u200B-\u200F\u2028-\u202E\u2060-\u206F\u2800\u3164\uFEFF\uFFA0\U000E0000-\U000E007F]', '', 'g')), '');
  if name is null or char_length(name) > 80 then
    raise exception 'a name of 1 to 80 characters is needed' using errcode = 'P0001';
  end if;
  -- Something visible besides spaces and accents, and no pile of accents that
  -- spills over the page (two in a row are normal, in Vietnamese for example).
  if regexp_replace(name, '[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000\u0300-\u036F\uFE00-\uFE0F]', '', 'g') = ''
     or name ~ '[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]{4}' then
    raise exception 'a name that can be read is needed' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('lesson', pr.lesson_id, 'env', pr.verified_env)
                            order by pr.lesson_id), '[]'::jsonb),
         count(*)
    into items, n
    from public.progress pr
   where pr.user_id = uid and pr.verified_at is not null;
  -- The exams of the career paths the server replayed and recorded (045, 051).
  select coalesce(jsonb_agg(jsonb_build_object('exam', r.exam_id, 'env', r.env,
                              'on', to_char(r.passed_at at time zone 'UTC', 'YYYY-MM-DD'))
                            order by r.exam_id), '[]'::jsonb)
    into levels
    from public.career_exam_results r
   where r.user_id = uid;
  if n = 0 and levels = '[]'::jsonb then
    raise exception 'no lesson verified by the server yet' using errcode = 'P0001';
  end if;

  insert into public.certificates (user_id, holder_name, lessons, lesson_count, exams)
  values (uid, name, items, n, levels)
  returning id into new_id;
  insert into public.certificate_issues (user_id) values (uid);
  return new_id;
end;
$$;

revoke execute on function public.issue_certificate(text) from public, anon;
grant execute on function public.issue_certificate(text) to authenticated;

-- ─── Verify: one certificate by its id, for anyone with the link ─────────────
drop function if exists public.verify_certificate(uuid);
create function public.verify_certificate(p_id uuid)
returns table (
  holder_name   text,
  issued_at     timestamptz,
  lesson_count  integer,
  lessons       jsonb,
  exams         jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.holder_name, c.issued_at, c.lesson_count, c.lessons, c.exams
    from public.certificates c
   where c.id = p_id;
$$;

revoke execute on function public.verify_certificate(uuid) from public;
grant execute on function public.verify_certificate(uuid) to anon, authenticated;

comment on column public.certificates.exams is
  'Migration 059 — the career path exams the server recorded, frozen: [{exam, env, on}]. Written only by issue_certificate(name).';

commit;
