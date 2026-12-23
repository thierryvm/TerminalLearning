-- Migration 054: table privileges limited to what the application uses.
--
-- Supabase grants every privilege on a new table to anon and authenticated by
-- default. RLS filters SELECT, INSERT, UPDATE and DELETE, but not TRUNCATE:
-- the REST API never issues one, so nothing was reachable from the site, and
-- this removes the privilege all the same. Each grant below matches a policy
-- that exists today; an operation without a policy already returned nothing.
--
-- No row is read or changed. SECURITY DEFINER functions and service_role keep
-- their own privileges.
--
-- Rollback: grant the missing operation on the one table concerned, to
-- authenticated only. Never grant all: 028, 044 and 047 closed some of these.

begin;

revoke all on
  public.institutions,
  public.profiles,
  public.classes,
  public.class_enrollments,
  public.progress,
  public.support_tickets,
  public.class_assignments,
  public.class_evaluations,
  public.admin_audit_log,
  public.security_audit_logs
from public, anon, authenticated;

-- Created by migration 013, which production does not have yet.
do $$ begin
  if to_regclass('public.lti_launches') is not null then
    revoke all on public.lti_launches from public, anon, authenticated;
  end if;
end $$;

-- Progress is upserted by the browser, and a learner may erase it.
grant select, insert, update, delete on public.progress to authenticated;
-- Rows are created by handle_new_user() and deleted with the account.
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.institutions to authenticated;
grant select, insert, update, delete on public.classes to authenticated;
-- Joining goes through join_class_by_code() (migration 036).
grant select, delete on public.class_enrollments to authenticated;
-- Same privileges as in 040 and 043.
grant select, insert, update on public.class_assignments to authenticated;
grant select, insert, update, delete on public.class_evaluations to authenticated;
grant select, insert, update, delete on public.support_tickets to authenticated;
-- Written by triggers and functions only (migration 047).
grant select on public.admin_audit_log to authenticated;
-- security_audit_logs (004) and lti_launches (013): service_role only.

-- RLS does not cover these privileges, and no table needs them from the API.
revoke truncate, references, trigger on all tables in schema public
  from public, anon, authenticated;
-- Every table filled by the browser has a uuid or natural key.
revoke all on all sequences in schema public from public, anon, authenticated;

-- A later migration states its own grants (docs/CONVENTIONS.md).
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

commit;
