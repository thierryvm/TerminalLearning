-- Migration 040: a career path given as homework to a class.
-- Every check raises on failure (ON_ERROR_STOP).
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
 ('00000000-0000-0000-0000-0000000000d1','sa@x','{"name":"Super"}');
update profiles set role='teacher', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
update profiles set role='institution_admin', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000a3';
update profiles set role='institution_admin', institution_id='bbbbbbbb-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000b3';
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000d1';
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id,institution_id) values
 ('cccccccc-0000-0000-0000-000000000001','Classe T1','00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001'),
 ('cccccccc-0000-0000-0000-000000000002','Classe T2','00000000-0000-0000-0000-0000000000a2','aaaaaaaa-0000-0000-0000-000000000001'),
 ('cccccccc-0000-0000-0000-000000000003','Classe fermée','00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001');
update classes set archived_at = now() where id = 'cccccccc-0000-0000-0000-000000000003';
-- Alice is in T1 and in the closed class, Bob in T2 only.
insert into class_enrollments(class_id, student_id) values
 ('cccccccc-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1'),
 ('cccccccc-0000-0000-0000-000000000003','00000000-0000-0000-0000-0000000000c1'),
 ('cccccccc-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000c2');
-- An assignment already present in the closed class (given before closing).
alter table class_assignments disable trigger class_assignments_guard;
insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000003','data');
alter table class_assignments enable trigger class_assignments_guard;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.fails(u text, stmt text, label text) returns void language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  execute stmt;
  raise exception 'FAIL: % should fail', label;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
end $$;
-- Runs `stmt` as user `u` and returns the SQLSTATE it fails with ('' if it succeeds).
create function pg_temp.state_of(u text, stmt text) returns text language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  execute stmt;
  return '';
exception when others then
  return sqlstate;
end $$;
create function pg_temp.total() returns int language sql security definer as $$ select count(*)::int from public.class_assignments $$;
create function pg_temp.archived_of(s text) returns timestamptz language sql security definer as $$
  select archived_at from public.class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001' and path_slug = s order by created_at desc limit 1 $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.fails(text,text,text), pg_temp.state_of(text,text), pg_temp.total(), pg_temp.archived_of(text) to authenticated;

set role authenticated;

-- ── The class's teacher gives a path ─────────────────────────────────────────
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into class_assignments(class_id, path_slug, due_on, note)
  values ('cccccccc-0000-0000-0000-000000000001','developpeur', current_date + 14, 'Pour la fin du trimestre.');
select pg_temp.check((select count(*) from class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001') = 1, 'the teacher reads the assignment');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','developpeur')$$,
  'the same path given twice while open');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000003','developpeur')$$,
  'a path given in a closed class');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','../etc')$$,
  'a malformed path slug');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug, due_on) values ('cccccccc-0000-0000-0000-000000000001','data', current_date - 10)$$,
  'a due date in the past');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug, note) values ('cccccccc-0000-0000-0000-000000000001','data', repeat('x', 281))$$,
  'a note over 280 characters');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug, note) values ('cccccccc-0000-0000-0000-000000000001','data', 'abc' || chr(8238) || 'def')$$,
  'a note with a text-direction character');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug, due_on) values ('cccccccc-0000-0000-0000-000000000001','data', '9999-12-31')$$,
  'a due date years ahead');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug, archived_at, created_at) values ('cccccccc-0000-0000-0000-000000000001','data', now(), now())$$,
  'an assignment created already closed');

-- ── Nobody else writes ──────────────────────────────────────────────────────
select pg_temp.fails('00000000-0000-0000-0000-0000000000a2',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','data')$$,
  'another teacher giving a path to my class');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','data')$$,
  'a student giving a path');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','data')$$,
  'an institution admin giving a path');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
update class_assignments set note = 'piraté' where class_id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select note from class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001') = 'Pour la fin du trimestre.', 'another teacher cannot edit my assignment');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$delete from class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'deleting an assignment (closing only)');

-- ── Who reads ───────────────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.check((select count(*) from class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001') = 0, 'another teacher does not read it');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from class_assignments) = 0, 'a student does not read the table');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check((select count(*) from class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001') = 1, 'the admin of the school reads it');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b3');
select pg_temp.check((select count(*) from class_assignments) = 0, 'the admin of another school reads nothing');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.check((select count(*) from class_assignments) = 2, 'super_admin reads all');
select pg_temp.as_user('');
select pg_temp.check((select count(*) from class_assignments) = 0, 'no session reads nothing');

-- ── The student's RPC ───────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from public.get_my_assignments()) = 1, 'Alice sees one assignment (not the closed class)');
select pg_temp.check((select path_slug from public.get_my_assignments()) = 'developpeur', 'Alice sees the path of her class');
select pg_temp.check((select class_name from public.get_my_assignments()) = 'Classe T1', 'with the class name');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check((select count(*) from public.get_my_assignments()) = 0, 'Bob, in another class, sees none');
select pg_temp.as_user('');
select pg_temp.check((select count(*) from public.get_my_assignments()) = 0, 'no session sees none');

-- ── Edit and close ──────────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update class_assignments set due_on = current_date + 30, note = null where class_id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.check((select due_on from class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001') = current_date + 30, 'the teacher moves the due date');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$update class_assignments set path_slug = 'data' where class_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'changing the path of an assignment');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$update class_assignments set class_id = 'cccccccc-0000-0000-0000-000000000002' where class_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'moving an assignment to another class');
update class_assignments set archived_at = '2000-01-01' where class_id = 'cccccccc-0000-0000-0000-000000000001';
select pg_temp.check(pg_temp.archived_of('developpeur') > now() - interval '1 minute', 'closing stamps the server time');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$update class_assignments set archived_at = null where class_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'reopening a closed assignment');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$update class_assignments set note = 'réécrit' where class_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'editing a closed assignment');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$update class_assignments set archived_at = '2001-01-01' where class_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'rewriting the closing date');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update class_assignments set note = 'classe fermée' where class_id = 'cccccccc-0000-0000-0000-000000000003';
reset role;
select pg_temp.check((select count(*) from class_assignments where note = 'classe fermée') = 0, 'nothing is edited in a closed class');
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from public.get_my_assignments()) = 0, 'a closed assignment leaves the student view');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','developpeur');
select pg_temp.check((select count(*) from class_assignments where class_id = 'cccccccc-0000-0000-0000-000000000001') = 2, 'the same path can be given again once closed');

-- ── Ten open at most ────────────────────────────────────────────────────────
insert into class_assignments(class_id, path_slug)
  select 'cccccccc-0000-0000-0000-000000000001', 'p' || g from generate_series(1, 9) g;
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','p10')$$,
  'an eleventh open assignment');
select pg_temp.check(pg_temp.state_of('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','p10')$$) = '23514',
  'the teacher learns the class is full');
select pg_temp.check(pg_temp.state_of('00000000-0000-0000-0000-0000000000c2',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','p10')$$) = '42501',
  'a stranger learns nothing about a full class');
select pg_temp.check(pg_temp.state_of('00000000-0000-0000-0000-0000000000a2',
  $$insert into class_assignments(class_id, path_slug, due_on) values ('cccccccc-0000-0000-0000-000000000001','p10', '2000-01-01')$$) = '42501',
  'another teacher learns nothing from a bad due date');

-- ── 200 in all at most ──────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
do $$ begin
  for i in 1..200 loop
    insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000002', 'q' || i);
    update class_assignments set archived_at = now() where class_id = 'cccccccc-0000-0000-0000-000000000002' and archived_at is null;
  end loop;
end $$;
select pg_temp.fails('00000000-0000-0000-0000-0000000000a2',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000002','q201')$$,
  'a two hundred and first assignment in a class');

-- ── A demoted teacher ───────────────────────────────────────────────────────
reset role;
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role = 'student' where id = '00000000-0000-0000-0000-0000000000a1';
alter table profiles enable trigger prevent_role_escalation_trigger;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from class_assignments) = 0, 'a demoted teacher no longer reads assignments');
update class_assignments set note = 'après rétrogradation';
reset role;
select pg_temp.check((select count(*) from class_assignments where note = 'après rétrogradation') = 0, 'a demoted teacher no longer edits assignments');
set role authenticated;
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $$insert into class_assignments(class_id, path_slug) values ('cccccccc-0000-0000-0000-000000000001','x')$$,
  'a demoted teacher giving a path');

reset role;
\echo 040 OK
