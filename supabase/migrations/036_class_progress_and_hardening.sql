-- ─── 036: Class progress for teachers (Espace enseignement, phase 1) ─────────
--
-- ## Why
--
-- A teacher could create a class and enroll students, but could not see a
-- single lesson they completed: `progress` RLS is "select own" only (003).
-- Teaching without seeing the work is not teaching.
--
-- ## Design — one RPC, not a wider RLS policy
--
-- Opening a SELECT policy on `progress` (and on `profiles` for the names) to
-- teachers would widen two tables at once, for every client query, forever.
-- A SECURITY DEFINER function instead:
--   • checks authorisation ONCE, explicitly, and raises 42501 otherwise;
--   • returns ONLY what the class page needs: a display name, the enrolment
--     date, completed lesson ids and their dates. Never an email, never a
--     role, never the bio or the institution (RGPD Art. 5(1)(c) minimisation);
--   • cannot be used to probe a class that is not yours (same error whether
--     the class does not exist or belongs to someone else).
--
-- Who may call it for a given class:
--   • its teacher, while still holding the `teacher` role (a demoted teacher
--     keeps `classes.teacher_id` but loses access);
--   • the `institution_admin` of the class's institution (never a class with
--     a NULL institution, never another institution: cross-institution
--     isolation, cf. 022b / institution-rbac-auditor);
--   • `super_admin`.
--
-- Students are told on /app/join that their teacher will see their completed
-- lessons (client change shipped with this migration).
--
-- ## Hardening shipped with it (security-auditor, 13/12/2026)
--
-- Making progress readable by a third party turns old write policies into
-- read leaks and makes client-written values matter. Fixed here:
--   H1  `class_enrollments: teacher insert` (008) let a teacher enroll ANY
--       profile id without a code, then read that person's progress through
--       this RPC. Dropped: enrollment goes only through join_class_by_code(),
--       i.e. the student's own action.
--   M1  A teacher could move their class to another institution
--       (`classes: teacher update own` has no WITH CHECK), handing the
--       progress to that institution's admin. institution_id is now set from
--       the caller's profile on INSERT (teacher_id = auth.uid() was already
--       imposed by the INSERT policy), and both are frozen on UPDATE
--       (super_admin excepted). Consequence, accepted: a teacher who changes
--       school leaves their classes with the former one; only super_admin can
--       move a class.
--   M2  `progress.completed_at` was whatever the browser sent (a date in 2099
--       makes a student look active forever). Now set by the server clock,
--       and never moved once a lesson is completed.
--   M3  `progress.lesson_id` had no shape or size limit. New rows must look
--       like `<module-id>/<lesson-id>` (NOT VALID: existing rows untouched),
--       and the RPC returns only well-formed ids and names cut to 80 chars.
--
-- ## Rollback
--
--   drop function if exists public.get_class_progress(uuid);
--   drop trigger if exists pin_class_ownership_trigger on public.classes;
--   drop function if exists public.pin_class_ownership();
--   drop trigger if exists stamp_progress_completed_at_trigger on public.progress;
--   drop function if exists public.stamp_progress_completed_at();
--   alter table public.progress drop constraint if exists progress_lesson_id_format_check;
--   -- H1 rollback (re-opens the hole, do not):
--   -- create policy "class_enrollments: teacher insert" on public.class_enrollments
--   --   for insert with check (public.is_teacher_of_class(class_id));

-- ─── H1: enrollment only through the student's own code ─────────────────────
drop policy if exists "class_enrollments: teacher insert" on public.class_enrollments;

-- ─── M1: a class stays with its teacher and its institution ─────────────────
create or replace function public.pin_class_ownership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Server-side contexts (SQL editor, service role, FK cascades without a
  -- JWT) are trusted; RLS already keeps anonymous clients away from classes.
  if (select auth.uid()) is null or public.get_my_role() = 'super_admin' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.institution_id := public.get_my_institution_id();
    return new;
  end if;

  if new.teacher_id is distinct from old.teacher_id
     or new.institution_id is distinct from old.institution_id then
    raise exception 'teacher_id and institution_id of a class cannot be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.pin_class_ownership() from public, anon, authenticated;

drop trigger if exists pin_class_ownership_trigger on public.classes;
create trigger pin_class_ownership_trigger
  before insert or update on public.classes
  for each row execute function public.pin_class_ownership();

-- ─── M2: completion time comes from the server ──────────────────────────────
create or replace function public.stamp_progress_completed_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.completed is not true then
    new.completed_at := null;
  elsif tg_op = 'UPDATE' and old.completed is true and old.completed_at is not null then
    new.completed_at := old.completed_at;
  else
    new.completed_at := now();
  end if;
  return new;
end;
$$;

revoke execute on function public.stamp_progress_completed_at() from public, anon, authenticated;

drop trigger if exists stamp_progress_completed_at_trigger on public.progress;
create trigger stamp_progress_completed_at_trigger
  before insert or update on public.progress
  for each row execute function public.stamp_progress_completed_at();

-- ─── M3: lesson ids keep their shape ────────────────────────────────────────
alter table public.progress drop constraint if exists progress_lesson_id_format_check;
alter table public.progress
  add constraint progress_lesson_id_format_check
  check (char_length(lesson_id) <= 129 and lesson_id ~ '^[a-z0-9-]{1,64}/[a-z0-9-]{1,64}$')
  not valid;

-- ─── The RPC ────────────────────────────────────────────────────────────────

create or replace function public.get_class_progress(p_class_id uuid)
returns table (
  student_id    uuid,
  display_name  text,
  enrolled_at   timestamptz,
  lesson_id     text,
  completed_at  timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  caller_id   uuid := (select auth.uid());
  caller_role text;
begin
  if caller_id is null then
    raise exception 'must be authenticated' using errcode = '42501';
  end if;

  caller_role := public.get_my_role();

  if not exists (
    select 1
      from public.classes c
     where c.id = p_class_id
       and (
             (c.teacher_id = caller_id and caller_role = 'teacher')
          or (caller_role = 'institution_admin'
              and c.institution_id is not null
              and c.institution_id = public.get_my_institution_id())
          or caller_role = 'super_admin'
       )
  ) then
    raise exception 'class not found or access denied' using errcode = '42501';
  end if;

  return query
    select e.student_id,
           left(coalesce(nullif(trim(pf.display_name), ''), nullif(trim(pf.username), ''), 'Élève sans nom'), 80)::text,
           e.enrolled_at,
           pr.lesson_id,
           pr.completed_at
      from public.class_enrollments e
      join public.profiles pf on pf.id = e.student_id
      left join public.progress pr
             on pr.user_id = e.student_id
            and pr.completed is true
            and pr.lesson_id ~ '^[a-z0-9-]{1,64}/[a-z0-9-]{1,64}$'
     where e.class_id = p_class_id
     order by e.enrolled_at, e.student_id, pr.lesson_id;
end;
$$;

revoke execute on function public.get_class_progress(uuid) from public;
revoke execute on function public.get_class_progress(uuid) from anon;
grant execute on function public.get_class_progress(uuid) to authenticated;

comment on function public.get_class_progress(uuid) is
  'Espace enseignement phase 1 — completed lessons of every student enrolled in a class. '
  'Caller must be the class teacher (role teacher), the institution_admin of the class institution, or super_admin; '
  'otherwise 42501. Returns display name + lesson ids + dates only (no email, no role). '
  'One row per (student, completed lesson); a student with no completed lesson appears once with NULL lesson_id.';
