-- Migration 036: who can read a class's progress, and the hardening that
-- ships with it. Every check raises on failure, so psql stops (ON_ERROR_STOP).
\set QUIET on
alter table profiles disable trigger prevent_role_escalation_trigger;
insert into institutions(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','A'),('bbbbbbbb-0000-0000-0000-000000000001','B');
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','t1@x','{"name":"Prof Un"}'),
 ('00000000-0000-0000-0000-0000000000a2','t2@x','{"name":"Prof Deux"}'),
 ('00000000-0000-0000-0000-0000000000a3','ia@x','{"name":"Admin A"}'),
 ('00000000-0000-0000-0000-0000000000b3','ib@x','{"name":"Admin B"}'),
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{}'),
 ('00000000-0000-0000-0000-0000000000c3','s3@x','{"name":"Eve"}'),
 ('00000000-0000-0000-0000-0000000000d1','sa@x','{"name":"Super"}');
update profiles set role='teacher', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
update profiles set role='institution_admin', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000a3';
update profiles set role='institution_admin', institution_id='bbbbbbbb-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000b3';
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000d1';
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id,institution_id) values ('cccccccc-0000-0000-0000-000000000001','Classe T1','00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001');
insert into class_enrollments(class_id,student_id) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1'),('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2');
insert into progress(user_id,lesson_id,completed) values
 ('00000000-0000-0000-0000-0000000000c1','navigation/pwd',true),
 ('00000000-0000-0000-0000-0000000000c1','navigation/ls',true),
 ('00000000-0000-0000-0000-0000000000c1','navigation/cd',false),
 ('00000000-0000-0000-0000-0000000000c3','navigation/pwd',true);

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.rows_for(u text) returns int language plpgsql as $$
declare n int;
begin
  perform pg_temp.as_user(u);
  select count(*) into n from public.get_class_progress('cccccccc-0000-0000-0000-000000000001');
  return n;
end $$;
create function pg_temp.denied(u text, label text) returns void language plpgsql as $$
begin
  perform pg_temp.rows_for(u);
  raise exception 'FAIL: % should be denied', label;
exception when insufficient_privilege then null;
end $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.rows_for(text), pg_temp.denied(text,text), pg_temp.check(boolean,text) to authenticated;

set role authenticated;

-- Who may read
select pg_temp.check(pg_temp.rows_for('00000000-0000-0000-0000-0000000000a1') = 3, 'teacher sees 2 lessons of Alice + 1 empty row for the nameless student');
select pg_temp.check(pg_temp.rows_for('00000000-0000-0000-0000-0000000000a3') = 3, 'institution_admin of the class institution');
select pg_temp.check(pg_temp.rows_for('00000000-0000-0000-0000-0000000000d1') = 3, 'super_admin');
select pg_temp.denied('00000000-0000-0000-0000-0000000000a2', 'another teacher of the same institution');
select pg_temp.denied('00000000-0000-0000-0000-0000000000b3', 'institution_admin of another institution');
select pg_temp.denied('00000000-0000-0000-0000-0000000000c1', 'an enrolled student');
select pg_temp.denied('', 'an anonymous caller');

-- What is returned: Eve (not enrolled) never appears, the nameless student gets a placeholder
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(not exists (select 1 from get_class_progress('cccccccc-0000-0000-0000-000000000001') where student_id = '00000000-0000-0000-0000-0000000000c3'), 'non-enrolled student hidden');
select pg_temp.check(exists (select 1 from get_class_progress('cccccccc-0000-0000-0000-000000000001') where display_name = 'Élève sans nom'), 'placeholder name');

-- Unknown class: same answer as a class that is not yours
do $$ begin
  perform * from public.get_class_progress('cccccccc-0000-0000-0000-000000000009');
  raise exception 'FAIL: unknown class should be denied';
exception when insufficient_privilege then null; end $$;

-- H1: a teacher cannot enroll someone without their code
do $$ begin
  insert into public.class_enrollments(class_id, student_id) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c3');
  raise exception 'FAIL: teacher enrolled a student directly';
exception when insufficient_privilege then null; end $$;

-- M1: a class cannot move to another institution
do $$ begin
  update public.classes set institution_id = 'bbbbbbbb-0000-0000-0000-000000000001' where id = 'cccccccc-0000-0000-0000-000000000001';
  raise exception 'FAIL: teacher moved the class to another institution';
exception when insufficient_privilege then null; end $$;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
insert into classes(id,name,teacher_id,institution_id) values ('cccccccc-0000-0000-0000-000000000002','X','00000000-0000-0000-0000-0000000000a2','bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.check((select institution_id from classes where id='cccccccc-0000-0000-0000-000000000002') = 'aaaaaaaa-0000-0000-0000-000000000001', 'new class takes the teacher institution');
update classes set name = 'Renamed' where id = 'cccccccc-0000-0000-0000-000000000002';
select pg_temp.check((select name from classes where id='cccccccc-0000-0000-0000-000000000002') = 'Renamed', 'renaming still works');

-- M2: completion time comes from the server and never moves
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
insert into progress(user_id,lesson_id,completed,completed_at) values ('00000000-0000-0000-0000-0000000000c1','files/touch',true,'2099-01-01');
select pg_temp.check((select completed_at <= now() from progress where user_id='00000000-0000-0000-0000-0000000000c1' and lesson_id='files/touch'), 'future date replaced by server time');
update progress set completed_at = '2001-01-01' where user_id='00000000-0000-0000-0000-0000000000c1' and lesson_id='files/touch';
select pg_temp.check((select completed_at > '2020-01-01' from progress where user_id='00000000-0000-0000-0000-0000000000c1' and lesson_id='files/touch'), 'completed_at frozen once set');

-- M3: lesson ids keep their shape
do $$ begin
  insert into public.progress(user_id,lesson_id,completed) values ('00000000-0000-0000-0000-0000000000c1','=HYPERLINK("x")',true);
  raise exception 'FAIL: malformed lesson_id accepted';
exception when check_violation then null; end $$;

reset role;
select pg_temp.check(not has_function_privilege('anon','public.get_class_progress(uuid)','execute'), 'anon cannot execute the RPC');
