-- Migration 043: who writes and reads an evaluation. Every check raises on failure.
\set QUIET on
alter table profiles disable trigger prevent_role_escalation_trigger;
insert into institutions(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','A'),('bbbbbbbb-0000-0000-0000-000000000001','B');
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','t1@x','{"name":"Prof Un"}'),
 ('00000000-0000-0000-0000-0000000000a2','t2@x','{"name":"Prof Deux"}'),
 ('00000000-0000-0000-0000-0000000000a3','ia@x','{"name":"Admin A"}'),
 ('00000000-0000-0000-0000-0000000000b3','ib@x','{"name":"Admin B"}'),
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{"name":"Bob"}'),
 ('00000000-0000-0000-0000-0000000000c3','s3@x','{"name":"Eve"}');
update profiles set role='teacher', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
update profiles set role='institution_admin', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000a3';
update profiles set role='institution_admin', institution_id='bbbbbbbb-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000b3';
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id,institution_id) values
 ('cccccccc-0000-0000-0000-000000000001','Classe T1','00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001'),
 ('cccccccc-0000-0000-0000-000000000002','Classe T2','00000000-0000-0000-0000-0000000000a2','aaaaaaaa-0000-0000-0000-000000000001');
insert into class_enrollments(class_id,student_id) values
 ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1'),
 ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2'),
 ('cccccccc-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000c3');

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
-- Runs a statement as a user and expects it to fail (any error) or to touch no row.
create function pg_temp.refused(u text, stmt text, label text) returns void language plpgsql as $$
declare n int;
begin
  perform pg_temp.as_user(u);
  execute stmt;
  get diagnostics n = row_count;
  if n > 0 then raise exception 'FAIL: % should be refused', label; end if;
exception when insufficient_privilege or check_violation or foreign_key_violation then null;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.refused(text,text,text) to authenticated;

set role authenticated;

-- The class's teacher writes an evaluation for an enrolled student; the server stamps author and date.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into class_evaluations(class_id, student_id, teacher_id, level, comment, updated_at)
values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a2','in_progress','Bon début','2000-01-01');
select pg_temp.check((select teacher_id from class_evaluations) = '00000000-0000-0000-0000-0000000000a1', 'author stamped by the server');
select pg_temp.check((select updated_at > now() - interval '1 minute' from class_evaluations), 'date stamped by the server');
update class_evaluations set level = 'acquired', comment = null where student_id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.check((select level from class_evaluations) = 'acquired', 'teacher updates the level');

-- Refusals
select pg_temp.refused('00000000-0000-0000-0000-0000000000a1',
  $q$insert into class_evaluations(class_id, student_id, teacher_id, level) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c3','00000000-0000-0000-0000-0000000000a1','acquired')$q$,
  'a student not enrolled in the class');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a2',
  $q$insert into class_evaluations(class_id, student_id, teacher_id, level) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-0000000000a2','acquired')$q$,
  'another teacher writing in a class that is not theirs');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a2',
  $q$update class_evaluations set level = 'not_acquired'$q$, 'another teacher updating');
select pg_temp.refused('00000000-0000-0000-0000-0000000000c1',
  $q$update class_evaluations set level = 'acquired'$q$, 'the student updating their own evaluation');
select pg_temp.refused('00000000-0000-0000-0000-0000000000c1',
  $q$insert into class_evaluations(class_id, student_id, teacher_id, level) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-0000000000c1','acquired')$q$,
  'a student writing an evaluation');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a1',
  $q$update class_evaluations set student_id = '00000000-0000-0000-0000-0000000000c2'$q$, 'moving an evaluation to another student');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a1',
  $q$insert into class_evaluations(class_id, student_id, teacher_id, level) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-0000000000a1','excellent')$q$,
  'a level outside the scale');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a1',
  $q$insert into class_evaluations(class_id, student_id, teacher_id, level, comment) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-0000000000a1','acquired', E'ok\u202Eevil')$q$,
  'a comment with a text-direction character');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a2',
  $q$delete from class_evaluations$q$, 'another teacher deleting');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a1',
  $q$insert into class_evaluations(class_id, student_id, level, comment) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','acquired', E'ok\x07bell')$q$,
  'a comment with a control character');
select pg_temp.refused('00000000-0000-0000-0000-0000000000c2',
  $q$insert into class_evaluations(class_id, student_id, level) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','acquired')$q$,
  'a student assessing themselves');
select pg_temp.refused('00000000-0000-0000-0000-0000000000b3',
  $q$insert into class_evaluations(class_id, student_id, level) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','acquired')$q$,
  'the admin of another school writing');

-- Who reads
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check((select count(*) from class_evaluations) = 1, 'institution_admin of the school reads');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b3');
select pg_temp.check((select count(*) from class_evaluations) = 0, 'institution_admin of another school reads nothing');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.check((select count(*) from class_evaluations) = 0, 'another teacher reads nothing');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from class_evaluations) = 0, 'a student never reads the table');
select pg_temp.check((select count(*) from get_my_evaluations()) = 1, 'the student reads their own evaluation through the RPC');
select pg_temp.check((select class_name from get_my_evaluations()) = 'Classe T1', 'with the class name');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check((select count(*) from get_my_evaluations()) = 0, 'another student sees nothing');

-- A closed class: nothing changes any more, and the student still reads it (GDPR art. 15).
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update classes set archived_at = now() where id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.refused('00000000-0000-0000-0000-0000000000a1',
  $q$update class_evaluations set level = 'not_acquired'$q$, 'editing in a closed class');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from get_my_evaluations()) = 1, 'the student still reads it in a closed class');

-- The teacher clears an evaluation (class reopened).
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update classes set archived_at = null where id = 'cccccccc-0000-0000-0000-000000000001';
-- The upsert of the app (on conflict do update) follows the same rules.
insert into class_evaluations(class_id, student_id, level, comment)
values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','not_acquired','Revoir chmod')
on conflict (class_id, student_id) do update set level = excluded.level, comment = excluded.comment;
select pg_temp.check((select level from class_evaluations where student_id = '00000000-0000-0000-0000-0000000000c1') = 'not_acquired', 'the teacher upserts');
select pg_temp.refused('00000000-0000-0000-0000-0000000000a2',
  $q$insert into class_evaluations(class_id, student_id, level) values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','acquired') on conflict (class_id, student_id) do update set level = excluded.level$q$,
  'another teacher upserting in a class that is not theirs');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select level from class_evaluations where student_id = '00000000-0000-0000-0000-0000000000c1') = 'not_acquired', 'the other teacher changed nothing');

-- Leaving the class erases the evaluation (/privacy: the name disappears).
insert into class_evaluations(class_id, student_id, level)
values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c2','acquired');
delete from class_enrollments where student_id = '00000000-0000-0000-0000-0000000000c2';
select pg_temp.check((select count(*) from class_evaluations where student_id = '00000000-0000-0000-0000-0000000000c2') = 0, 'a removed student leaves no evaluation behind');

delete from class_evaluations;
select pg_temp.check((select count(*) from class_evaluations) = 0, 'teacher clears an evaluation');

reset role;
-- Server context (no JWT): a correction stays possible (GDPR art. 16).
select set_config('request.jwt.claim.sub', '', false);
insert into class_evaluations(class_id, student_id, teacher_id, level)
values ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','acquired');
update class_evaluations set comment = 'Corrigé' where student_id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.check((select comment from class_evaluations) = 'Corrigé', 'the server can correct an evaluation');
select pg_temp.check(not has_function_privilege('anon','public.get_my_evaluations()','execute'), 'anon cannot call get_my_evaluations');
select pg_temp.check(not has_table_privilege('anon','public.class_evaluations','select'), 'anon cannot read the table');
