-- ─── 038: Class management + teacher requests (Espace enseignement, phase 1b) ─
--
-- ## Why
--
-- Phase 1a (036) let a teacher see their class. Running a class over a school
-- year also needs: renaming it, closing it at the end of the year, removing a
-- student who joined by mistake, and replacing an invitation code that leaked
-- (posted on a class forum, shared outside the class). And nobody could become
-- a teacher from the app: the role was set by hand in the database.
--
-- ## Classes
--
--   • `classes.archived_at`: an archived class keeps its data and stays
--     readable by its teacher, but its code no longer lets anyone join.
--     join_class_by_code() answers "invalid invitation code" for an archived
--     class, the same answer as for an unknown code (no oracle).
--   • regenerate_invitation_code(class_id): the only way to change a code.
--     A direct UPDATE of `invitation_code` is now refused by the
--     pin_class_ownership trigger (before this, a teacher could set a code of
--     their choice, e.g. 000000000000, matching the format CHECK of 020).
--   • A demoted teacher (role no longer teacher / institution_admin) can no
--     longer UPDATE their former class (rename, archive). Delete stays as in
--     005 (backlog L6, documented).
--   • An enrolled student no longer reads the `classes` row (policy
--     "classes: enrolled student select" of 005 dropped): it exposed the
--     invitation code, so "new code" could not keep a code from circulating
--     through a student still enrolled. Students list their classes through
--     get_my_classes(), which returns name / archived / enrolment date only.
--   • Removing a student = DELETE on class_enrollments, already allowed to the
--     class teacher and to the student themself (008). Nothing to add.
--
-- ## Teacher requests
--
--   • request_teacher_role(note): a student asks to become a teacher, with a
--     short note (school, subject: 10 to 300 characters) for whoever reviews.
--     Role → pending_teacher (allowed by prevent_role_escalation since 010).
--   • cancel_teacher_request(): pending_teacher → student, by the person
--     themself. prevent_role_escalation gains exactly this one branch.
--   • decline_teacher_request(user_id): mirror of approve_teacher (027), same
--     scope rules (institution_admin: own institution only; super_admin: all),
--     audited in admin_audit_log.
--   Who reviews: a request from someone without an institution is visible to
--   super_admin only (profiles RLS); an institution_admin sees the requests of
--   their own institution, as before.
--
-- ## Rollback
--
--   drop function if exists public.regenerate_invitation_code(uuid);
--   drop function if exists public.request_teacher_role(text);
--   drop function if exists public.cancel_teacher_request();
--   drop function if exists public.decline_teacher_request(uuid);
--   drop trigger if exists teacher_request_fields_guard on public.profiles;
--   drop function if exists public.get_my_classes();
--   and re-create "classes: enrolled student select" (005, section 11)
--   drop function if exists public.guard_teacher_request_fields();
--   alter table public.profiles drop constraint if exists profiles_teacher_request_note_check;
--   alter table public.profiles drop column if exists teacher_request_note;
--   alter table public.classes drop column if exists archived_at;
--   then re-run the bodies of pin_class_ownership (036), join_class_by_code
--   (019) and prevent_role_escalation (010).

-- ─── 1. Classes: archive ────────────────────────────────────────────────────
alter table public.classes
  add column if not exists archived_at timestamptz;

-- ─── 2. Classes: freeze ownership, code, and demoted teachers ───────────────
create or replace function public.pin_class_ownership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- service role (no JWT) and super_admin keep full control
  if (select auth.uid()) is null or public.get_my_role() = 'super_admin' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.institution_id := public.get_my_institution_id();
    return new;
  end if;

  if public.get_my_role() not in ('teacher', 'institution_admin') then
    raise exception 'only a teacher can modify a class' using errcode = '42501';
  end if;

  if new.teacher_id is distinct from old.teacher_id
     or new.institution_id is distinct from old.institution_id then
    raise exception 'teacher_id and institution_id of a class cannot be changed'
      using errcode = '42501';
  end if;

  if new.invitation_code is distinct from old.invitation_code
     and coalesce(current_setting('app.in_regenerate_invitation_code', true), '') <> 'true' then
    raise exception 'use regenerate_invitation_code() to change a code'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke execute on function public.pin_class_ownership() from public, anon, authenticated;

-- ─── 3. Classes: regenerate the invitation code ─────────────────────────────
create or replace function public.regenerate_invitation_code(p_class_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  caller_id uuid := auth.uid();
  caller_role text := public.get_my_role();
  new_code text;
begin
  if caller_id is null then
    raise exception 'class not found or access denied' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.classes c
     where c.id = p_class_id
       and (
         caller_role = 'super_admin'
         or (c.teacher_id = caller_id and caller_role in ('teacher', 'institution_admin'))
       )
  ) then
    raise exception 'class not found or access denied' using errcode = '42501';
  end if;

  perform set_config('app.in_regenerate_invitation_code', 'true', true);
  update public.classes
     set invitation_code = public.generate_invitation_code()
   where id = p_class_id
  returning invitation_code into new_code;
  perform set_config('app.in_regenerate_invitation_code', 'false', true);

  return new_code;
end;
$$;

revoke execute on function public.regenerate_invitation_code(uuid) from public, anon;
grant execute on function public.regenerate_invitation_code(uuid) to authenticated;

-- ─── 4. Classes: an archived class cannot be joined ─────────────────────────
-- Body of 019, with `archived_at is null` in the lookup.
create or replace function public.join_class_by_code(code text)
returns table (
  class_id        uuid,
  class_name      text,
  teacher_id      uuid,
  joined_at       timestamptz,
  already_enrolled boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  target_class    public.classes%rowtype;
  caller_id       uuid := auth.uid();
  was_enrolled    boolean := false;
  inserted_at     timestamptz;
begin
  if caller_id is null then
    raise exception 'must be authenticated to join a class' using errcode = '42501';
  end if;
  code := trim(code);
  if code is null or length(code) = 0 then
    raise exception 'invitation code is required' using errcode = '22023';
  end if;
  select * into target_class
    from public.classes
   where classes.invitation_code = code
     and classes.archived_at is null;
  if not found then
    raise exception 'invalid invitation code' using errcode = '02000';
  end if;
  select class_enrollments.enrolled_at into inserted_at
    from public.class_enrollments
    where class_enrollments.class_id = target_class.id
      and class_enrollments.student_id = caller_id;
  if found then
    was_enrolled := true;
  else
    begin
      insert into public.class_enrollments (class_id, student_id)
        values (target_class.id, caller_id)
        returning class_enrollments.enrolled_at into inserted_at;
    exception when unique_violation then
      select class_enrollments.enrolled_at into inserted_at
        from public.class_enrollments
        where class_enrollments.class_id = target_class.id
          and class_enrollments.student_id = caller_id;
      was_enrolled := true;
    end;
  end if;
  return query select
    target_class.id,
    target_class.name,
    target_class.teacher_id,
    inserted_at,
    was_enrolled;
end;
$$;

revoke execute on function public.join_class_by_code(text) from public;
revoke execute on function public.join_class_by_code(text) from anon;
grant execute on function public.join_class_by_code(text) to authenticated;

-- ─── 5. Teacher requests: the note ──────────────────────────────────────────
alter table public.profiles
  add column if not exists teacher_request_note text;

alter table public.profiles
  drop constraint if exists profiles_teacher_request_note_check;
alter table public.profiles
  add constraint profiles_teacher_request_note_check
  check (teacher_request_note is null or length(teacher_request_note) <= 300);

-- ─── 6. Teacher requests: a person may withdraw their own request ──────────
-- Body of 010, plus the single "pending_teacher → student by oneself" branch.
create or replace function public.prevent_role_escalation()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare
  actor_role text;
begin
  if new.role = old.role then
    return new;
  end if;

  actor_role := public.get_my_role();

  if actor_role = 'super_admin' then
    return new;
  end if;

  if actor_role = 'institution_admin'
     and new.role in ('teacher', 'pending_teacher', 'student')
     and new.institution_id = public.get_my_institution_id() then
    return new;
  end if;

  if (select auth.uid()) = new.id
     and old.role = 'student'
     and new.role = 'pending_teacher' then
    new.role_requested_at := now();
    return new;
  end if;

  if (select auth.uid()) = new.id
     and old.role = 'pending_teacher'
     and new.role = 'student' then
    new.role_requested_at := null;
    new.teacher_request_note := null;
    return new;
  end if;

  raise exception 'Unauthorized role change from % to %', old.role, new.role;
end;
$$;

revoke execute on function public.prevent_role_escalation() from public, anon, authenticated;

-- ─── 7. Teacher requests: RPCs ──────────────────────────────────────────────
create or replace function public.request_teacher_role(p_note text)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  -- Invisible and bidi formatting characters (U+200B–U+200F, U+202A–U+202E,
  -- U+2060–U+2069, U+FEFF) could make a note display misleadingly to the
  -- reviewer: removed. Control characters and runs of spaces become one space.
  clean_note text := btrim(regexp_replace(
    regexp_replace(coalesce(p_note, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'),
    '[[:cntrl:][:space:]]+', ' ', 'g'));
begin
  if auth.uid() is null then
    raise exception 'must be authenticated' using errcode = '42501';
  end if;
  if length(clean_note) < 10 or length(clean_note) > 300 then
    raise exception 'note must be 10 to 300 characters' using errcode = '22023';
  end if;
  if public.get_my_role() <> 'student' then
    raise exception 'INVALID_STATE: only a student can request the teacher role'
      using errcode = '22023';
  end if;

  perform set_config('app.in_teacher_request_rpc', 'true', true);
  update public.profiles
     set role = 'pending_teacher',
         teacher_request_note = clean_note
   where id = auth.uid()
     and role = 'student';
  if not found then
    raise exception 'INVALID_STATE: only a student can request the teacher role'
      using errcode = '22023';
  end if;
  perform set_config('app.in_teacher_request_rpc', 'false', true);
end;
$$;

revoke execute on function public.request_teacher_role(text) from public, anon;
grant execute on function public.request_teacher_role(text) to authenticated;

create or replace function public.cancel_teacher_request()
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'must be authenticated' using errcode = '42501';
  end if;
  update public.profiles
     set role = 'student'
   where id = auth.uid()
     and role = 'pending_teacher';
  if not found then
    raise exception 'INVALID_STATE: no pending request' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.cancel_teacher_request() from public, anon;
grant execute on function public.cancel_teacher_request() to authenticated;

create or replace function public.decline_teacher_request(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  caller_role text;
  caller_institution_id uuid;
  target_institution_id uuid;
  target_role text;
begin
  caller_role := public.get_my_role();
  if caller_role is null or caller_role not in ('institution_admin', 'super_admin') then
    raise exception 'PERMISSION_DENIED: institution_admin or super_admin role required';
  end if;

  if caller_role = 'institution_admin' then
    caller_institution_id := public.get_my_institution_id();
    if caller_institution_id is null then
      raise exception 'PERMISSION_DENIED: caller has no institution';
    end if;
  end if;

  select role, institution_id
    into target_role, target_institution_id
    from public.profiles
   where id = target_user_id
   for update;

  if not found then
    raise exception 'NOT_FOUND: target user does not exist';
  end if;

  if caller_role = 'institution_admin' then
    if target_institution_id is null or target_institution_id <> caller_institution_id then
      raise exception 'PERMISSION_DENIED: cross-institution decline blocked';
    end if;
  end if;

  if target_role <> 'pending_teacher' then
    raise exception 'INVALID_STATE: target not in pending_teacher state';
  end if;

  perform set_config('app.in_decline_teacher_rpc', 'true', true);
  update public.profiles
     set role = 'student',
         role_requested_at = null,
         teacher_request_note = null
   where id = target_user_id
     and role = 'pending_teacher';
  perform set_config('app.in_decline_teacher_rpc', 'false', true);

  if not found then
    raise exception 'INVALID_STATE: target not in pending_teacher state';
  end if;

  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(),
    'decline_teacher',
    'user',
    target_user_id,
    jsonb_build_object(
      'caller_role', caller_role,
      'scope', case when caller_role = 'super_admin' then 'global' else 'institution' end,
      'caller_institution_id', caller_institution_id,
      'target_institution_id', target_institution_id,
      'previous_role', 'pending_teacher',
      'new_role', 'student'
    )
  );
end;
$$;

revoke execute on function public.decline_teacher_request(uuid) from public, anon;
grant execute on function public.decline_teacher_request(uuid) to authenticated;

-- ─── 8. Teacher requests: the same rules on the direct REST path ──────────
-- (security-auditor 14/12/2026, M1 + L1 + L3.) `profiles: update own` (023)
-- and the institution_admin policy (009) let the same changes through a plain
-- PATCH, around the RPCs above. This trigger runs after prevent_role_escalation
-- (triggers fire in name order) and:
--   • leaving pending_teacher, by any path: the note is erased (also on
--     approval: minimisation); back to student, role_requested_at too;
--   • a decline done by PATCH (pending_teacher → student by someone else) is
--     audited like one done through decline_teacher_request (mirror of 026);
--   • otherwise the note and role_requested_at only change through
--     request_teacher_role(): a direct PATCH keeps the old values (no note of
--     any shape, no jumping the review queue with a back-dated request).
create or replace function public.guard_teacher_request_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'pending_teacher' and new.role is distinct from 'pending_teacher' then
    new.teacher_request_note := null;
    if new.role = 'student' then
      new.role_requested_at := null;
      if (select auth.uid()) is not null
         and (select auth.uid()) is distinct from new.id
         and coalesce(current_setting('app.in_decline_teacher_rpc', true), '') <> 'true' then
        insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
        values (
          (select auth.uid()),
          'decline_teacher_direct_patch',
          'user',
          new.id,
          jsonb_build_object(
            'caller_institution_id', public.get_my_institution_id(),
            'previous_role', old.role,
            'new_role', new.role,
            'path', 'direct_patch'
          )
        );
      end if;
    end if;
    return new;
  end if;

  if (select auth.uid()) is null
     or public.get_my_role() = 'super_admin'
     or coalesce(current_setting('app.in_teacher_request_rpc', true), '') = 'true' then
    return new;
  end if;

  new.teacher_request_note := old.teacher_request_note;
  -- prevent_role_escalation stamps now() on student → pending_teacher: keep it.
  if not (old.role = 'student' and new.role = 'pending_teacher') then
    new.role_requested_at := old.role_requested_at;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_teacher_request_fields() from public, anon, authenticated;

drop trigger if exists teacher_request_fields_guard on public.profiles;
create trigger teacher_request_fields_guard
  before update on public.profiles
  for each row execute function public.guard_teacher_request_fields();

-- ─── 9. Students read their classes without the invitation code ──────────
-- (code review 14/12/2026.) A student enrolled in a class could SELECT its
-- whole row, invitation_code included, through 005's policy: a freshly
-- regenerated code was readable by any enrolled student right away.
drop policy if exists "classes: enrolled student select" on public.classes;

create or replace function public.get_my_classes()
returns table (class_id uuid, class_name text, archived_at timestamptz, enrolled_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.name, c.archived_at, e.enrolled_at
    from public.class_enrollments e
    join public.classes c on c.id = e.class_id
   where e.student_id = (select auth.uid())
   order by e.enrolled_at desc;
$$;

revoke execute on function public.get_my_classes() from public, anon;
grant execute on function public.get_my_classes() to authenticated;
