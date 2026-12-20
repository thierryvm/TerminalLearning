-- Migration 047: role changes and class ownership after a demotion
--
-- Found by the 20 December 2026 audit (Gemini Neon, checked against the code).
--
-- 1. prevent_role_escalation() (last body: 038) let an institution_admin
--    change any profile of their institution as long as the NEW role was
--    teacher, pending_teacher or student. The OLD role was never read, so an
--    institution_admin could demote a fellow institution_admin, or turn a
--    student into a teacher without going through approve_teacher. Now the
--    target must hold one of those three roles already, must belong to the
--    caller's institution, and a student is never moved by the admin: only
--    the student asks to teach (student → pending_teacher), then the admin
--    approves through approve_teacher, which 025/026 audit. An
--    institution_admin can no longer demote themself either.
--
-- 2. Every role change that no RPC or trigger already records is written to
--    admin_audit_log ('role_change'). Skipped: changes with no signed-in
--    caller (migrations, service role), the person's own request, and the
--    outcomes of a request (pending_teacher → teacher or student), which
--    026, 038 and the approve/decline RPCs already record.
--
-- 3. admin_audit_log is fed only by SECURITY DEFINER functions. The client
--    INSERT policy of 010 let an institution_admin write forged rows; it goes,
--    and so do the table privileges of anon and authenticated (super_admin
--    keeps reading through its SELECT policy).
--
-- 4. A teacher demoted to student still matched teacher_id = auth.uid() on
--    their old classes: they could read the invitation code, list and remove
--    enrollments, and delete the class (which cascades to assignments and
--    evaluations). The teacher branch now also requires a teaching role.

-- ─── 1. Role changes by an institution_admin ────────────────────────────────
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
     and old.role in ('teacher', 'pending_teacher', 'student')
     and new.role in ('teacher', 'pending_teacher', 'student')
     and old.role <> 'student'
     and old.institution_id = public.get_my_institution_id()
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

  raise exception 'Unauthorized role change from % to %', old.role, new.role
    using errcode = '42501';
end;
$$;

revoke execute on function public.prevent_role_escalation() from public, anon, authenticated;

-- ─── 2. Audit of the remaining role changes ─────────────────────────────────
create or replace function public.audit_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is not distinct from old.role then
    return new;
  end if;
  -- No signed-in caller: a migration, the SQL editor or the service role
  -- (actor_id is NOT NULL, and those paths are logged by Supabase itself).
  if (select auth.uid()) is null then
    return new;
  end if;
  -- Approval and decline of a request: recorded by 026/038 or by the
  -- approve_teacher / decline_teacher_request RPCs, or a withdrawal by the
  -- person themself.
  if old.role = 'pending_teacher' and new.role in ('teacher', 'student') then
    return new;
  end if;
  -- The person's own request.
  if (select auth.uid()) = new.id
     and old.role = 'student' and new.role = 'pending_teacher' then
    return new;
  end if;

  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (
    (select auth.uid()),
    'role_change',
    'user',
    new.id,
    jsonb_build_object(
      'previous_role', old.role,
      'new_role', new.role,
      'caller_institution_id', public.get_my_institution_id()
    )
  );
  return new;
end;
$$;

revoke execute on function public.audit_profile_role_change() from public, anon, authenticated;

drop trigger if exists audit_profile_role_change_trigger on public.profiles;
create trigger audit_profile_role_change_trigger
  after update of role on public.profiles
  for each row execute function public.audit_profile_role_change();

-- ─── 3. admin_audit_log: no direct writes ───────────────────────────────────
drop policy if exists "admin_audit_log: admin insert" on public.admin_audit_log;
revoke insert, update, delete, truncate on public.admin_audit_log from public, anon, authenticated;

-- ─── 4. Demoted teachers lose their classes' teacher rights ─────────────────
create or replace function public.is_teacher_of_class(p_class_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.classes
    where id = p_class_id
      and teacher_id = (select auth.uid())
  )
  and public.get_my_role() in ('teacher', 'institution_admin', 'super_admin')
$$;

drop policy if exists "classes: teacher select own" on public.classes;
create policy "classes: teacher select own"
  on public.classes for select
  using (
    teacher_id = (select auth.uid())
    and public.get_my_role() in ('teacher', 'institution_admin', 'super_admin')
  );

drop policy if exists "classes: teacher or admin delete" on public.classes;
create policy "classes: teacher or admin delete"
  on public.classes for delete
  using (
    (
      teacher_id = (select auth.uid())
      and public.get_my_role() in ('teacher', 'institution_admin', 'super_admin')
    )
    or public.get_my_role() = 'super_admin'
    or (
      public.get_my_role() = 'institution_admin'
      and institution_id = public.get_my_institution_id()
    )
  );
