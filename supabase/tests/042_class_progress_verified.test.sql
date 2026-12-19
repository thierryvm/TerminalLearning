-- Migration 042: get_class_progress returns the server verification mark,
-- with the same authorisation as 036. Every check raises on failure.
\set QUIET on
alter table profiles disable trigger prevent_role_escalation_trigger;
insert into institutions(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','A');
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','t1@x','{"name":"Prof Un"}'),
 ('00000000-0000-0000-0000-0000000000a2','t2@x','{"name":"Prof Deux"}'),
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}');
update profiles set role='teacher', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id,institution_id) values ('cccccccc-0000-0000-0000-000000000001','Classe T1','00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001');
insert into class_enrollments(class_id,student_id) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1');
insert into progress(user_id,lesson_id,completed) values
 ('00000000-0000-0000-0000-0000000000c1','navigation/pwd',true),
 ('00000000-0000-0000-0000-0000000000c1','navigation/ls',true);
-- Only record_verified_pass may set the mark (guard trigger of 041): open its gate as it does.
begin;
select set_config('tl.recording_verified_pass', 'on', true);
update progress set verified_at = '2026-12-15 18:00+00', verified_env = 'linux'
 where user_id = '00000000-0000-0000-0000-0000000000c1' and lesson_id = 'navigation/pwd';
commit;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.denied(u text, label text) returns void language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  perform * from public.get_class_progress('cccccccc-0000-0000-0000-000000000001');
  raise exception 'FAIL: % should be denied', label;
exception when insufficient_privilege then null;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.denied(text,text) to authenticated;

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select verified_env from get_class_progress('cccccccc-0000-0000-0000-000000000001') where lesson_id = 'navigation/pwd') = 'linux', 'verified lesson carries its environment');
select pg_temp.check((select verified_at from get_class_progress('cccccccc-0000-0000-0000-000000000001') where lesson_id = 'navigation/pwd') = '2026-12-15 18:00+00', 'verified lesson carries its date');
select pg_temp.check((select verified_at is null from get_class_progress('cccccccc-0000-0000-0000-000000000001') where lesson_id = 'navigation/ls'), 'unverified lesson has no mark');
select pg_temp.check((select count(*) from get_class_progress('cccccccc-0000-0000-0000-000000000001')) = 2, 'one row per completed lesson');
select pg_temp.denied('00000000-0000-0000-0000-0000000000a2', 'another teacher');
select pg_temp.denied('00000000-0000-0000-0000-0000000000c1', 'the student');
reset role;
select pg_temp.check(not has_function_privilege('anon','public.get_class_progress(uuid)','execute'), 'anon cannot execute the RPC');
select pg_temp.check(has_function_privilege('authenticated','public.get_class_progress(uuid)','execute'), 'authenticated can execute the RPC');
