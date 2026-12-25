-- ─── 062: Account names that a school can rely on ───────────────────────────
--
-- From the audit of the school screens, 25 December 2026:
--
--   • The name chosen on the Profile page stayed in auth.users: teachers and
--     schools read public.profiles, where an email account had no name at all.
--     profiles.display_name now follows the name the person chose. The names sent
--     by Google and GitHub stay where they were (profiles.username).
--   • profiles.username was unique, but handle_new_user() fills it with the name
--     Google sends: a second person with the same name could not sign up.
--   • Both names can be written through the API: invisible and right-to-left
--     characters, which let one name imitate another, are removed.
--   • name_institution_admin() resolved the address again after the preview: it
--     now needs the id of the account that was looked at. It refuses an account
--     that opens with a password and with another service: the password may
--     belong to whoever created the account under someone else's address.
--
-- Rollback: drop the two triggers and functions created here and recreate
-- name_institution_admin(uuid, text) of 060. The unique constraint on username
-- can only come back once no two accounts share a name.

begin;
set local lock_timeout = '3s';

-- ─── 1. Two people may have the same name ───────────────────────────────────
alter table public.profiles drop constraint if exists profiles_username_key;

-- ─── 2. What a name may contain ─────────────────────────────────────────────
create or replace function public.clean_person_name(p_name text)
returns text
language sql
immutable
set search_path = public
as $$
  select nullif(btrim(left(btrim(regexp_replace(
    regexp_replace(p_name, '[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u2028-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\U000E0000-\U000E0FFF]', '', 'g'),
    '[[:space:][:cntrl:]]+', ' ', 'g')), 80)), '')
$$;
revoke execute on function public.clean_person_name(text) from public, anon, authenticated;

create or replace function public.clean_profile_names()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.display_name := public.clean_person_name(new.display_name);
  new.username := public.clean_person_name(new.username);
  return new;
end;
$$;
revoke execute on function public.clean_profile_names() from public, anon, authenticated;

drop trigger if exists clean_profile_names_trigger on public.profiles;
create trigger clean_profile_names_trigger
  before insert or update of display_name, username on public.profiles
  for each row execute function public.clean_profile_names();

-- ─── 3. The name of the account reaches the profile ─────────────────────────
-- A name must never stop a sign-up or a sign-in: an error is only reported.
create or replace function public.sync_account_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set display_name = new.raw_user_meta_data->>'chosen_name' where id = new.id;
  return new;
exception when others then
  raise warning 'sync_account_name: %', sqlstate;
  return new;
end;
$$;
revoke execute on function public.sync_account_name() from public, anon, authenticated;

drop trigger if exists on_auth_user_renamed on auth.users;
create trigger on_auth_user_renamed
  after update of raw_user_meta_data on auth.users
  for each row
  when (new.raw_user_meta_data->>'chosen_name' is distinct from old.raw_user_meta_data->>'chosen_name')
  execute function public.sync_account_name();

-- Until now the Profile page wrote `full_name`. Where email is the only way to
-- sign in, that name can only come from the person.
update public.profiles p
   set display_name = u.raw_user_meta_data->>'full_name'
  from auth.users u
 where u.id = p.id
   and p.display_name is null
   and u.raw_app_meta_data->'providers' = '["email"]'::jsonb
   and u.raw_user_meta_data->>'full_name' is not null;
update public.profiles set username = username where username is distinct from public.clean_person_name(username);

-- ─── 4. The account named is the account looked at ──────────────────────────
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
      'id', p.id,
      'name', coalesce(p.display_name, p.username),
      'email', u.email,
      'role', p.role,
      'account_created_at', u.created_at,
      'providers', coalesce(u.raw_app_meta_data->'providers', '[]'::jsonb))
      from auth.users u join public.profiles p on p.id = u.id
     where u.id = target);
end;
$$;

drop function if exists public.name_institution_admin(uuid, text);
create or replace function public.name_institution_admin(p_institution_id uuid, p_email text, p_account_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid := public.institution_admin_candidate(p_institution_id, p_email);
  target_role text;
begin
  if p_account_id is distinct from target then
    raise exception 'NOT_FOUND: another account has this address now' using errcode = '02000';
  end if;
  if exists (select 1 from auth.users u
              where u.id = target
                and u.raw_app_meta_data->'providers' ? 'email'
                and jsonb_array_length(u.raw_app_meta_data->'providers') > 1) then
    raise exception 'INVALID_STATE: a password next to another way to sign in' using errcode = '22023';
  end if;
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
revoke execute on function public.name_institution_admin(uuid, text, uuid) from public, anon;
grant execute on function public.name_institution_admin(uuid, text, uuid) to authenticated;

commit;
