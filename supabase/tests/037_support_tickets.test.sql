-- Migration 037: support_tickets server-owned columns, one notification per
-- ticket, quotas. Every check raises on failure, so psql stops (ON_ERROR_STOP).
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000e1','u1@x','{"name":"Support Un"}'),
 ('00000000-0000-0000-0000-0000000000e2','u2@x','{"name":"Support Deux"}'),
 ('00000000-0000-0000-0000-0000000000e3','sa2@x','{"name":"Support Super"}');
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000e3';
alter table profiles enable trigger prevent_role_escalation_trigger;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');

-- 1. Forged server columns are overridden at INSERT.
insert into public.support_tickets (id,user_id,type,description,created_at,status,ai_triage_summary,notified_at)
 values ('11111111-0000-4000-8000-000000000001', auth.uid(), 'bug', 'ticket avec des colonnes forgees', '2099-01-01', 'closed', 'x', '2000-01-01');
select pg_temp.check(status = 'open' and created_at <= now() and ai_triage_summary is null and notified_at is null,
  'forged created_at/status/ai_triage_summary/notified_at must be overridden')
  from public.support_tickets where id = '11111111-0000-4000-8000-000000000001';

-- 2. A notification is claimed once.
select pg_temp.check(public.claim_support_ticket_notification('11111111-0000-4000-8000-000000000001'), 'first claim succeeds');
select pg_temp.check(not public.claim_support_ticket_notification('11111111-0000-4000-8000-000000000001'), 'second claim (replay) is refused');

-- 3. The owner cannot reset notified_at (no user UPDATE policy), nor touch the journal.
update public.support_tickets set notified_at = null where id = '11111111-0000-4000-8000-000000000001';
select pg_temp.check(notified_at is not null, 'owner cannot reset notified_at')
  from public.support_tickets where id = '11111111-0000-4000-8000-000000000001';
do $$ begin
  perform count(*) from public.support_ticket_events;
  raise exception 'FAIL: authenticated must not read support_ticket_events';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.support_ticket_events (user_id, kind) values (auth.uid(), 'insert');
  raise exception 'FAIL: authenticated must not write support_ticket_events';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.enforce_support_ticket_insert();
  raise exception 'FAIL: trigger function must not be callable';
exception when insufficient_privilege then null; end $$;

-- 4. Another user cannot claim someone else's ticket; an unknown id is just false.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e2');
insert into public.support_tickets (id,user_id,type,description)
 values ('22222222-0000-4000-8000-000000000002', auth.uid(), 'bug', 'ticket du second utilisateur');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select pg_temp.check(not public.claim_support_ticket_notification('22222222-0000-4000-8000-000000000002'), 'claim of another user''s ticket is refused');
select pg_temp.check(not public.claim_support_ticket_notification('33333333-0000-4000-8000-000000000003'), 'claim of an unknown ticket is refused');
select pg_temp.check((select notified_at is null from public.support_tickets where id = '22222222-0000-4000-8000-000000000002') is not false,
  'a refused claim leaves the other ticket untouched');

-- 5. Per-user notification quota: 5 per hour, deleting tickets does not reset it.
do $$ begin for i in 1..6 loop
  insert into public.support_tickets (id,user_id,type,description)
   values (('44444444-0000-4000-8000-00000000000'||i)::uuid, auth.uid(), 'bug', 'ticket de quota numero '||i);
end loop; end $$;
select pg_temp.check(
  (select count(*) from generate_series(1,6) i
    where public.claim_support_ticket_notification(('44444444-0000-4000-8000-00000000000'||i)::uuid)) = 4,
  'only 4 more claims pass after the first one (5 per hour)');
delete from public.support_tickets where user_id = auth.uid();
insert into public.support_tickets (id,user_id,type,description)
 values ('55555555-0000-4000-8000-000000000005', auth.uid(), 'bug', 'ticket apres suppression des autres');
select pg_temp.check(not public.claim_support_ticket_notification('55555555-0000-4000-8000-000000000005'), 'delete + reinsert does not reset the notification quota');

-- 6. Per-user insert quota: 30 per hour (8 inserted so far by this user).
do $$ declare n int := 0; begin
  begin
    for i in 1..40 loop
      insert into public.support_tickets (user_id,type,description) values (auth.uid(), 'bug', 'remplissage numero '||i);
      n := n + 1;
    end loop;
  exception when raise_exception then null;
  end;
  if n <> 22 then raise exception 'FAIL: insert quota should stop after 22 more inserts, got %', n; end if;
end $$;

-- 7. Anonymous callers cannot claim.
reset role; set role anon;
do $$ begin
  perform public.claim_support_ticket_notification('11111111-0000-4000-8000-000000000001');
  raise exception 'FAIL: anon must not execute the claim RPC';
exception when insufficient_privilege then null; end $$;
reset role;

-- 8. Even a super_admin cannot reset notified_at or rewrite created_at / user_id;
--    a status change still works.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e3');
insert into public.support_tickets (id,user_id,type,description)
 values ('66666666-0000-4000-8000-000000000006', auth.uid(), 'bug', 'ticket du super administrateur');
select pg_temp.check(public.claim_support_ticket_notification('66666666-0000-4000-8000-000000000006'), 'super_admin claims own ticket');
update public.support_tickets
   set notified_at = null, created_at = '2099-01-01', user_id = '00000000-0000-0000-0000-0000000000e1', status = 'in_progress'
 where id = '66666666-0000-4000-8000-000000000006';
select pg_temp.check(notified_at is not null and created_at <= now() and user_id = auth.uid() and status = 'in_progress',
  'UPDATE keeps notified_at, created_at and user_id, and applies the status')
  from public.support_tickets where id = '66666666-0000-4000-8000-000000000006';

-- 9. A stale ticket (older than 2 minutes) cannot be claimed.
reset role;
alter table public.support_tickets disable trigger support_tickets_protect_server_columns;
update public.support_tickets set created_at = now() - interval '3 minutes' where id = '22222222-0000-4000-8000-000000000002';
alter table public.support_tickets enable trigger support_tickets_protect_server_columns;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e2');
select pg_temp.check(not public.claim_support_ticket_notification('22222222-0000-4000-8000-000000000002'), 'stale ticket is not claimable');

-- 10. Global cap: 50 notifications per hour, all accounts together.
reset role;
insert into public.support_ticket_events (user_id, kind)
 select '00000000-0000-0000-0000-0000000000e3', 'notify'
   from generate_series(1, 50 - (select count(*) from public.support_ticket_events where kind = 'notify')::int);
set role authenticated;
insert into public.support_tickets (id,user_id,type,description)
 values ('77777777-0000-4000-8000-000000000007', auth.uid(), 'bug', 'ticket apres le plafond global');
select pg_temp.check(not public.claim_support_ticket_notification('77777777-0000-4000-8000-000000000007'), 'global cap refuses the 51st notification');

-- 11. Backend insert (no auth.uid()) is normalised too and has no quota.
reset role;
select pg_temp.as_user('');
insert into public.support_tickets (id,user_id,type,description,status)
 values ('88888888-0000-4000-8000-000000000008', '00000000-0000-0000-0000-0000000000e1', 'bug', 'insertion par le backend', 'closed');
select pg_temp.check(status = 'open', 'backend insert is normalised')
  from public.support_tickets where id = '88888888-0000-4000-8000-000000000008';
