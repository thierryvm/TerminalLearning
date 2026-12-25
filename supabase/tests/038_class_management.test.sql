-- Migration 038: class management (archive, code, demoted teacher) and
-- teacher requests. Every check raises on failure (ON_ERROR_STOP).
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
 ('00000000-0000-0000-0000-0000000000c3','s3@x','{"name":"Eve"}'),
 ('00000000-0000-0000-0000-0000000000d1','sa@x','{"name":"Super"}');
update profiles set role='teacher', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
update profiles set role='institution_admin', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000a3';
update profiles set role='institution_admin', institution_id='bbbbbbbb-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000b3';
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000d1';
-- Bob is a student of institution A, Eve a student with no institution
update profiles set institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000c2';
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id,institution_id) values
 ('cccccccc-0000-0000-0000-000000000001','Classe T1','00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001'),
 ('cccccccc-0000-0000-0000-000000000002','Classe T2','00000000-0000-0000-0000-0000000000a2','aaaaaaaa-0000-0000-0000-000000000001');

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
-- Runs `stmt` as user `u` and expects it to fail (any error).
create function pg_temp.fails(u text, stmt text, label text) returns void language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  execute stmt;
  raise exception 'FAIL: % should fail', label;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
end $$;
create function pg_temp.code_of(c text) returns text language sql security definer as $$ select invitation_code from public.classes where id = c::uuid $$;
create function pg_temp.role_of(u text) returns text language sql security definer as $$ select role from public.profiles where id = u::uuid $$;
create function pg_temp.note_of(u text) returns text language sql security definer as $$ select teacher_request_note from public.profiles where id = u::uuid $$;
create function pg_temp.requested_of(u text) returns timestamptz language sql security definer as $$ select role_requested_at from public.profiles where id = u::uuid $$;
create function pg_temp.audit_count(a text) returns int language sql security definer as $$ select count(*)::int from public.admin_audit_log where action = a $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.fails(text,text,text), pg_temp.code_of(text), pg_temp.role_of(text), pg_temp.note_of(text), pg_temp.requested_of(text), pg_temp.audit_count(text) to authenticated;

set role authenticated;

-- ── Invitation code ──────────────────────────────────────────────────────────
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$update classes set invitation_code = '000000000000' where id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'a teacher setting a code of their choice');
create temp table before_code as select pg_temp.code_of('cccccccc-0000-0000-0000-000000000001') as c;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(public.regenerate_invitation_code('cccccccc-0000-0000-0000-000000000001') ~ '^[0-9a-f]{12}$', 'regenerate returns a fresh well-formed code');
select pg_temp.check(pg_temp.code_of('cccccccc-0000-0000-0000-000000000001') <> (select c from before_code), 'the stored code changed');
select pg_temp.check(current_setting('app.in_regenerate_invitation_code', true) is distinct from 'true', 'the bypass flag is cleared after the call');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$update classes set invitation_code = '111111111111' where id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'a direct code change right after a regenerate in the same session');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a2',
  $$select public.regenerate_invitation_code('cccccccc-0000-0000-0000-000000000001')$$,
  'another teacher regenerating my code');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1',
  $$select public.regenerate_invitation_code('cccccccc-0000-0000-0000-000000000001')$$,
  'a student regenerating a code');
select pg_temp.fails('',
  $$select public.regenerate_invitation_code('cccccccc-0000-0000-0000-000000000001')$$,
  'an anonymous caller regenerating a code');

-- ── Rename, archive, join ────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update classes set name = 'Classe T1 bis' where id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select already_enrolled from public.join_class_by_code(pg_temp.code_of('cccccccc-0000-0000-0000-000000000001'))) = false, 'a student joins an open class');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update classes set archived_at = now() where id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.fails('00000000-0000-0000-0000-0000000000c3',
  $$select * from public.join_class_by_code(pg_temp.code_of('cccccccc-0000-0000-0000-000000000001'))$$,
  'joining an archived class');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from public.get_class_progress('cccccccc-0000-0000-0000-000000000001')) = 1, 'the teacher still reads an archived class');
update classes set archived_at = null where id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
select pg_temp.check((select class_id from public.join_class_by_code(pg_temp.code_of('cccccccc-0000-0000-0000-000000000001'))) = 'cccccccc-0000-0000-0000-000000000001', 'joining again once reopened');

-- An enrolled student never reads the invitation code (code review 14/12)
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from classes where id = 'cccccccc-0000-0000-0000-000000000001') = 0, 'an enrolled student cannot read the class row (and its code)');
select pg_temp.check((select class_name from public.get_my_classes() where class_id = 'cccccccc-0000-0000-0000-000000000001') = 'Classe T1 bis', 'get_my_classes lists the class name');
select pg_temp.check((select count(*) from public.get_my_classes()) = 1, 'get_my_classes lists only my classes');

-- ── Leave / remove ───────────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
delete from class_enrollments where class_id = 'cccccccc-0000-0000-0000-000000000001' and student_id = '00000000-0000-0000-0000-0000000000c3';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
delete from class_enrollments where class_id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from class_enrollments where class_id = 'cccccccc-0000-0000-0000-000000000001') = 1, 'Eve left by herself, another teacher removed nobody');
delete from class_enrollments where class_id = 'cccccccc-0000-0000-0000-000000000001' and student_id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.check((select count(*) from class_enrollments where class_id = 'cccccccc-0000-0000-0000-000000000001') = 0, 'the teacher removed Alice');

-- ── Teacher requests ─────────────────────────────────────────────────────────
select pg_temp.fails('00000000-0000-0000-0000-0000000000c3', $$select public.request_teacher_role('court')$$, 'a note shorter than 10 characters');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c3', $$select public.request_teacher_role(repeat('x', 301))$$, 'a note longer than 300 characters');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $$select public.request_teacher_role('Je suis déjà enseignant')$$, 'a teacher requesting again');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
select public.request_teacher_role(E'Professeure d''informatique,\n  Athénée X');
select pg_temp.check(pg_temp.role_of('00000000-0000-0000-0000-0000000000c3') = 'pending_teacher', 'Eve is pending');
select pg_temp.check(pg_temp.note_of('00000000-0000-0000-0000-0000000000c3') = 'Professeure d''informatique, Athénée X', 'control characters flattened');
select public.cancel_teacher_request();
select pg_temp.check(pg_temp.role_of('00000000-0000-0000-0000-0000000000c3') = 'student' and pg_temp.note_of('00000000-0000-0000-0000-0000000000c3') is null, 'Eve withdrew her request, note cleared');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a2',
  $$update profiles set role = 'student' where id = '00000000-0000-0000-0000-0000000000a2'$$,
  'a teacher demoting themself (not a pending request)');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c3',
  $$update profiles set role = 'teacher' where id = '00000000-0000-0000-0000-0000000000c3'$$,
  'a student promoting themself');

-- Decline: scope like approve_teacher
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
select public.request_teacher_role('Formateur indépendant en reconversion');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select public.request_teacher_role('Enseignant de l''établissement A');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $$select public.decline_teacher_request('00000000-0000-0000-0000-0000000000c3')$$, 'institution_admin declining someone without institution');
select pg_temp.fails('00000000-0000-0000-0000-0000000000b3', $$select public.decline_teacher_request('00000000-0000-0000-0000-0000000000c2')$$, 'institution_admin of B declining a request of A');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $$select public.decline_teacher_request('00000000-0000-0000-0000-0000000000c2')$$, 'a teacher declining');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select public.decline_teacher_request('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check(pg_temp.role_of('00000000-0000-0000-0000-0000000000c2') = 'student', 'institution_admin of A declined Bob');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select public.decline_teacher_request('00000000-0000-0000-0000-0000000000c3');
select pg_temp.check(pg_temp.role_of('00000000-0000-0000-0000-0000000000c3') = 'student' and pg_temp.note_of('00000000-0000-0000-0000-0000000000c3') is null, 'super_admin declined Eve');
select pg_temp.check(pg_temp.audit_count('decline_teacher') = 2, 'both declines audited');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1', $$select public.decline_teacher_request('00000000-0000-0000-0000-0000000000c3')$$, 'declining a request that no longer exists');

-- Direct REST path: same rules as the RPCs (security-auditor M1/L1/L3)
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
update profiles set teacher_request_note = 'note posée sans demande' where id = '00000000-0000-0000-0000-0000000000c3';
select pg_temp.check(pg_temp.note_of('00000000-0000-0000-0000-0000000000c3') is null, 'a note cannot be written outside request_teacher_role');
select public.request_teacher_role(E'Prof\u202E de réseaux\u200B, Haute École');
select pg_temp.check(pg_temp.note_of('00000000-0000-0000-0000-0000000000c3') = 'Prof de réseaux, Haute École', 'bidi and zero-width characters removed');
update profiles set teacher_request_note = 'autre note', role_requested_at = '2000-01-01' where id = '00000000-0000-0000-0000-0000000000c3';
select pg_temp.check(pg_temp.note_of('00000000-0000-0000-0000-0000000000c3') = 'Prof de réseaux, Haute École', 'a pending request note cannot be rewritten by PATCH');
select pg_temp.check(pg_temp.requested_of('00000000-0000-0000-0000-0000000000c3') > now() - interval '1 hour', 'a request cannot be back-dated to jump the queue');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select public.request_teacher_role('Enseignant de l''établissement A, encore');
-- Since 060 a declined person leaves the school: put Bob's new request back in A.
reset role;
update profiles set institution_id = (select institution_id from profiles where id = '00000000-0000-0000-0000-0000000000a3') where id = '00000000-0000-0000-0000-0000000000c2';
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
update profiles set role = 'student' where id = '00000000-0000-0000-0000-0000000000c2';
select pg_temp.check(pg_temp.role_of('00000000-0000-0000-0000-0000000000c2') = 'student' and pg_temp.note_of('00000000-0000-0000-0000-0000000000c2') is null, 'a decline by PATCH also erases the note');
select pg_temp.check(pg_temp.audit_count('decline_teacher_direct_patch') = 1, 'a decline by PATCH is audited');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select public.approve_teacher('00000000-0000-0000-0000-0000000000c3');
select pg_temp.check(pg_temp.role_of('00000000-0000-0000-0000-0000000000c3') = 'teacher' and pg_temp.note_of('00000000-0000-0000-0000-0000000000c3') is null, 'approval erases the note (minimisation)');
select pg_temp.check(pg_temp.audit_count('decline_teacher_direct_patch') = 1 and pg_temp.audit_count('decline_teacher') = 2, 'RPC paths are not double-audited');

-- ── Demoted teacher ──────────────────────────────────────────────────────────
reset role;
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role = 'student' where id = '00000000-0000-0000-0000-0000000000a2';
alter table profiles enable trigger prevent_role_escalation_trigger;
set role authenticated;
-- Since 047 the demoted teacher no longer even sees the class: the update
-- touches no row instead of raising.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
update classes set name = 'pirate' where id = 'cccccccc-0000-0000-0000-000000000002';
reset role;
select pg_temp.check((select name from classes where id = 'cccccccc-0000-0000-0000-000000000002') <> 'pirate',
  'a demoted teacher renaming their former class');
set role authenticated;
select pg_temp.fails('00000000-0000-0000-0000-0000000000a2',
  $$select public.regenerate_invitation_code('cccccccc-0000-0000-0000-000000000002')$$,
  'a demoted teacher regenerating a code');

reset role;
\echo 038 OK
