-- Migration 057: LTI registry hardening before go-live (phase 4, lot 4, ADR-011).
--
--   • auth_login_url and jwks_url must be on the issuer's own host, like the
--     token URL (055): a registry row can no longer send the login redirect or
--     the key fetch to another host, even when written straight through the API.
--   • each deployment id is at most 255 characters (046 bounds the array and refuses empty ids).
--   • unlinking a Moodle account (or deleting the Terminal Learning account,
--     which cascades to the link) also forgets its gradebook lines: nothing is
--     kept that could send a grade for a person who is no longer linked.
-- Every grant is explicit (054).
--
-- Rollback:
--   alter table public.lti_platforms drop constraint if exists lti_platforms_urls_same_host,
--     drop constraint if exists lti_platforms_deployment_ids_length;
--   drop trigger if exists lti_account_links_forget_targets on public.lti_account_links;
--   drop function if exists public.lti_forget_ags_targets();
--   drop function if exists public.lti_ids_bounded(text[]);

alter table public.lti_platforms drop constraint if exists lti_platforms_urls_same_host;
alter table public.lti_platforms
  add constraint lti_platforms_urls_same_host
  check (public.lti_same_host(auth_login_url, issuer) and public.lti_same_host(jwks_url, issuer));

create or replace function public.lti_ids_bounded(ids text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(char_length(x) <= 255), true) from unnest(ids) as x -- empty and null: 046
$$;
revoke all on function public.lti_ids_bounded(text[]) from public, anon;
-- A check constraint runs as the writing role: the super admin writes through the API.
grant execute on function public.lti_ids_bounded(text[]) to authenticated;

alter table public.lti_platforms drop constraint if exists lti_platforms_deployment_ids_length;
alter table public.lti_platforms
  add constraint lti_platforms_deployment_ids_length check (public.lti_ids_bounded(deployment_ids));

create or replace function public.lti_forget_ags_targets()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.lti_ags_targets a
   where a.platform_id = old.platform_id and a.lti_sub = old.lti_sub;
  return old;
end $$;
revoke all on function public.lti_forget_ags_targets() from public, anon, authenticated;

drop trigger if exists lti_account_links_forget_targets on public.lti_account_links;
create trigger lti_account_links_forget_targets
  after delete on public.lti_account_links
  for each row execute function public.lti_forget_ags_targets();
