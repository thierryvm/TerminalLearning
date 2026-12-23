-- Migration 051 (and 045): only a signed épreuve is recorded, for its caller. Every check raises on failure.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{"name":"Bob"}');
insert into vault.secrets(name, secret) values ('verify_lesson_hmac', repeat('t', 40));

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.now_ms() returns bigint language sql as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;
-- Signs as the endpoint does (api/verify-lesson.ts, signExamPass). Read as the owner, never by a caller.
create function pg_temp.sign(u text, exam text, env text, attempt int, at bigint) returns text language sql security definer as $$
  select encode(extensions.hmac(
    convert_to('exam|' || u || '|' || exam || '|' || env || '|' || attempt || '|' || at, 'UTF8'),
    convert_to((select decrypted_secret from vault.decrypted_secrets where name = 'verify_lesson_hmac'), 'UTF8'), 'sha256'), 'hex')
$$;
-- Records `exam` for the current caller with the signature made for `signed_for` and `signed_exam`.
create function pg_temp.record(exam text, signed_for text, signed_exam text, age bigint default 0) returns text language plpgsql as $$
declare at bigint := pg_temp.now_ms() - age;
begin
  perform public.record_exam_pass(exam, 'linux', 1, at, pg_temp.sign(signed_for, signed_exam, 'linux', 1, at));
  return 'ok';
exception when others then return sqlerrm;
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.now_ms(), pg_temp.sign(text,text,text,int,bigint), pg_temp.record(text,text,text,bigint) to authenticated, anon;

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
\set alice '''00000000-0000-0000-0000-0000000000c1'''
\set bob '''00000000-0000-0000-0000-0000000000c2'''

-- Every real shape is accepted.
select pg_temp.check(pg_temp.record(e, :alice, e) = 'ok', e)
  from unnest(array['fondations', 'data-n2', 'support-informatique-n2', 'creatifs-bureautique-n2', 'enseignants-etudiants-n2', 'admin-systeme-devops-n3']) e;
select pg_temp.check((select count(*) from career_exam_results) = 6, 'six épreuves recorded');
select pg_temp.check(pg_temp.record('data-n2', :alice, 'data-n2') = 'ok', 'a second pass');
select pg_temp.check((select passes from career_exam_results where exam_id = 'data-n2') = 2, 'a second pass is counted, not added');

-- Any other shape is refused, even signed.
select pg_temp.check(pg_temp.record(e, :alice, e) = 'invalid exam', 'refused: ' || e)
  from unnest(array['', 'n2', 'data-n1', 'data-n22', 'Data-n2', 'data n2', 'data-n2|x', E'data-n2\n', '<b>-n2', '../data-n2', 'fondations-n4', repeat('a', 60) || '-n2']) e;

-- The signature still binds the caller, the épreuve and the minute.
select pg_temp.check(pg_temp.record('data-n3', :alice, 'data-n2') = 'invalid signature', 'signature of another épreuve');
select pg_temp.check(pg_temp.record('data-n3', :bob, 'data-n3') = 'invalid signature', 'signature of another learner');
select pg_temp.check(pg_temp.record('data-n3', :alice, 'data-n3', 61000) = 'signature expired', 'signature a minute old');

-- Nobody writes the table by hand, nor reads another learner's rows.
do $$ begin
  insert into public.career_exam_results(user_id, exam_id, env, attempt) values ('00000000-0000-0000-0000-0000000000c1', 'data-n3', 'linux', 0);
  raise exception 'FAIL: insert by hand';
exception when insufficient_privilege then null; end $$;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check((select count(*) from career_exam_results) = 0, 'Bob sees nothing of Alice');

reset role;
set role anon;
do $$ begin
  perform public.record_exam_pass('data-n2', 'linux', 1, 1, repeat('0', 64));
  raise exception 'FAIL: anon records';
exception when insufficient_privilege then null; end $$;
