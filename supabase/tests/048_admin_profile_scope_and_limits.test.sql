-- Migration 048: an institution_admin changes roles only, progress is bounded,
-- certificate names are readable. Every check raises on failure.
\set QUIET on
alter table profiles disable trigger prevent_role_escalation_trigger;
insert into institutions(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','A');
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a0','sa@x','{"name":"Super"}'),
 ('00000000-0000-0000-0000-0000000000a1','t1@x','{"name":"Prof"}'),
 ('00000000-0000-0000-0000-0000000000a3','ia@x','{"name":"Admin A"}'),
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000d1','p1@x','{"name":"Pending 1"}'),
 ('00000000-0000-0000-0000-0000000000d2','p2@x','{"name":"Pending 2"}');
update profiles set institution_id='aaaaaaaa-0000-0000-0000-000000000001', display_name='Avant', bio='Bio';
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000a0';
update profiles set role='teacher' where id='00000000-0000-0000-0000-0000000000a1';
update profiles set role='institution_admin' where id='00000000-0000-0000-0000-0000000000a3';
update profiles set role='pending_teacher', role_requested_at=now(), teacher_request_note='bonjour'
 where id in ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000d2');
alter table profiles enable trigger prevent_role_escalation_trigger;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.fails(stmt text, why text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlerrm !~* why then raise exception 'FAIL: % refused for another reason: %', label, sqlerrm; end if;
    return;
  end;
  raise exception 'FAIL: % should be refused', label;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.fails(text,text,text) to authenticated;

-- 1. Everybody else's columns stay as they were, whoever the member is.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
update profiles set display_name='Pirate', bio='x', username='pirate', age_confirmed_at=now()
 where id='00000000-0000-0000-0000-0000000000a0';
update profiles set display_name='Pirate', bio='x', age_confirmed_at=now()
 where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1');
reset role;
select pg_temp.check((select count(*) from profiles where display_name='Pirate' or bio='x' or age_confirmed_at is not null) = 0,
  'an institution_admin rewrites nobody');

-- The admin still edits their own profile, and still answers teacher requests.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
update profiles set display_name='Moi' where id='00000000-0000-0000-0000-0000000000a3';
select approve_teacher('00000000-0000-0000-0000-0000000000d1');
select decline_teacher_request('00000000-0000-0000-0000-0000000000d2');
update profiles set role='student', display_name='Pirate' where id='00000000-0000-0000-0000-0000000000a1';
reset role;
select pg_temp.check((select display_name='Moi' from profiles where id='00000000-0000-0000-0000-0000000000a3'), 'own profile editable');
select pg_temp.check((select role='teacher' and teacher_request_note is null from profiles where id='00000000-0000-0000-0000-0000000000d1'), 'approval works');
select pg_temp.check((select role='student' and teacher_request_note is null and role_requested_at is null from profiles where id='00000000-0000-0000-0000-0000000000d2'), 'decline clears the request');
select pg_temp.check((select role='student' and display_name='Avant' from profiles where id='00000000-0000-0000-0000-0000000000a1'), 'role changed, name kept');
-- A learner edits their own profile as before; a super_admin is not limited.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
update profiles set display_name='Alice', age_confirmed_at=now() where id='00000000-0000-0000-0000-0000000000c1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a0');
update profiles set display_name='Corrigé' where id='00000000-0000-0000-0000-0000000000a1';
reset role;
select pg_temp.check((select display_name='Alice' and age_confirmed_at is not null from profiles where id='00000000-0000-0000-0000-0000000000c1'), 'learner edits own profile');
select pg_temp.check((select display_name='Corrigé' from profiles where id='00000000-0000-0000-0000-0000000000a1'), 'super_admin edits a member');

-- 2. 500 lessons per learner, counted inside one statement too; upserts of known lessons go through.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
insert into progress(user_id, lesson_id, completed) select '00000000-0000-0000-0000-0000000000c1', 'a/x'||i, true from generate_series(1,499) i;
select pg_temp.fails($q$insert into progress(user_id, lesson_id, completed) select '00000000-0000-0000-0000-0000000000c1', 'b/x'||i, true from generate_series(1,2) i$q$,
  'too many lessons', 'going past 500 in one statement');
insert into progress(user_id, lesson_id, completed) values ('00000000-0000-0000-0000-0000000000c1','navigation/pwd',true);
select pg_temp.fails($q$insert into progress(user_id, lesson_id, completed) values ('00000000-0000-0000-0000-0000000000c1','navigation/ls',true)$q$,
  'too many lessons', 'a 501st lesson');
insert into progress(user_id, lesson_id, completed, score) values ('00000000-0000-0000-0000-0000000000c1','navigation/pwd',true,90)
  on conflict (user_id, lesson_id) do update set score = excluded.score;
select pg_temp.check((select score = 90 from progress where lesson_id='navigation/pwd'), 'upsert of a known lesson at the limit');
reset role;

-- 3. Certificate names.
select set_config('tl.recording_verified_pass', 'on', false);
insert into progress(user_id, lesson_id, completed, completed_at, verified_at, verified_env) values
 ('00000000-0000-0000-0000-0000000000d2','navigation/pwd',true,now(),now(),'linux');
select set_config('tl.recording_verified_pass', '', false);
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_temp.fails($q$select issue_certificate(E'\u3164\u3164')$q$, 'name', 'a name of Hangul fillers');
select pg_temp.fails($q$select issue_certificate(E'\u00A0\u3000')$q$, 'name', 'a name of wide spaces');
select pg_temp.fails($q$select issue_certificate(E'Z\u0300\u0301\u0302\u0303\u0304')$q$, 'name', 'a pile of accents');
select issue_certificate(E'Nguye\u0302\u0303n Thị');
select issue_certificate('李小龙');
select issue_certificate(E'Zoé ''t Kint-Müller');
select pg_temp.check((select count(*) = 3 from certificates), 'real names go through');
