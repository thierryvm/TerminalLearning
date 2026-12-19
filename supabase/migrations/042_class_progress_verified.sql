-- 042 — Espace enseignement phase 3, brique 3 (ADR-010).
--
-- The teacher class page shows which completed lessons the SERVER certified
-- (progress.verified_at, written only by record_verified_pass, migration 041).
-- get_class_progress (036) gains two columns: verified_at and verified_env.
-- Authorisation, filters and the rest of the output are unchanged.
--
-- A function's return type cannot be changed in place: drop, then recreate
-- with the same body, grants and comment. No SQL object depends on it (the
-- browser calls it; 040 reuses its rows client-side).
--
-- « Vérifiée » means: a transcript that passes the exercise was sent from this
-- account. It is not proof the student typed it unaided (solutions are public).
-- The UI says so.

begin;

drop function if exists public.get_class_progress(uuid);

create function public.get_class_progress(p_class_id uuid)
returns table (
  student_id    uuid,
  display_name  text,
  enrolled_at   timestamptz,
  lesson_id     text,
  completed_at  timestamptz,
  verified_at   timestamptz,
  verified_env  text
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
           pr.completed_at,
           pr.verified_at,
           pr.verified_env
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
  'Espace enseignement phases 1 et 3 — completed lessons of every student enrolled in a class, with the server verification mark (verified_at, verified_env; migration 041). '
  'Caller must be the class teacher (role teacher), the institution_admin of the class institution, or super_admin; '
  'otherwise 42501. Returns display name + lesson ids + dates only (no email, no role). '
  'One row per (student, completed lesson); a student with no completed lesson appears once with NULL lesson_id.';

commit;
