-- Migration 040 — Espace enseignement, phase 2: a career path given as homework.
--
-- A teacher gives one of the career paths (/parcours/<slug>) to a class, with
-- an optional due date and a short note. The students of the class see it on
-- their profile with their own progress on the path's key lessons; the teacher
-- sees, for each student, how many of those key lessons are done (computed in
-- the browser from get_class_progress, migration 036: no new read of progress).
--
-- Rules, all enforced here:
--   • only the class's teacher, while still a teacher, creates or edits one;
--     a demoted teacher can no longer touch them (same rule as 038);
--   • the institution_admin of the class's school and super_admin may read;
--   • a student never reads the table: get_my_assignments() returns the
--     assignments of the open classes they are enrolled in, and nothing else;
--   • an assignment is closed (archived_at), never deleted: the history stays;
--   • id, class_id, path_slug and created_at never change; a closed
--     assignment does not change at all;
--   • at most one open assignment per path and class, 10 open and 200 in all
--     per class, inserts serialised per class;
--   • nothing is given or edited in a closed class;
--   • a due date lies between yesterday and a year ahead (one day of slack); the note has no
--     control or text-direction characters.
--
-- The path slug is checked for its shape only: the list of paths lives in the
-- front end (src/app/data/careerPaths.ts), which ignores unknown slugs.

create table if not exists public.class_assignments (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes(id) on delete cascade,
  path_slug   text not null check (path_slug ~ '^[a-z0-9-]{1,40}$'),
  due_on      date,
  note        text check (
                note is null
                or (char_length(note) between 1 and 280
                    and note = btrim(note)
                    -- no control or text-direction characters (visual spoofing)
                    and note !~ '[\x01-\x09\x0B-\x1F\x7F\u200E\u200F\u202A-\u202E\u2066-\u2069]')
              ),
  created_at  timestamptz not null default now(),
  archived_at timestamptz
);

create unique index if not exists class_assignments_one_open_per_path
  on public.class_assignments (class_id, path_slug)
  where archived_at is null;

create index if not exists class_assignments_class_idx on public.class_assignments (class_id);

alter table public.class_assignments enable row level security;

-- ─── Read ───────────────────────────────────────────────────────────────────
drop policy if exists "class_assignments: staff select" on public.class_assignments;
create policy "class_assignments: staff select"
  on public.class_assignments for select
  to authenticated
  using (
    exists (
      select 1
        from public.classes c
       where c.id = class_id
         and (
               (c.teacher_id = (select auth.uid()) and public.get_my_role() = 'teacher')
            or (public.get_my_role() = 'institution_admin'
                and c.institution_id is not null
                and c.institution_id = public.get_my_institution_id())
            or public.get_my_role() = 'super_admin'
         )
    )
  );

-- ─── Write: the class's teacher only ────────────────────────────────────────
drop policy if exists "class_assignments: teacher insert" on public.class_assignments;
create policy "class_assignments: teacher insert"
  on public.class_assignments for insert
  to authenticated
  with check (
    archived_at is null
    and public.get_my_role() = 'teacher'
    and exists (
      select 1 from public.classes c
       where c.id = class_id
         and c.teacher_id = (select auth.uid())
         and c.archived_at is null
    )
  );

drop policy if exists "class_assignments: teacher update" on public.class_assignments;
create policy "class_assignments: teacher update"
  on public.class_assignments for update
  to authenticated
  using (
    public.get_my_role() = 'teacher'
    and exists (
      select 1 from public.classes c
       where c.id = class_id and c.teacher_id = (select auth.uid()) and c.archived_at is null
    )
  )
  with check (
    public.get_my_role() = 'teacher'
    and exists (
      select 1 from public.classes c
       where c.id = class_id and c.teacher_id = (select auth.uid())
    )
  );

-- No delete policy: an assignment is closed, not deleted (the class's own
-- deletion still removes them through the foreign key).

revoke all on public.class_assignments from anon;
revoke delete, truncate on public.class_assignments from authenticated;
grant select, insert, update on public.class_assignments to authenticated;

-- ─── Guard: what may change, and limits ─────────────────────────────────────
create or replace function public.guard_class_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  open_count  int;
  total_count int;
begin
  if tg_op = 'INSERT' then
    -- This trigger runs before the insert policy and reads past RLS: check
    -- the caller first, so a business error (class full, bad date) never
    -- tells a stranger anything about a class (security audit 15/12/2026).
    if public.get_my_role() is distinct from 'teacher'
       or not exists (
         select 1 from public.classes c
          where c.id = new.class_id
            and c.teacher_id = (select auth.uid())
            and c.archived_at is null
       ) then
      raise exception 'not the teacher of this open class' using errcode = '42501';
    end if;
    -- One insert at a time per class, so two parallel inserts cannot both
    -- pass the limits below.
    perform 1 from public.classes where id = new.class_id for update;
    select count(*) filter (where archived_at is null), count(*)
      into open_count, total_count
      from public.class_assignments
     where class_id = new.class_id;
    if open_count >= 10 then
      raise exception 'too many open assignments in this class' using errcode = '23514';
    end if;
    if total_count >= 200 then
      raise exception 'too many assignments in this class' using errcode = '23514';
    end if;
    new.created_at := now();
    -- archived_at must be null on insert: the insert policy rejects the rest.
  else
    -- A closed assignment is history: nothing in it changes any more.
    if old.archived_at is not null then
      raise exception 'a closed assignment cannot change' using errcode = '42501';
    end if;
    if new.id is distinct from old.id
       or new.class_id is distinct from old.class_id
       or new.path_slug is distinct from old.path_slug
       or new.created_at is distinct from old.created_at then
      raise exception 'id, class, path and creation date of an assignment cannot change' using errcode = '42501';
    end if;
    if new.archived_at is not null then
      new.archived_at := now();
    end if;
  end if;
  -- A due date is set within a sensible window (one day of slack for time
  -- zones); an unchanged date on an old assignment is fine.
  if new.due_on is not null
     and (tg_op = 'INSERT' or new.due_on is distinct from old.due_on)
     and (new.due_on < current_date - 1 or new.due_on > current_date + 366) then
    raise exception 'due date out of range' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_class_assignment() from public, anon, authenticated;

drop trigger if exists class_assignments_guard on public.class_assignments;
create trigger class_assignments_guard
  before insert or update on public.class_assignments
  for each row execute function public.guard_class_assignment();

-- ─── The student's side ─────────────────────────────────────────────────────
create or replace function public.get_my_assignments()
returns table (
  assignment_id uuid,
  class_id      uuid,
  class_name    text,
  path_slug     text,
  due_on        date,
  note          text,
  created_at    timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select a.id, c.id, c.name, a.path_slug, a.due_on, a.note, a.created_at
    from public.class_enrollments e
    join public.classes c on c.id = e.class_id and c.archived_at is null
    join public.class_assignments a on a.class_id = c.id and a.archived_at is null
   where e.student_id = (select auth.uid())
   order by a.due_on nulls last, a.created_at;
$$;

revoke execute on function public.get_my_assignments() from public, anon;
grant execute on function public.get_my_assignments() to authenticated;

comment on table public.class_assignments is
  'Espace enseignement phase 2 — a career path given as homework to a class. Closed (archived_at), never deleted.';
comment on function public.get_my_assignments() is
  'Espace enseignement phase 2 — open assignments of the open classes the caller is enrolled in.';
