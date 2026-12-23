-- Migration 059: the levels of the career paths on a certificate. Every check raises on failure.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000d1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000d2','s2@x','{"name":"Bob"}'),
 ('00000000-0000-0000-0000-0000000000d3','s3@x','{"name":"Chloe"}');
-- Alice passed two exams and one lesson, Bob one exam and no lesson, Chloe nothing.
select set_config('tl.recording_verified_pass', 'on', false);
insert into progress(user_id, lesson_id, completed, completed_at, verified_at, verified_env) values
 ('00000000-0000-0000-0000-0000000000d1','navigation/pwd',true,now(),now(),'linux');
select set_config('tl.recording_verified_pass', '', false);
insert into career_exam_results(user_id, exam_id, env, attempt, passed_at) values
 ('00000000-0000-0000-0000-0000000000d1','fondations','windows',1,'2026-12-20 23:30:00+00'),
 ('00000000-0000-0000-0000-0000000000d1','data-n2','linux',3,'2026-12-22 10:00:00+00'),
 ('00000000-0000-0000-0000-0000000000d2','fondations','macos',1,now());

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.fails(u text, stmt text, why text, label text) returns void language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  begin
    execute stmt;
  exception when others then
    if sqlerrm !~* why then raise exception 'FAIL: % refused for another reason: %', label, sqlerrm using errcode = 'TLF01'; end if;
    return;
  end;
  raise exception 'FAIL: % should be refused', label using errcode = 'TLF01';
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.fails(text,text,text,text) to authenticated, anon;
create temp table ids(who text, id uuid);
grant all on ids to authenticated, anon;

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
insert into ids select 'alice', issue_certificate('Alice');
select pg_temp.check((select exams from certificates)
  = '[{"exam":"data-n2","env":"linux","on":"2026-12-22"},{"exam":"fondations","env":"windows","on":"2026-12-20"}]'::jsonb, 'her two levels, with the day and no time');
select pg_temp.check((select lesson_count from certificates) = 1, 'and her lesson');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1', $q$update certificates set exams = '[{"exam":"data-n3"}]'$q$, 'permission denied', 'adding a level by hand');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into career_exam_results(user_id, exam_id, env, attempt) values ('00000000-0000-0000-0000-0000000000d1','data-n3','linux',1)$q$, 'permission denied', 'recording an exam by hand');

-- A level without any verified lesson is enough; nothing at all is not.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
insert into ids select 'bob', issue_certificate('Bob');
select pg_temp.check((select lesson_count = 0 and jsonb_array_length(exams) = 1 from certificates), 'one level, no lesson');
select pg_temp.check((select exams::text not like '%data-n2%' from certificates), 'nobody else''s level');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d3', $q$select issue_certificate('Chloe')$q$, 'no lesson verified', 'a learner with nothing verified');
reset role;

-- A frozen copy: an exam passed later does not change it.
insert into career_exam_results(user_id, exam_id, env, attempt) values ('00000000-0000-0000-0000-0000000000d2','data-n2','linux',1);
set role anon;
select pg_temp.as_user('');
select pg_temp.check((select jsonb_array_length(exams) from verify_certificate((select id from ids where who = 'bob'))) = 1, 'the certificate keeps the day it was issued');
select pg_temp.check((select jsonb_array_length(exams) from verify_certificate((select id from ids where who = 'alice'))) = 2, 'a visitor without account sees the levels');
select pg_temp.fails('', $q$select exams from certificates$q$, 'permission denied', 'a visitor listing certificates');
reset role;
select pg_temp.check(has_function_privilege('anon','public.verify_certificate(uuid)','execute'), 'the check stays public');
select pg_temp.check(not has_function_privilege('anon','public.issue_certificate(text)','execute'), 'issuing does not');
select pg_temp.fails('', $q$insert into certificates(user_id, holder_name, lessons, lesson_count) values ('00000000-0000-0000-0000-0000000000d3','C','[]',0)$q$, 'certificates_not_empty', 'an empty certificate');
