-- ─── 060: A school that manages its own teachers ───────────────────────────
--
-- ## Why
--
-- Since 025 an institution_admin can approve the teachers of their school, but
-- nothing in the app created a school, named its admin, or let a teacher ask to
-- join it: institution_id was set by hand in the database.
--
-- ## Who may do what
--
--   • super_admin (once the school is checked in writing, see
--     docs/lti-install.md): create a school, name its admin by the email of an
--     existing confirmed account, revoke an admin, delete an empty school.
--   • institution_admin: read the staff code of their school, renew it, see the
--     requests and the teachers of their school, remove a teacher, hand a class
--     left without a teacher to another one. Approving and declining stay
--     approve_teacher (027) and decline_teacher_request (038).
--   • student or pending_teacher: ask for the teacher space with the staff code.
--     The code never gives a role: it only sends the request to the right admin.
--   • teacher without a school: join one with its staff code. No review: someone
--     already approved them, joining opens no student's data, and the admin sees
--     them in the list and can remove them.
--
-- ## Who leaves a school loses its classes, for good
--
-- Every right on a class reads "teacher_id = me and I teach". A person removed
-- by school A then approved by school B would teach again, and get back the
-- students of A. So the class stays with the school, without a teacher, archived
-- (section 3): one trigger covers the functions below, a hand-made PATCH and the
-- SQL editor, another the deletion of the teacher's account. The Moodle courses
-- of the school go the same way. A class created outside any school stays with
-- its teacher.
--
-- Every function checks the caller itself, takes nothing from the client but the
-- arguments listed, and writes to admin_audit_log.
--
-- ## Privacy
--
-- The admin of a school sees the email of a person who asks to join that school,
-- only while the request waits: a display name alone proves nothing. The form
-- says so before sending, and /privacy too.
--
-- ## Rollback
--
-- drop the functions, the triggers and the table created here; recreate the
-- policies of institutions (005, 011) and its grants (054), pin_class_ownership
-- of 038, prevent_role_escalation of 047, link_lti_course of 053, the foreign key
-- class_evaluations.teacher_id (043, cascade) and the trigger of 048. classes.teacher_id can
-- be NOT NULL again only once every class has a teacher.

begin;
-- Fail rather than hold up every read of profiles behind this migration.
set local lock_timeout = '3s';

-- ─── 1. Staff codes ─────────────────────────────────────────────────────────
-- In their own table: every member of a school can read its `institutions` row.
create table public.institution_staff_codes (
  institution_id uuid        primary key references public.institutions(id) on delete cascade,
  code           text        not null unique check (code ~ '^EC[0-9A-F]{12}$'),
  created_at     timestamptz not null default now()
);
alter table public.institution_staff_codes enable row level security;
revoke all on public.institution_staff_codes from public, anon, authenticated;
-- No policy and no grant: only the functions below read or write it.

create or replace function public.new_staff_code()
returns text
language sql volatile
set search_path = ''
as $$
  -- 48 random bits, and a code only ever creates a request a person reviews.
  select 'EC' || upper(encode(extensions.gen_random_bytes(6), 'hex'))
$$;
revoke execute on function public.new_staff_code() from public, anon, authenticated;

insert into public.institution_staff_codes (institution_id, code)
select id, public.new_staff_code() from public.institutions;

-- ─── 2. Existing rules made narrower ────────────────────────────────────────
-- The name of a school is what its admin was verified under: a school admin
-- could rename theirs (005). Nothing in the app used it.
drop policy if exists "institutions: admin update" on public.institutions;
create policy "institutions: super_admin update"
  on public.institutions for update
  using (public.get_my_role() = 'super_admin')
  with check (public.get_my_role() = 'super_admin');
-- Schools are written by the audited functions below only: a direct DELETE
-- cascaded to the Moodle of a school in use. A member reads its name, not who
-- runs it.
drop policy if exists "institutions: select by role" on public.institutions;
drop policy if exists "institutions: users see own institution" on public.institutions;
create policy "institutions: users see own institution"
  on public.institutions for select
  using (public.get_my_role() = 'super_admin' or id = public.get_my_institution_id());
revoke select, insert, update, delete on public.institutions from authenticated;
grant select (id, name, created_at) on public.institutions to authenticated;

-- 048 keeps a school admin's direct PATCH to the role column. It must not undo
-- what remove_institution_teacher() writes: fire on API statements only (a
-- SECURITY DEFINER function runs its statements as its owner).
drop trigger if exists a_limit_admin_profile_update on public.profiles;
create trigger a_limit_admin_profile_update
  before update on public.profiles
  for each row
  when (current_user in ('authenticated', 'anon'))
  execute function public.limit_admin_profile_update();

-- actor_id was NOT NULL with ON DELETE SET NULL: a person with one audit row
-- could not delete their account. The row stays, without the person.
alter table public.admin_audit_log alter column actor_id drop not null;

-- Same body as 047, minus one move: a school admin can no longer send a teacher
-- back to pending_teacher, which showed them the address of a person already
-- approved (get_my_institution_staff).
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
     and old.role in ('teacher', 'pending_teacher')
     and new.role in ('teacher', 'student')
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

-- ─── 3. Leaving a school ────────────────────────────────────────────────────
alter table public.classes alter column teacher_id drop not null;

-- Same body as 038, plus the two moves of a class whose teacher left.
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
    -- Locked: a teacher removed at the same moment must not keep a class there.
    select p.institution_id into new.institution_id
      from public.profiles p
     where p.id = (select auth.uid()) and p.role in ('teacher', 'institution_admin')
       for share;
    if not found then
      raise exception 'only a teacher can create a class' using errcode = '42501';
    end if;
    return new;
  end if;

  -- leave_school(): the school keeps the class of a teacher who is gone.
  if new.teacher_id is null and old.teacher_id is not null
     and new.institution_id is not distinct from old.institution_id
     and new.invitation_code = old.invitation_code
     and not exists (
       select 1 from public.profiles p
        where p.id = old.teacher_id
          and p.role in ('teacher', 'institution_admin')
          and p.institution_id is not distinct from old.institution_id
     ) then
    return new;
  end if;

  -- assign_institution_class(): and its admin hands it to another teacher.
  if old.teacher_id is null and new.teacher_id is not null
     and new.institution_id is not distinct from old.institution_id
     and public.get_my_role() = 'institution_admin'
     and old.institution_id = public.get_my_institution_id()
     and exists (
       select 1 from public.profiles p
        where p.id = new.teacher_id
          and p.role = 'teacher'
          and p.institution_id = old.institution_id
     ) then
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

create or replace function public.leave_school()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  kept integer;
begin
  -- The classes stay with the school. A super_admin keeps theirs.
  update public.classes c
     set teacher_id = null, archived_at = coalesce(c.archived_at, now())
   where c.teacher_id = new.id
     and c.institution_id is not null
     and (new.role in ('student', 'pending_teacher')
          or (new.role in ('teacher', 'institution_admin')
              and c.institution_id is distinct from new.institution_id));
  get diagnostics kept = row_count;

  if old.institution_id is not null
     and (new.role = 'student' or new.institution_id is distinct from old.institution_id) then
    -- Nor do they carry the Moodle courses of the school away: the proof of their
    -- last launch, and a course they linked to a class of their own.
    delete from public.lti_course_grants g where g.user_id = new.id;
    delete from public.lti_course_classes cc
     using public.classes c
     where c.id = cc.class_id and c.teacher_id = new.id and c.institution_id is null
       and exists (select 1 from public.lti_platforms p
                    where p.id = cc.platform_id
                      and (p.institution_id is null or p.institution_id = old.institution_id));
    if old.role in ('teacher', 'institution_admin') then
      -- They knew the staff code: without a new one, an independent approval would
      -- let them back in unseen.
      update public.institution_staff_codes
         set code = public.new_staff_code(), created_at = now()
       where institution_id = old.institution_id;
      insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
      values ((select auth.uid()), 'left_institution', 'user', new.id, jsonb_build_object(
        'institution_id', old.institution_id,
        'new_institution_id', case when new.role <> 'student' then new.institution_id end,
        'new_role', new.role, 'classes_kept', kept));
    end if;
  end if;

  -- Declined, withdrawn, removed or revoked: a student again, and the school no
  -- longer sees their profile.
  if new.role = 'student' and new.institution_id is not null then
    update public.profiles set institution_id = null where id = new.id;
  end if;
  return null;
end;
$$;
revoke execute on function public.leave_school() from public, anon, authenticated;

drop trigger if exists z_leave_school on public.profiles;
create trigger z_leave_school
  after update on public.profiles
  for each row
  -- Any change of role: a detour through super_admin must not keep the classes.
  when (old.role is distinct from new.role
        or (old.role <> 'student' and old.institution_id is distinct from new.institution_id))
  execute function public.leave_school();

-- An account deleted took the classes of the school with it (005, cascade), and
-- the evaluations its owner wrote in a class handed to someone else (043).
-- Accounts are deleted on request, from the dashboard. A function that lets people
-- do it themselves would run with their JWT, which guard_class_evaluation and
-- pin_class_ownership refuse.
create or replace function public.keep_school_classes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.classes
     set teacher_id = null, archived_at = coalesce(archived_at, now())
   where teacher_id = old.id and institution_id is not null;
  return old;
end;
$$;
revoke execute on function public.keep_school_classes() from public, anon, authenticated;

drop trigger if exists a_keep_school_classes on public.profiles;
create trigger a_keep_school_classes
  before delete on public.profiles
  for each row execute function public.keep_school_classes();

alter table public.class_evaluations
  alter column teacher_id drop not null,
  drop constraint class_evaluations_teacher_id_fkey,
  add constraint class_evaluations_teacher_id_fkey
    foreign key (teacher_id) references public.profiles(id) on delete set null;

-- Same body as 053, plus the check on the school of the course.
create or replace function public.link_lti_course(p_class_id uuid)
returns table (class_id uuid, class_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  g      public.lti_course_grants%rowtype;
  c      public.classes%rowtype;
  holder uuid;
begin
  if caller is null then
    raise exception 'lti: signed_out' using errcode = '42501';
  end if;
  select * into g from public.lti_course_grants
   where user_id = caller and expires_at > now()
   for update;
  if not found or g.course_role <> 'instructor' then
    raise exception 'lti: no_course_launch' using errcode = '42501';
  end if;
  if (select p.role from public.profiles p where p.id = caller) is distinct from 'teacher' then
    raise exception 'lti: not_a_teacher' using errcode = '42501';
  end if;
  select * into c from public.classes cl
   where cl.id = p_class_id and cl.teacher_id = caller and cl.archived_at is null;
  if not found then
    raise exception 'lti: not_your_class' using errcode = '42501';
  end if;

  -- One decision at a time per course (two instructors clicking together).
  perform pg_advisory_xact_lock(hashtextextended(g.platform_id::text || '|' || g.context_id, 53));
  select cl.teacher_id into holder
    from public.lti_course_classes cc
    join public.classes cl on cl.id = cc.class_id
   where cc.platform_id = g.platform_id and cc.context_id = g.context_id
     and cl.archived_at is null;
  if holder is not null and holder <> caller then
    raise exception 'lti: course_linked_elsewhere' using errcode = '42501';
  end if;

  -- A course of a school does not go to a class outside it (060), even once the
  -- class it was linked to is archived.
  if exists (
       select 1 from public.lti_platforms p
        where p.id = g.platform_id
          and p.institution_id is not null and p.institution_id is distinct from c.institution_id)
     or exists (
       select 1 from public.lti_course_classes cc
         join public.classes cl on cl.id = cc.class_id
        where cc.platform_id = g.platform_id and cc.context_id = g.context_id
          and cl.institution_id is not null and cl.institution_id is distinct from c.institution_id) then
    raise exception 'lti: course_of_another_school' using errcode = '42501';
  end if;

  insert into public.lti_course_classes (platform_id, context_id, class_id, linked_by)
    values (g.platform_id, g.context_id, c.id, caller)
    on conflict (platform_id, context_id) do update
      set class_id = excluded.class_id, linked_by = excluded.linked_by, linked_at = now();

  return query select c.id, c.name;
end;
$$;
revoke execute on function public.link_lti_course(uuid) from public, anon;
grant execute on function public.link_lti_course(uuid) to authenticated;

-- Classes already in that state.
update public.classes c
   set teacher_id = null, archived_at = coalesce(c.archived_at, now())
  from public.profiles p
 where p.id = c.teacher_id
   and c.institution_id is not null
   and (p.role in ('student', 'pending_teacher')
        or (p.role in ('teacher', 'institution_admin')
            and c.institution_id is distinct from p.institution_id));

-- ─── 4. super_admin: schools and their admins ───────────────────────────────
create or replace function public.assert_super_admin()
returns void
language plpgsql stable security definer
set search_path = public
as $$
begin
  if public.get_my_role() is distinct from 'super_admin' then
    raise exception 'PERMISSION_DENIED: super_admin role required' using errcode = '42501';
  end if;
end;
$$;
revoke execute on function public.assert_super_admin() from public, anon, authenticated;

create or replace function public.create_institution(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  clean text := btrim(regexp_replace(
    regexp_replace(coalesce(p_name, ''), '[\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]', '', 'g'),
    '[[:cntrl:][:space:]]+', ' ', 'g'));
  new_id uuid;
begin
  perform public.assert_super_admin();
  if char_length(clean) not between 2 and 120 then
    raise exception 'INVALID_NAME: 2 to 120 characters' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('create_institution'));
  if exists (select 1 from public.institutions where lower(name) = lower(clean)) then
    raise exception 'DUPLICATE_NAME: a school already has this name' using errcode = '23505';
  end if;
  insert into public.institutions (name) values (clean) returning id into new_id;
  insert into public.institution_staff_codes (institution_id, code) values (new_id, public.new_staff_code());
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'create_institution', 'institution', new_id, jsonb_build_object('name', clean));
  return new_id;
end;
$$;

-- The account an address belongs to, checked and locked: shared by the two
-- functions below.
create or replace function public.institution_admin_candidate(p_institution_id uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
  target_role text;
  target_institution uuid;
begin
  perform public.assert_super_admin();
  if not exists (select 1 from public.institutions where id = p_institution_id) then
    raise exception 'SCHOOL_NOT_FOUND: no such school' using errcode = '02000';
  end if;
  -- A confirmed address only: the account must belong to whoever reads it.
  select u.id into target
    from auth.users u
   where lower(u.email) = lower(btrim(coalesce(p_email, '')))
     and u.email_confirmed_at is not null
   order by u.created_at
   limit 1;
  if target is null then
    raise exception 'NOT_FOUND: no confirmed account with this address' using errcode = '02000';
  end if;
  select role, institution_id into target_role, target_institution
    from public.profiles where id = target for no key update;
  if target_role is null or target_role not in ('student', 'pending_teacher', 'teacher') then
    raise exception 'INVALID_STATE: this account already has an administrator role' using errcode = '22023';
  end if;
  if target_role <> 'student' and target_institution is not null and target_institution <> p_institution_id then
    raise exception 'OTHER_INSTITUTION: this account belongs to another school' using errcode = '22023';
  end if;
  return target;
end;
$$;
revoke execute on function public.institution_admin_candidate(uuid, text) from public, anon, authenticated;

-- What to compare with the person's answers before naming them: an address can be
-- confirmed on an account that someone else created (docs/lti-install.md).
create or replace function public.preview_institution_admin(p_institution_id uuid, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid := public.institution_admin_candidate(p_institution_id, p_email);
begin
  return (
    select jsonb_build_object(
      'name', coalesce(p.display_name, p.username),
      'email', u.email,
      'role', p.role,
      'account_created_at', u.created_at,
      'providers', coalesce(u.raw_app_meta_data->'providers', '[]'::jsonb))
      from auth.users u join public.profiles p on p.id = u.id
     where u.id = target);
end;
$$;

create or replace function public.name_institution_admin(p_institution_id uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid := public.institution_admin_candidate(p_institution_id, p_email);
  target_role text;
begin
  select role into target_role from public.profiles where id = target;
  update public.profiles
     set role = 'institution_admin', institution_id = p_institution_id
   where id = target;
  update public.institutions set admin_id = target where id = p_institution_id and admin_id is null;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'name_institution_admin', 'user', target,
          jsonb_build_object('institution_id', p_institution_id, 'previous_role', target_role));
  return target;
end;
$$;

create or replace function public.revoke_institution_admin(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  inst uuid;
begin
  perform public.assert_super_admin();
  select institution_id into inst
    from public.profiles
   where id = p_user_id and role = 'institution_admin'
   for no key update;
  if not found then
    raise exception 'INVALID_STATE: not a school administrator' using errcode = '22023';
  end if;
  update public.profiles set role = 'student', institution_id = null where id = p_user_id;
  update public.institutions
     set admin_id = (select p.id from public.profiles p
                      where p.institution_id = inst and p.role = 'institution_admin'
                      order by p.created_at limit 1)
   where id = inst and admin_id = p_user_id;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'revoke_institution_admin', 'user', p_user_id, jsonb_build_object('institution_id', inst));
end;
$$;

create or replace function public.delete_institution(p_institution_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  school_name text;
begin
  perform public.assert_super_admin();
  select name into school_name from public.institutions where id = p_institution_id for update;
  if not found then
    raise exception 'NOT_FOUND: school' using errcode = '02000';
  end if;
  -- lti_platforms cascades from here (046): never delete a school in use.
  if exists (select 1 from public.profiles where institution_id = p_institution_id)
     or exists (select 1 from public.classes where institution_id = p_institution_id)
     or exists (select 1 from public.lti_platforms where institution_id = p_institution_id) then
    raise exception 'IN_USE: members, classes or a Moodle are still linked' using errcode = '22023';
  end if;
  delete from public.institutions where id = p_institution_id;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'delete_institution', 'institution', p_institution_id, jsonb_build_object('name', school_name));
end;
$$;

create or replace function public.list_institutions()
returns jsonb
language plpgsql stable
security definer
set search_path = public
as $$
begin
  perform public.assert_super_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', i.id,
      'name', i.name,
      'created_at', i.created_at,
      'teachers', (select count(*) from public.profiles p where p.institution_id = i.id and p.role = 'teacher'),
      'pending', (select count(*) from public.profiles p where p.institution_id = i.id and p.role = 'pending_teacher'),
      'admins', coalesce((
        select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(p.display_name, p.username), 'email', u.email, 'account_created_at', u.created_at) order by p.created_at)
          from public.profiles p
          join auth.users u on u.id = p.id
         where p.institution_id = i.id and p.role = 'institution_admin'
      ), '[]'::jsonb)
    ) order by lower(i.name))
    from public.institutions i
  ), '[]'::jsonb);
end;
$$;

-- ─── 5. institution_admin: their own school, never another ──────────────────
create or replace function public.assert_institution_admin()
returns uuid
language plpgsql stable security definer
set search_path = public
as $$
declare
  inst uuid := public.get_my_institution_id();
begin
  if public.get_my_role() is distinct from 'institution_admin' or inst is null then
    raise exception 'PERMISSION_DENIED: institution_admin role required' using errcode = '42501';
  end if;
  return inst;
end;
$$;
revoke execute on function public.assert_institution_admin() from public, anon, authenticated;

create or replace function public.get_my_institution_staff()
returns jsonb
language plpgsql stable
security definer
set search_path = public
as $$
declare
  inst uuid := public.assert_institution_admin();
begin
  return jsonb_build_object(
    'id', inst,
    'name', (select name from public.institutions where id = inst),
    'code', (select code from public.institution_staff_codes where institution_id = inst),
    'pending', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'email', u.email) order by p.role_requested_at)
        from public.profiles p
        join auth.users u on u.id = p.id
       where p.institution_id = inst and p.role = 'pending_teacher'
    ), '[]'::jsonb),
    'teachers', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', p.id,
          'name', coalesce(p.display_name, p.username),
          'classes', (select count(*) from public.classes c where c.teacher_id = p.id and c.institution_id = inst and c.archived_at is null)
        ) order by lower(coalesce(p.display_name, p.username, '')))
        from public.profiles p
       where p.institution_id = inst and p.role = 'teacher'
    ), '[]'::jsonb),
    'classes_without_teacher', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', c.id,
          'name', c.name,
          'students', (select count(*) from public.class_enrollments e where e.class_id = c.id)
        ) order by lower(c.name))
        from public.classes c
       where c.institution_id = inst and c.teacher_id is null
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.renew_staff_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  inst uuid := public.assert_institution_admin();
  fresh text := public.new_staff_code();
begin
  insert into public.institution_staff_codes (institution_id, code) values (inst, fresh)
    on conflict (institution_id) do update set code = excluded.code, created_at = now();
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'renew_staff_code', 'institution', inst, '{}'::jsonb);
  return fresh;
end;
$$;

-- The person becomes a student again and leave_school() does the rest.
create or replace function public.remove_institution_teacher(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  inst uuid := public.assert_institution_admin();
begin
  perform 1 from public.profiles
   where id = p_user_id and institution_id = inst and role = 'teacher'
   for no key update;
  if not found then
    raise exception 'NOT_FOUND: no such teacher in this school' using errcode = '02000';
  end if;
  update public.profiles set role = 'student' where id = p_user_id;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'remove_institution_teacher', 'user', p_user_id, jsonb_build_object('institution_id', inst));
end;
$$;

-- A class left without a teacher goes to another teacher of the school, with a
-- new invitation code: the former teacher knew the old one. It stays archived:
-- its new teacher reopens it, or not (it may be a class of another year).
create or replace function public.assign_institution_class(p_class_id uuid, p_teacher_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  inst uuid := public.assert_institution_admin();
begin
  -- Locked: a teacher removed at the same moment must not receive the class.
  perform 1 from public.profiles
   where id = p_teacher_id and institution_id = inst and role = 'teacher'
   for share;
  if not found then
    raise exception 'NOT_FOUND: no such teacher in this school' using errcode = '02000';
  end if;
  update public.classes
     set teacher_id = p_teacher_id,
         invitation_code = public.generate_invitation_code()
   where id = p_class_id and institution_id = inst and teacher_id is null;
  if not found then
    raise exception 'NOT_FOUND: no such class without a teacher' using errcode = '02000';
  end if;
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'assign_institution_class', 'class', p_class_id,
          jsonb_build_object('institution_id', inst, 'teacher_id', p_teacher_id));
end;
$$;

-- ─── 6. The teacher: ask to join a school with its staff code ───────────────
create or replace function public.join_institution_as_staff(p_code text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  my_role text;
  my_institution uuid;
  inst uuid;
  clean_code text := regexp_replace(upper(coalesce(p_code, '')), '[^0-9A-Z]', '', 'g');
  clean_note text := btrim(regexp_replace(
    regexp_replace(coalesce(p_note, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'),
    '[[:cntrl:][:space:]]+', ' ', 'g'));
begin
  if uid is null then
    raise exception 'must be authenticated' using errcode = '42501';
  end if;
  select role, institution_id into my_role, my_institution
    from public.profiles where id = uid for no key update;
  if my_role is null or my_role not in ('student', 'pending_teacher', 'teacher') then
    raise exception 'INVALID_STATE: this account cannot join a school' using errcode = '22023';
  end if;
  select institution_id into inst from public.institution_staff_codes where code = clean_code;
  if inst is null then
    raise exception 'INVALID_CODE: unknown staff code' using errcode = '02000';
  end if;
  if my_role <> 'student' and my_institution is not null and my_institution <> inst then
    raise exception 'OTHER_INSTITUTION: this account belongs to another school' using errcode = '22023';
  end if;

  if my_role = 'student' then
    if length(clean_note) not between 10 and 300 then
      raise exception 'note must be 10 to 300 characters' using errcode = '22023';
    end if;
    perform set_config('app.in_teacher_request_rpc', 'true', true);
    update public.profiles
       set role = 'pending_teacher', teacher_request_note = clean_note, institution_id = inst
     where id = uid;
    perform set_config('app.in_teacher_request_rpc', 'false', true);
  else
    -- A waiting request goes to this school's admin; an approved teacher joins.
    update public.profiles set institution_id = inst where id = uid;
  end if;

  if my_role = 'teacher' and my_institution is null then
    insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
    values (uid, 'teacher_joined_institution', 'institution', inst, '{}'::jsonb);
  end if;
  return jsonb_build_object(
    'status', case when my_role = 'teacher' then 'joined' else 'requested' end,
    'institution', (select name from public.institutions where id = inst)
  );
end;
$$;

-- ─── 7. Who may call what ───────────────────────────────────────────────────
revoke execute on function
  public.create_institution(text),
  public.preview_institution_admin(uuid, text),
  public.name_institution_admin(uuid, text),
  public.revoke_institution_admin(uuid),
  public.delete_institution(uuid),
  public.list_institutions(),
  public.get_my_institution_staff(),
  public.renew_staff_code(),
  public.remove_institution_teacher(uuid),
  public.assign_institution_class(uuid, uuid),
  public.join_institution_as_staff(text, text)
from public, anon;
grant execute on function
  public.create_institution(text),
  public.preview_institution_admin(uuid, text),
  public.name_institution_admin(uuid, text),
  public.revoke_institution_admin(uuid),
  public.delete_institution(uuid),
  public.list_institutions(),
  public.get_my_institution_staff(),
  public.renew_staff_code(),
  public.remove_institution_teacher(uuid),
  public.assign_institution_class(uuid, uuid),
  public.join_institution_as_staff(text, text)
to authenticated;

commit;
