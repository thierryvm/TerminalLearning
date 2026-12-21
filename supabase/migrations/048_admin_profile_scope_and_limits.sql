-- Migration 048: what an institution_admin may change, progress size, certificate names
--
-- Found by the 21 December 2026 audit, each point reproduced on a local Postgres.
-- (046 is reserved by the LTI pull request.)
--
-- 1. The policy "profiles: institution_admin update own institution" (009)
--    exists for the role of teachers, but it opened every column of every
--    member, super_admin included: display name, bio, and the age
--    confirmation, which is evidence kept for the GDPR. For somebody else's
--    profile, an institution_admin now changes the role only; the role itself
--    stays under prevent_role_escalation (047).
--
-- 2. progress accepted any number of rows with any lesson id of the right
--    shape. A signed-in learner could fill the table, and slow or drown the
--    class page of their teacher. At most 500 lessons per learner: the
--    curriculum has 77.
--
-- 3. issue_certificate (044) accepted a name that looks empty (U+3164 and the
--    like) or stacks accents over the page. Body of 044, stricter name check.

begin;

-- ─── 1. Somebody else's profile: the role, nothing else ─────────────────────
create or replace function public.limit_admin_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  asked_role text := new.role;
begin
  if (select auth.uid()) is null
     or (select auth.uid()) = old.id
     or public.get_my_role() is distinct from 'institution_admin' then
    return new;
  end if;
  new := old;
  new.role := asked_role;
  return new;
end;
$$;

revoke execute on function public.limit_admin_profile_update() from public, anon, authenticated;

-- Triggers of one kind run in name order: « a_ » puts this one first, so the
-- others see the reduced row. A declined request still loses its note and date:
-- teacher_request_fields_guard (038) clears them from the role change itself.
drop trigger if exists a_limit_admin_profile_update on public.profiles;
create trigger a_limit_admin_profile_update
  before update on public.profiles
  for each row execute function public.limit_admin_profile_update();

-- ─── 2. progress: a bounded number of lessons per learner ───────────────────
create or replace function public.limit_progress_rows()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- An upsert of a lesson already there adds no row. Its own row only: the
  -- function must not tell a caller what another learner has done.
  if (select auth.uid()) is distinct from new.user_id then
    return new;
  end if;
  if exists (select 1 from public.progress where user_id = new.user_id and lesson_id = new.lesson_id) then
    return new;
  end if;
  if (select count(*) from public.progress where user_id = new.user_id) >= 500 then
    raise exception 'too many lessons for one learner' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_progress_rows() from public, anon, authenticated;

drop trigger if exists limit_progress_rows_trigger on public.progress;
create trigger limit_progress_rows_trigger
  before insert on public.progress
  for each row execute function public.limit_progress_rows();

-- ─── 3. Certificate names ───────────────────────────────────────────────────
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

commit;
