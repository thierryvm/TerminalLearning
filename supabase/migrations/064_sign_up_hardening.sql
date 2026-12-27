-- ─── 064: Signing up with an address that is not yours leads nowhere ────────
--
-- Anyone can sign up with an address that is not theirs, and choose a password.
-- The day the owner of the address confirms it, that password starts to work.
-- The site asks the owner for a password and saves it over the first one, but in
-- a second request: between the two, or if the page is closed there, whoever
-- signed up could get in.
--
-- 1. The first password is now erased by the statement that confirms the address.
-- GoTrue does the same when a recovery link confirms an account (`ClearUnconfirmedPassword`),
-- not when the sign-up link does.
--
--    An account nobody sent a confirmation email to keeps its password: it was
--    created from the dashboard, or by a migration.
-- 2. The API lets the same stranger give the account a name, which the owner
--    would find on their profile and in the lists of their school. The site asks
--    for none at sign-up: only the answer to the age question is kept.
-- 3. The API also lets anyone ask to move their own account to another address.
--    If the owner of that address followed the email, the account would carry
--    their address and still open with the stranger's password. The site does not
--    offer this change: it is refused. The dashboard can still do it.
--
-- Apply it once the site and the email templates of supabase/email-templates are
-- live: with Supabase's own link, nobody would be asked for the new password.
--
-- Rollback: drop trigger on_auth_user_confirmed on auth.users;
--           drop trigger on_auth_user_signing_up on auth.users;
--           drop trigger on_auth_user_moving on auth.users;
--           drop function public.erase_first_password();
--           drop function public.keep_age_answer_only();
--           drop function public.refuse_address_change();

begin;
set local lock_timeout = '3s';

-- ─── 1. The first password ───────────────────────────────────────────────────
create or replace function public.erase_first_password()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.encrypted_password := null;
  return new;
end;
$$;
revoke execute on function public.erase_first_password() from public, anon, authenticated;

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  before update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null
        and new.email_confirmed_at is not null
        and old.confirmation_sent_at is not null)
  execute function public.erase_first_password();

-- ─── 2. The names given at sign-up ──────────────────────────────────────────
-- Runs before handle_new_user(), which copies the name to the profile, and on
-- updates too: GoTrue writes these fields again right after the insert. Google
-- and GitHub accounts keep their names, which come from Google and GitHub.
create or replace function public.keep_age_answer_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.raw_user_meta_data := (
    select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
      from jsonb_each(coalesce(new.raw_user_meta_data, '{}'::jsonb))
     where key in ('sub', 'email', 'email_verified', 'phone_verified')
        or (key = 'age_confirmed' and value = 'true'::jsonb));
  return new;
end;
$$;
revoke execute on function public.keep_age_answer_only() from public, anon, authenticated;

drop trigger if exists on_auth_user_signing_up on auth.users;
create trigger on_auth_user_signing_up
  before insert or update of raw_user_meta_data on auth.users
  for each row
  when (new.raw_app_meta_data->>'provider' = 'email' and new.email_confirmed_at is null)
  execute function public.keep_age_answer_only();

-- Accounts still waiting for their confirmation.
update auth.users set raw_user_meta_data = raw_user_meta_data
 where raw_app_meta_data->>'provider' = 'email' and email_confirmed_at is null;
update public.profiles p set username = null, display_name = null
  from auth.users u
 where u.id = p.id
   and u.raw_app_meta_data->>'provider' = 'email' and u.email_confirmed_at is null;

-- ─── 3. Moving an account to another address ────────────────────────────────
create or replace function public.refuse_address_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'FORBIDDEN: the address of an account cannot be changed' using errcode = '42501';
end;
$$;
revoke execute on function public.refuse_address_change() from public, anon, authenticated;

drop trigger if exists on_auth_user_moving on auth.users;
create trigger on_auth_user_moving
  before update of email on auth.users
  for each row
  when (new.email is distinct from old.email
        and coalesce(old.email_change, '') <> ''
        and lower(new.email) = lower(old.email_change))
  execute function public.refuse_address_change();

commit;
