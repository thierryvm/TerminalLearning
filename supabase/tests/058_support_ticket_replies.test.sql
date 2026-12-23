-- Migration 058: reply of the super_admin, notice for the owner of the ticket.
-- Every check raises on failure.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000e1','r1@x','{"name":"Owner"}'),
 ('00000000-0000-0000-0000-0000000000e2','r2@x','{"name":"Other"}'),
 ('00000000-0000-0000-0000-0000000000e3','r3@x','{"name":"Admin"}');
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000e3';
alter table profiles enable trigger prevent_role_escalation_trigger;

create function pg_temp.as_user(n text) returns void language sql as
 $$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;

set role authenticated;
select pg_temp.as_user('e1');

-- 1. A forged reply is dropped at INSERT: nobody can fake an answer of the team.
insert into support_tickets (id,user_id,type,description,admin_reply,replied_at,owner_update_at,owner_seen_at)
 values ('11111111-0000-4000-8000-000000000001', auth.uid(), 'question', 'Comment lister un dossier ?', 'fake', now(), now(), now());
select pg_temp.check(admin_reply is null and replied_at is null and owner_update_at is null and owner_seen_at is null
  and not has_owner_update, 'forged reply columns are dropped') from support_tickets;

-- 2. The owner cannot write a reply on their own ticket.
update support_tickets set admin_reply = 'fake';
select pg_temp.check(admin_reply is null, 'owner cannot reply') from support_tickets;

-- 3. The super_admin replies; the server sets the dates, whatever is sent.
select pg_temp.as_user('e3');
update support_tickets set admin_reply = E'  Avec ls.\n', replied_at = '2000-01-01', owner_update_at = '2000-01-01', owner_seen_at = '2099-01-01';
select pg_temp.check(admin_reply = 'Avec ls.' and replied_at = owner_update_at and replied_at > now() - interval '1 minute'
  and owner_seen_at is null and has_owner_update, 'reply is trimmed, dated by the server and unseen') from support_tickets;

-- 4. Neither a stranger nor the super_admin can mark it as seen for the owner.
select mark_support_ticket_seen('11111111-0000-4000-8000-000000000001', now());
select pg_temp.as_user('e2');
select pg_temp.check((select count(*) from support_tickets) = 0, 'a stranger reads no ticket');
select mark_support_ticket_seen('11111111-0000-4000-8000-000000000001', now());
select pg_temp.as_user('e1');
select pg_temp.check(has_owner_update, 'only the owner marks a ticket as seen') from support_tickets;

-- 5. The owner reads the reply. A page loaded before it does not hide it.
select pg_temp.check(admin_reply = 'Avec ls.', 'owner reads the reply') from support_tickets;
select mark_support_ticket_seen(id, owner_update_at - interval '1 second') from support_tickets;
select pg_temp.check(has_owner_update, 'an update newer than the page stays unseen') from support_tickets;
select mark_support_ticket_seen(id, owner_update_at) from support_tickets;
select pg_temp.check(not has_owner_update, 'seen once displayed') from support_tickets;
-- Marking again writes nothing; a date in the future does not silence the next updates.
select mark_support_ticket_seen(id, 'infinity') from support_tickets;
select pg_temp.check(owner_seen_at = owner_update_at, 'an already seen ticket is left alone') from support_tickets;
select pg_temp.as_user('e3');
update support_tickets set admin_reply = 'Avec ls -l.';
select pg_temp.as_user('e1');
select mark_support_ticket_seen(id, 'infinity') from support_tickets;
select pg_temp.check(not has_owner_update and owner_seen_at <= now(), 'seen date is capped to now') from support_tickets;

-- 6. A status change alone is a new notice; saving the same values is not.
select pg_temp.as_user('e3');
update support_tickets set admin_reply = 'Avec ls -l.', status = 'open';
select pg_temp.check(not has_owner_update, 'no change, no notice') from support_tickets;
update support_tickets set status = 'in_progress';
select pg_temp.check(has_owner_update and replied_at < owner_update_at, 'a status change is a notice') from support_tickets;

-- 7. Removing the reply clears its date; too long is refused.
update support_tickets set admin_reply = '   ';
select pg_temp.check(admin_reply is null and replied_at is null, 'an empty reply removes it') from support_tickets;
do $$ begin
  update support_tickets set admin_reply = repeat('a', 4001);
  raise exception 'FAIL: a reply over 4000 characters must be refused';
exception when check_violation then null; end $$;

-- 8. The notification claim of migration 037 is not seen as an update.
select pg_temp.as_user('e2');
insert into support_tickets (id,user_id,type,description)
 values ('22222222-0000-4000-8000-000000000002', auth.uid(), 'bug', 'Un autre ticket de test');
select pg_temp.check(claim_support_ticket_notification('22222222-0000-4000-8000-000000000002'), 'claim still works');
select pg_temp.check(not has_owner_update, 'the claim is not a notice') from support_tickets;

-- 9. Closed to visitors.
reset role; set role anon;
do $$ begin
  perform public.mark_support_ticket_seen('11111111-0000-4000-8000-000000000001', now());
  raise exception 'FAIL: anon must not execute the RPC';
exception when insufficient_privilege then null; end $$;
reset role;
