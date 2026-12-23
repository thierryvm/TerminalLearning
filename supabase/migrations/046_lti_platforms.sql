-- ─── 046: LTI 1.3 platform registry (Espace enseignement, phase 4, lot 1) ────
-- Each school runs its own Moodle, so its issuer is its own URL: the hardcoded
-- issuer allowlist of src/lib/lti/verifyJwt.ts cannot work. A platform is now
-- registered here, by a super_admin (an institution_admin screen comes in lot 4).
--
-- Least privilege (same rule as migration 041): no service_role key on Vercel.
-- The login and launch endpoints read ONE platform through the RPC
-- lti_platform_config, granted to anon, which returns only what the OIDC flow
-- needs (all of it is public by nature: issuer, client_id, URLs, deployments)
-- and only for an enabled platform. The table itself stays closed to anon.
--
-- SSRF: the endpoints fetch auth_login_url (redirect only) and jwks_url (key
-- fetch). Both come from this table, never from the request, and must be
-- https URLs without credentials. Only a super_admin can write them.

-- SSRF guard shared by the URL constraints (same rule as isPublicHttpsUrl in
-- src/lib/lti/verifyJwt.ts). DNS resolving to a private address is the one gap
-- left: only a super_admin writes here; close it before institution admins can.
create or replace function public.lti_public_https_url(u text, allow_query boolean)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select u ~ (case when allow_query
                then '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(/[^\s#@]*)?$'
                else '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(/[^\s#@?]*)?$' end)
     and split_part(split_part(u, '://', 2), '/', 1) !~ '^[0-9.]+$'
     and lower(split_part(split_part(u, '://', 2), '/', 1)) !~ '(^|\.)(localhost|local|internal)$'
$$;

create table if not exists public.lti_platforms (
  id              uuid        primary key default gen_random_uuid(),
  label           text        not null check (char_length(label) between 1 and 120),
  institution_id  uuid        references public.institutions(id) on delete cascade,
  issuer          text        not null,
  client_id       text        not null check (char_length(client_id) between 1 and 255),
  auth_login_url  text        not null,
  jwks_url        text        not null,
  deployment_ids  text[]      not null default '{}',
  enabled         boolean     not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (issuer, client_id),
  -- https, public dotted host name (no IP literal, localhost, .local, .internal),
  -- no port, no userinfo, no fragment, bounded: the URLs the endpoints reach.
  constraint lti_platforms_issuer_https
    check (public.lti_public_https_url(issuer, false) and char_length(issuer) <= 255),
  constraint lti_platforms_auth_url_https
    check (public.lti_public_https_url(auth_login_url, true) and char_length(auth_login_url) <= 500),
  constraint lti_platforms_jwks_url_https
    check (public.lti_public_https_url(jwks_url, true) and char_length(jwks_url) <= 500),
  constraint lti_platforms_deployments_bounded
    check (cardinality(deployment_ids) <= 50
           and array_position(deployment_ids, null) is null
           and array_position(deployment_ids, '') is null)
);

alter table public.lti_platforms enable row level security;

revoke all on public.lti_platforms from anon, authenticated;
grant select, insert, update, delete on public.lti_platforms to authenticated;

create policy "lti_platforms: super_admin all"
  on public.lti_platforms for all
  to authenticated
  using ((select public.get_my_role()) = 'super_admin')
  with check ((select public.get_my_role()) = 'super_admin');

create policy "lti_platforms: institution_admin select own"
  on public.lti_platforms for select
  to authenticated
  using (
    (select public.get_my_role()) = 'institution_admin'
    and institution_id is not null
    and institution_id = (select p.institution_id from public.profiles p where p.id = (select auth.uid()))
  );

create or replace function public.lti_platforms_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists lti_platforms_touch on public.lti_platforms;
create trigger lti_platforms_touch
  before update on public.lti_platforms
  for each row execute function public.lti_platforms_touch();

-- ── What the OIDC endpoints may read, for one enabled platform ────────────────
-- p_client_id may be null: LTI 1.3 lets the login request omit client_id. The
-- platform is then found only if exactly ONE enabled registration has this
-- issuer (never a guess between two).
create or replace function public.lti_platform_config(p_issuer text, p_client_id text default null)
returns table (
  id             uuid,
  issuer         text,
  client_id      text,
  auth_login_url text,
  jwks_url       text,
  deployment_ids text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if p_issuer is null or char_length(p_issuer) > 255
     or (p_client_id is not null and char_length(p_client_id) > 255) then
    return;
  end if;

  if p_client_id is null then
    select count(*) into n
      from public.lti_platforms lp
     where lp.issuer = p_issuer and lp.enabled;
    if n <> 1 then
      return;
    end if;
  end if;

  return query
    select lp.id, lp.issuer, lp.client_id, lp.auth_login_url, lp.jwks_url, lp.deployment_ids
      from public.lti_platforms lp
     where lp.issuer = p_issuer
       and lp.enabled
       and (p_client_id is null or lp.client_id = p_client_id)
     limit 1;
end;
$$;

revoke all on function public.lti_platform_config(text, text) from public;
grant execute on function public.lti_platform_config(text, text) to anon, authenticated;

comment on table public.lti_platforms is
  'LTI 1.3 platforms (one per school Moodle). Written by super_admin only; read by the OIDC endpoints through lti_platform_config (enabled rows only). See docs/adr/ADR-011.';
