-- 039 : remet les deux comptes de test en attente, refuse un état inattendu.
\set ON_ERROR_STOP 1
create or replace function pg_temp.check(cond boolean, what text) returns void language plpgsql as $$
begin if not cond then raise exception 'FAILED: %', what; end if; end $$;

insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111104'), ('22222222-2222-2222-2222-222222222204'),
  ('33333333-3333-3333-3333-333333333333')
  on conflict do nothing;
insert into public.profiles (id, role) values
  ('11111111-1111-1111-1111-111111111104', 'student'), ('22222222-2222-2222-2222-222222222204', 'student'),
  ('33333333-3333-3333-3333-333333333333', 'student')
  on conflict (id) do nothing;
alter table public.profiles disable trigger user;
update public.profiles set role = 'teacher', role_requested_at = '2026-04-12'
 where id in ('11111111-1111-1111-1111-111111111104', '22222222-2222-2222-2222-222222222204');
update public.profiles set role = 'teacher' where id = '33333333-3333-3333-3333-333333333333';
alter table public.profiles enable trigger user;

\i supabase/migrations/039_restore_pending_teacher_test_accounts.sql

select pg_temp.check((select count(*) from public.profiles
  where id in ('11111111-1111-1111-1111-111111111104', '22222222-2222-2222-2222-222222222204')
    and role = 'pending_teacher' and role_requested_at = '2026-04-12') = 2, 'both test accounts back to pending, date kept');
select pg_temp.check((select role from public.profiles where id = '33333333-3333-3333-3333-333333333333') = 'teacher', 'other teacher untouched');
select pg_temp.check((select count(*) from pg_trigger where tgrelid = 'public.profiles'::regclass and not tgisinternal and tgenabled = 'D') = 0, 'triggers re-enabled');

-- Rejouable.
\i supabase/migrations/039_restore_pending_teacher_test_accounts.sql
select pg_temp.check((select count(*) from public.profiles
  where id in ('11111111-1111-1111-1111-111111111104', '22222222-2222-2222-2222-222222222204') and role = 'pending_teacher') = 2, 'replay is a no-op');

-- Un état inattendu bloque tout.
alter table public.profiles disable trigger user;
update public.profiles set role = 'super_admin' where id = '22222222-2222-2222-2222-222222222204';
update public.profiles set role = 'teacher' where id = '11111111-1111-1111-1111-111111111104';
alter table public.profiles enable trigger user;
\set ON_ERROR_STOP 0
\i supabase/migrations/039_restore_pending_teacher_test_accounts.sql
\set ON_ERROR_STOP 1
select pg_temp.check((select role from public.profiles where id = '11111111-1111-1111-1111-111111111104') = 'teacher', 'unexpected role elsewhere: nothing changed');
\echo 039 OK
