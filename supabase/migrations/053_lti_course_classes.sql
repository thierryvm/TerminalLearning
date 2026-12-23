-- Migration 053 — LTI 1.3 (Moodle), lot 2b: a Moodle course linked to a class (ADR-011).
--
-- A teacher launches the activity from their Moodle course once and picks
-- one of their Terminal Learning classes: the course is linked to it. Every
-- student who then launches from that course (and links their account) is
-- enrolled in the class, without an invitation code.
--
--   * lti_course_classes: (platform, Moodle context id) -> class. Nobody reads
--     or writes it directly; the RPCs below decide.
--   * lti_course_grants: what the last verified launch of a user proved about
--     a course (role, context id), for 30 minutes. The course title is not
--     carried (the ticket travels in a URL fragment: no names, no titles). Written only by
--     link_lti_account, which has verified the ticket; the teacher's class
--     choice (link_lti_course) needs it, so a course id alone proves nothing.
--   * link_lti_account (052) becomes lti_link_account_core, closed to clients;
--     a new link_lti_account calls it, then records the grant and enrols a
--     learner in the linked class. Same arguments, same result: the API and
--     the page need no change for the link itself.
-- Not applied in production while LTI is off: goes with 046, 050, 052 at go-live.

create table if not exists public.lti_course_classes (
  platform_id uuid        not null references public.lti_platforms(id) on delete cascade,
  context_id  text        not null check (char_length(context_id) between 1 and 255),
  class_id    uuid        not null references public.classes(id) on delete cascade,
  linked_by   uuid        references auth.users(id) on delete set null,
  linked_at   timestamptz not null default now(),
  primary key (platform_id, context_id)
);
create index if not exists lti_course_classes_class_idx on public.lti_course_classes(class_id);
alter table public.lti_course_classes enable row level security;
revoke all on public.lti_course_classes from public, anon, authenticated;

create table if not exists public.lti_course_grants (
  user_id       uuid        not null references auth.users(id) on delete cascade,
  platform_id   uuid        not null references public.lti_platforms(id) on delete cascade,
  context_id    text        not null check (char_length(context_id) between 1 and 255),
  course_role   text        not null check (course_role in ('instructor', 'learner')),
  expires_at    timestamptz not null,
  primary key (user_id)
);
alter table public.lti_course_grants enable row level security;
revoke all on public.lti_course_grants from public, anon, authenticated;

-- Who the course already enrolled once. A student whom the teacher removed
-- (or who left) is not put back by the next launch: they rejoin by code.
create table if not exists public.lti_course_enrolments (
  platform_id uuid        not null references public.lti_platforms(id) on delete cascade,
  context_id  text        not null,
  user_id     uuid        not null references auth.users(id) on delete cascade,
  class_id    uuid        not null references public.classes(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  primary key (platform_id, context_id, user_id, class_id)
);
alter table public.lti_course_enrolments enable row level security;
revoke all on public.lti_course_enrolments from public, anon, authenticated;

-- Unlinking a Moodle account also drops what its launches proved.
create or replace function public.lti_drop_course_grant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.lti_course_grants g where g.user_id = old.user_id and g.platform_id = old.platform_id;
  return old;
end $$;
revoke execute on function public.lti_drop_course_grant() from public, anon, authenticated;
drop trigger if exists lti_account_links_drop_grant on public.lti_account_links;
create trigger lti_account_links_drop_grant after delete on public.lti_account_links
  for each row execute function public.lti_drop_course_grant();

do $$ begin
  if to_regprocedure('public.lti_link_account_core(text, text, boolean)') is null then
    alter function public.link_lti_account(text, text, boolean) rename to lti_link_account_core;
  end if;
end $$;
comment on function public.lti_link_account_core(text, text, boolean) is
  'ADR-011 — verifies a launch ticket and links the caller (052). Closed to clients: called by link_lti_account.';
revoke execute on function public.lti_link_account_core(text, text, boolean) from public, anon, authenticated;

create or replace function public.link_lti_account(p_ticket text, p_bind text, p_take_over boolean default false)
returns table (platform_label text, course_role text, context_id text, already_linked boolean, taken_over boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  r       record;
  payload text := split_part(p_ticket, '.', 1);
  plat_id uuid;
  cls     uuid;
begin
  -- Verifies everything (signature, expiry, browser, single use) or raises.
  select * into r from public.lti_link_account_core(p_ticket, p_bind, p_take_over);

  -- The ticket is ours and valid: read what it says about the course.
  plat_id := (convert_from(decode(
    rpad(translate(payload, '-_', '+/'), ((char_length(payload) + 3) / 4) * 4, '='),
    'base64'), 'UTF8')::jsonb ->> 'p')::uuid;

  delete from public.lti_course_grants g where g.expires_at < now();
  if r.context_id is not null and char_length(r.context_id) between 1 and 255 then
    insert into public.lti_course_grants (user_id, platform_id, context_id, course_role, expires_at)
      values (auth.uid(), plat_id, r.context_id, r.course_role, now() + interval '30 minutes')
      on conflict (user_id) do update
        set platform_id = excluded.platform_id, context_id = excluded.context_id,
            course_role = excluded.course_role,
            expires_at = excluded.expires_at;

    -- A student learner of a linked course joins its class (if still open),
    -- once: a removal by the teacher sticks.
    if r.course_role = 'learner'
       and (select p.role from public.profiles p where p.id = auth.uid()) = 'student' then
      select cc.class_id into cls
        from public.lti_course_classes cc
        join public.classes c on c.id = cc.class_id
       where cc.platform_id = plat_id and cc.context_id = r.context_id
         and c.archived_at is null;
      if cls is not null then
        insert into public.lti_course_enrolments (platform_id, context_id, user_id, class_id)
          values (plat_id, r.context_id, auth.uid(), cls)
          on conflict do nothing;
        if found then
          insert into public.class_enrollments (class_id, student_id)
            values (cls, auth.uid())
            on conflict do nothing;
        end if;
      end if;
    end if;
  else
    delete from public.lti_course_grants g where g.user_id = auth.uid();
  end if;

  return query select r.platform_label, r.course_role, r.context_id, r.already_linked, r.taken_over;
end;
$$;

revoke execute on function public.link_lti_account(text, text, boolean) from public, anon;
grant execute on function public.link_lti_account(text, text, boolean) to authenticated;

-- What the caller's last launch says about its course, for the /app/lti page.
-- state: 'linked' (the course is linked to a class the caller owns or is enrolled in),
-- 'unlinked' (instructor with a teacher account: can pick a class), 'not_a_teacher'
-- (instructor whose account is not an approved teacher), 'elsewhere' (instructor: linked
-- to another teacher's class, name not shown), 'not_linked_yet' (learner: not linked
-- yet), 'not_member' (learner: linked to a class they are not, or no longer, in).
create or replace function public.get_my_lti_course()
returns table (platform_label text, course_role text, state text, class_id uuid, class_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  g     public.lti_course_grants%rowtype;
  c     public.classes%rowtype;
  label text;
begin
  select * into g from public.lti_course_grants
   where user_id = auth.uid() and expires_at > now();
  if not found then
    return;
  end if;
  select p.label into label from public.lti_platforms p where p.id = g.platform_id;
  select cl.* into c
    from public.lti_course_classes cc
    join public.classes cl on cl.id = cc.class_id
   where cc.platform_id = g.platform_id and cc.context_id = g.context_id;
  if not found or c.archived_at is not null then
    return query select label, g.course_role,
      case when g.course_role = 'learner' then 'not_linked_yet'
           when (select p.role from public.profiles p where p.id = auth.uid()) = 'teacher' then 'unlinked'
           else 'not_a_teacher' end, null::uuid, null::text;
  elsif c.teacher_id = auth.uid()
     or exists (select 1 from public.class_enrollments e where e.class_id = c.id and e.student_id = auth.uid()) then
    return query select label, g.course_role, 'linked', c.id, c.name;
  else
    return query select label, g.course_role,
      case when g.course_role = 'learner' then 'not_member' else 'elsewhere' end, null::uuid, null::text;
  end if;
end;
$$;

revoke execute on function public.get_my_lti_course() from public, anon;
grant execute on function public.get_my_lti_course() to authenticated;

-- The teacher links the course of their last launch to one of their open classes.
-- A course linked to an archived class, or to another of the caller's classes, moves;
-- one linked to another teacher's open class is refused.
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

  insert into public.lti_course_classes (platform_id, context_id, class_id, linked_by)
    values (g.platform_id, g.context_id, c.id, caller)
    on conflict (platform_id, context_id) do update
      set class_id = excluded.class_id, linked_by = excluded.linked_by, linked_at = now();

  return query select c.id, c.name;
end;
$$;

revoke execute on function public.link_lti_course(uuid) from public, anon;
grant execute on function public.link_lti_course(uuid) to authenticated;

comment on function public.link_lti_account(text, text, boolean) is
  'ADR-011 — verifies the launch ticket (lti_link_account_core), records what it proves about the course for 30 min, and enrols a learner in the class the course is linked to.';
comment on function public.link_lti_course(uuid) is
  'ADR-011 — the teacher links the Moodle course of their last verified launch to one of their open classes.';
