-- Migration 043 — Espace enseignement, phase 3, brique 3 bis: the teacher's evaluation.
--
-- One evaluation per student and class: a level on a competency scale
-- (acquired / in progress / not yet acquired, the scale Belgian schools use)
-- and an optional comment. The teacher writes it from the class page, next to
-- the lessons the server verified (migration 042). The student reads their own
-- through get_my_evaluations() (no direct read of the table).
--
-- Rules, all enforced here:
--   • only the class's teacher, while still a teacher and while the class is
--     open, writes, changes or clears one, and only for a student enrolled in
--     that class; a demoted teacher can no longer touch them (same rule as 038/040);
--   • the institution_admin of the class's school and super_admin may read;
--   • teacher_id and updated_at are stamped by the server; class_id and
--     student_id never change;
--   • the comment is 1–500 characters, trimmed, with no control or
--     text-direction characters (visual spoofing), like assignment notes (040).

create table if not exists public.class_evaluations (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes(id) on delete cascade,
  student_id  uuid not null references public.profiles(id) on delete cascade,
  teacher_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  level       text not null check (level in ('acquired', 'in_progress', 'not_acquired')),
  comment     text check (
                comment is null
                or (char_length(comment) between 1 and 500
                    and comment = btrim(comment)
                    and comment !~ '[\x01-\x09\x0B-\x1F\x7F\u200E\u200F\u202A-\u202E\u2066-\u2069]')
              ),
  updated_at  timestamptz not null default now(),
  unique (class_id, student_id),
  -- Leaving the class (the student leaves, the teacher removes them, the
  -- class or the account is deleted) erases the evaluation with the enrolment:
  -- /privacy promises that the name then disappears from the teacher's view.
  foreign key (class_id, student_id) references public.class_enrollments(class_id, student_id) on delete cascade
);

create index if not exists class_evaluations_student_idx on public.class_evaluations (student_id);

alter table public.class_evaluations enable row level security;

-- ─── Read: staff of the class ───────────────────────────────────────────────
drop policy if exists "class_evaluations: staff select" on public.class_evaluations;
create policy "class_evaluations: staff select"
  on public.class_evaluations for select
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

-- ─── Write: the class's teacher, open class, enrolled student ──────────────
drop policy if exists "class_evaluations: teacher insert" on public.class_evaluations;
create policy "class_evaluations: teacher insert"
  on public.class_evaluations for insert
  to authenticated
  with check (
    public.get_my_role() = 'teacher'
    and exists (
      select 1 from public.classes c
       where c.id = class_id and c.teacher_id = (select auth.uid()) and c.archived_at is null
    )
    and exists (
      select 1 from public.class_enrollments e
       where e.class_id = class_evaluations.class_id and e.student_id = class_evaluations.student_id
    )
  );

drop policy if exists "class_evaluations: teacher update" on public.class_evaluations;
create policy "class_evaluations: teacher update"
  on public.class_evaluations for update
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
       where c.id = class_id and c.teacher_id = (select auth.uid()) and c.archived_at is null
    )
  );

drop policy if exists "class_evaluations: teacher delete" on public.class_evaluations;
create policy "class_evaluations: teacher delete"
  on public.class_evaluations for delete
  to authenticated
  using (
    public.get_my_role() = 'teacher'
    and exists (
      select 1 from public.classes c
       where c.id = class_id and c.teacher_id = (select auth.uid()) and c.archived_at is null
    )
  );

revoke all on public.class_evaluations from anon;
revoke truncate on public.class_evaluations from authenticated;
grant select, insert, update, delete on public.class_evaluations to authenticated;

-- ─── Guard: server-stamped fields, fixed identity ──────────────────────────
create or replace function public.guard_class_evaluation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Server context (SQL editor, service role: no JWT): a correction or a
  -- rectification request (GDPR art. 16) must stay possible, as in 036.
  if (select auth.uid()) is null then
    new.updated_at := now();
    return new;
  end if;
  -- Runs before the policies and reads past RLS: check the caller first, so a
  -- business error never tells a stranger anything about a class (as in 040).
  if public.get_my_role() is distinct from 'teacher'
     or not exists (
       select 1 from public.classes c
        where c.id = new.class_id
          and c.teacher_id = (select auth.uid())
          and c.archived_at is null
     ) then
    raise exception 'not the teacher of this open class' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE'
     and (new.id is distinct from old.id
          or new.class_id is distinct from old.class_id
          or new.student_id is distinct from old.student_id) then
    raise exception 'class and student of an evaluation cannot change' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.class_enrollments e
     where e.class_id = new.class_id and e.student_id = new.student_id
  ) then
    raise exception 'student not enrolled in this class' using errcode = '42501';
  end if;
  new.teacher_id := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.guard_class_evaluation() from public, anon, authenticated;

drop trigger if exists class_evaluations_guard on public.class_evaluations;
create trigger class_evaluations_guard
  before insert or update on public.class_evaluations
  for each row execute function public.guard_class_evaluation();

-- ─── The student's side ─────────────────────────────────────────────────────
create or replace function public.get_my_evaluations()
returns table (
  class_id    uuid,
  class_name  text,
  level       text,
  comment     text,
  updated_at  timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select ev.class_id, c.name, ev.level, ev.comment, ev.updated_at
    from public.class_evaluations ev
    join public.classes c on c.id = ev.class_id
    join public.class_enrollments e on e.class_id = ev.class_id and e.student_id = ev.student_id
   where ev.student_id = (select auth.uid())
   order by ev.updated_at desc;
$$;

revoke execute on function public.get_my_evaluations() from public, anon;
grant execute on function public.get_my_evaluations() to authenticated;

comment on table public.class_evaluations is
  'Espace enseignement phase 3 — one evaluation per (class, student): level acquired/in_progress/not_acquired + optional comment. Written by the class teacher only (open class, enrolled student); read by class staff; students read their own via get_my_evaluations().';
