-- ─── 064: The first password goes when the address is confirmed ─────────────
--
-- Anyone can sign up with an address that is not theirs, and choose a password.
-- The day the owner of the address confirms it, that password starts to work.
-- The site asks the owner for a password and saves it over the first one, but in
-- a second request: between the two, or if the page is closed there, whoever
-- signed up could get in.
--
-- The first password is now erased by the statement that confirms the address.
-- GoTrue does the same when a recovery link confirms an account (`ClearUnconfirmedPassword`),
-- not when the sign-up link does.
--
-- An account nobody sent a confirmation email to keeps its password: it was
-- created from the dashboard, or by a migration.
--
-- Apply it once the site and the email templates of supabase/email-templates are
-- live: with Supabase's own link, nobody would be asked for the new password.
--
-- Rollback: drop trigger on_auth_user_confirmed on auth.users;
--           drop function public.erase_first_password();

begin;
set local lock_timeout = '3s';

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

commit;
