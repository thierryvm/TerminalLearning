-- Migration 047: role changes by an institution_admin, the audit trail, and
-- a demoted teacher's classes. Every check raises on failure.
\set QUIET on
alter table profiles disable trigger prevent_role_escalation_trigger;
insert into institutions(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','A'),('bbbbbbbb-0000-0000-0000-000000000001','B');
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','t1@x','{"name":"Prof"}'),
 ('00000000-0000-0000-0000-0000000000a3','ia@x','{"name":"Admin A"}'),
 ('00000000-0000-0000-0000-0000000000a4','ia2@x','{"name":"Admin A2"}'),
 ('00000000-0000-0000-0000-0000000000b1','tb@x','{"name":"Prof B"}'),
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{"name":"Bob"}'),
 ('00000000-0000-0000-0000-0000000000d1','p1@x','{"name":"Pending"}');
update profiles set institution_id='aaaaaaaa-0000-0000-0000-000000000001'
 where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-0000000000a4','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-0000000000d1');
update profiles set role='teacher' where id='00000000-0000-0000-0000-0000000000a1';
update profiles set role='institution_admin' where id in ('00000000-0000-0000-0000-0000000000a3','00000000-0000-0000-0000-0000000000a4');
update profiles set role='teacher', institution_id='bbbbbbbb-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000b1';
update profiles set role='pending_teacher' where id='00000000-0000-0000-0000-0000000000d1';
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id,institution_id) values
 ('cccccccc-0000-0000-0000-000000000001','Classe T1','00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001');
insert into class_enrollments(class_id,student_id) values
 ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1');
delete from admin_audit_log;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
-- Runs a statement as a user and expects an error or no row touched.
create function pg_temp.refused(u text, stmt text, label text) returns void language plpgsql as $$
declare n int;
begin
  perform pg_temp.as_user(u);
  execute stmt;
  get diagnostics n = row_count;
  if n > 0 then raise exception 'FAIL: % should be refused', label; end if;
exception when insufficient_privilege then null;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.refused(text,text,text) to authenticated;

set role authenticated;

-- 1. An institution_admin can no longer demote a fellow admin, nor promote a student straight to teacher.
select pg_temp.refused('00000000-0000-0000-0000-0000000000a3',
  $q$update profiles set role='student' where id='00000000-0000-0000-0000-0000000000a4'$q$,
  'institution_admin demoting another institution_admin');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a3',
  $q$update profiles set role='teacher' where id='00000000-0000-0000-0000-0000000000c2'$q$,
  'institution_admin promoting a student straight to teacher');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a3',
  $q$update profiles set role='pending_teacher' where id='00000000-0000-0000-0000-0000000000c2'$q$,
  'institution_admin filing a teacher request for a student');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a3',
  $q$update profiles set role='student' where id='00000000-0000-0000-0000-0000000000b1'$q$,
  'institution_admin touching another institution');
-- A student cannot write the audit log any more.
select pg_temp.refused('00000000-0000-0000-0000-0000000000c1',
  $q$insert into admin_audit_log(actor_id, action, target_type) values ('00000000-0000-0000-0000-0000000000c1','approve_teacher','user')$q$,
  'direct insert into admin_audit_log');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a3',
  $q$insert into admin_audit_log(actor_id, action, target_type) values ('00000000-0000-0000-0000-0000000000a3','approve_teacher','user')$q$,
  'institution_admin forging an audit row');

-- 2. What stays allowed: the admin demotes a teacher of their institution (audited),
--    and a person withdraws their own request (not audited).
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
update profiles set role='student' where id='00000000-0000-0000-0000-0000000000a1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
update profiles set role='student' where id='00000000-0000-0000-0000-0000000000d1';
reset role;
select pg_temp.check((select role from profiles where id='00000000-0000-0000-0000-0000000000a1') = 'student', 'teacher demoted by their admin');
select pg_temp.check((select role from profiles where id='00000000-0000-0000-0000-0000000000d1') = 'student', 'own request withdrawn');
select pg_temp.check((select count(*) from admin_audit_log where action='role_change'
  and target_id='00000000-0000-0000-0000-0000000000a1'
  and actor_id='00000000-0000-0000-0000-0000000000a3'
  and metadata->>'previous_role'='teacher' and metadata->>'new_role'='student') = 1, 'demotion audited');
select pg_temp.check((select count(*) from admin_audit_log where target_id='00000000-0000-0000-0000-0000000000d1') = 0, 'self withdrawal not audited');

-- 3. The demoted teacher loses their class: no read, no delete, no enrollment list.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from classes) = 0, 'demoted teacher no longer reads the class');
select pg_temp.check((select count(*) from class_enrollments) = 0, 'demoted teacher no longer lists enrollments');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a1',
  $q$delete from classes where id='cccccccc-0000-0000-0000-000000000001'$q$,
  'demoted teacher deleting their old class');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  update classes set name = 'pirate';
exception when others then null;
end $$;
reset role;
select pg_temp.check((select count(*) from classes) = 1, 'class still there');
select pg_temp.check((select name from classes) = 'Classe T1', 'demoted teacher cannot rename any class');
