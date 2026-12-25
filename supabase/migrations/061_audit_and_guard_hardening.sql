-- ─── 061: Audit a removed Moodle, and guards that a GUC cannot open ────────
--
-- From the security audits of 25 December 2026:
--
--   • Removing a Moodle (admin panel) cascades to the account links and to the
--     take-over log (052) and left no trace: a trigger writes one audit row with
--     the counts of what went with it.
--   • Two guards trusted a transaction setting alone (progress.verified_at in
--     041, classes.invitation_code in 038). The REST API gives no way to set it,
--     so nothing was reachable; they now also check who runs the statement. A
--     SECURITY DEFINER function runs its statements as its owner, a direct
--     request runs as `authenticated` or `anon`.
--
-- Rollback: drop the two triggers and functions created here, recreate
-- guard_progress_verified() of 041.

begin;
set local lock_timeout = '3s';

create or replace function public.audit_lti_platform_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, metadata)
  values ((select auth.uid()), 'delete_lti_platform', 'lti_platform', old.id,
    jsonb_build_object(
      'label', old.label,
      'issuer', old.issuer,
      'client_id', old.client_id,
      'institution_id', old.institution_id,
      'account_links', (select count(*) from public.lti_account_links l where l.platform_id = old.id),
      'takeovers', (select count(*) from public.lti_link_takeovers t where t.platform_id = old.id)
    ));
  return old;
end;
$$;
revoke execute on function public.audit_lti_platform_delete() from public, anon, authenticated;

drop trigger if exists audit_lti_platform_delete_trigger on public.lti_platforms;
-- BEFORE: the cascades have not run yet, the counts are real.
create trigger audit_lti_platform_delete_trigger
  before delete on public.lti_platforms
  for each row execute function public.audit_lti_platform_delete();

create or replace function public.guard_progress_verified()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if coalesce(current_setting('tl.recording_verified_pass', true), '') = 'on'
     and current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.verified_at := null;
    new.verified_env := null;
  else
    new.verified_at := old.verified_at;
    new.verified_env := old.verified_env;
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_progress_verified() from public, anon, authenticated;

create or replace function public.refuse_direct_invitation_code()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'use regenerate_invitation_code() to change a code' using errcode = '42501';
end;
$$;
revoke execute on function public.refuse_direct_invitation_code() from public, anon, authenticated;

drop trigger if exists refuse_direct_invitation_code_trigger on public.classes;
create trigger refuse_direct_invitation_code_trigger
  before update on public.classes
  for each row
  when (new.invitation_code is distinct from old.invitation_code
        and current_user in ('authenticated', 'anon'))
  execute function public.refuse_direct_invitation_code();

commit;
