-- Migration 044: who issues, reads and checks a certificate. Every check raises on failure.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{"name":"Bob"}'),
 ('00000000-0000-0000-0000-0000000000c3','s3@x','{}');
-- Alice: two lessons verified by the server, one only ticked by the browser.
select set_config('tl.recording_verified_pass', 'on', false);
insert into progress(user_id, lesson_id, completed, completed_at, verified_at, verified_env) values
 ('00000000-0000-0000-0000-0000000000c1','navigation/pwd',true,now(),now(),'linux'),
 ('00000000-0000-0000-0000-0000000000c1','navigation/ls',true,now(),now(),'windows'),
 ('00000000-0000-0000-0000-0000000000c1','navigation/cd',true,now(),null,null),
 ('00000000-0000-0000-0000-0000000000c3','navigation/pwd',true,now(),now(),'linux');
select set_config('tl.recording_verified_pass', '', false);
-- Bob: ticked by the browser only.
insert into progress(user_id, lesson_id, completed, completed_at) values
 ('00000000-0000-0000-0000-0000000000c2','navigation/pwd',true,now());

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
-- Runs a statement as a user; it must fail, with a message matching `why`.
create function pg_temp.fails(u text, stmt text, why text, label text) returns void language plpgsql as $$
declare n int;
begin
  perform pg_temp.as_user(u);
  begin
    execute stmt;
    get diagnostics n = row_count;
  exception when others then
    if sqlerrm !~* why then raise exception 'FAIL: % refused for another reason: %', label, sqlerrm using errcode = 'TLF01'; end if;
    return;
  end;
  if why = 'no row' and n = 0 then return; end if;
  raise exception 'FAIL: % should be refused', label using errcode = 'TLF01';
end $$;
grant execute on function pg_temp.as_user(text), pg_temp.check(boolean,text), pg_temp.fails(text,text,text,text) to authenticated, anon;
create temp table ids(who text, id uuid);
grant all on ids to authenticated, anon;

set role authenticated;

-- Alice issues one: only the server-verified lessons, the name she typed without its invisible characters.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
insert into ids select 'alice', issue_certificate(E'  Alice\u202E\u200B Martin\uFEFF ');
select pg_temp.check((select lesson_count from certificates) = 2, 'only the 2 verified lessons');
select pg_temp.check((select lessons::text not like '%navigation/cd%' from certificates), 'a ticked lesson is left out');
select pg_temp.check((select holder_name from certificates) = 'Alice Martin', 'name without control or bidi characters');
select pg_temp.check((select lessons->0->>'env' from certificates) = 'windows', 'environment kept (ls sorted before pwd)');
select pg_temp.check((select lessons::text not like '%"at"%' from certificates), 'no time of day published');

-- Nobody forges one.
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1',
  $q$insert into certificates(user_id, holder_name, lessons, lesson_count) values ('00000000-0000-0000-0000-0000000000c1','Alice','[{"lesson":"git/rebase"}]',1)$q$,
  'permission denied', 'inserting a certificate by hand');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1',
  $q$update certificates set lesson_count = 99$q$, 'permission denied', 'changing a certificate');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c2',
  $q$select issue_certificate('Bob')$q$, 'no lesson verified', 'a learner with no verified lesson');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c3',
  $q$select issue_certificate(E' \u200B ')$q$, '1 to 80 characters', 'an empty name');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c3',
  $q$select issue_certificate(repeat('x', 81))$q$, '1 to 80 characters', 'a name too long');

-- Reading.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check((select count(*) from certificates) = 0, 'another learner sees no certificate in the table');
select pg_temp.check((select holder_name from verify_certificate((select id from ids where who = 'alice'))) = 'Alice Martin', 'anyone with the link checks it');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c2',
  $q$delete from certificates$q$, 'no row', 'deleting someone else''s certificate');
reset role;
set role anon;
select pg_temp.as_user('');
select pg_temp.check((select lesson_count from verify_certificate((select id from ids where who = 'alice'))) = 2, 'a visitor without account checks it too');
select pg_temp.check((select count(*) from verify_certificate(gen_random_uuid())) = 0, 'an unknown id answers nothing');
select pg_temp.fails('', $q$select issue_certificate('X')$q$, 'permission denied', 'a visitor issuing one');
reset role;
select pg_temp.check(not has_table_privilege('anon','public.certificates','select'), 'anon cannot read the table');
select pg_temp.check(not has_table_privilege('authenticated','public.certificate_issues','delete'), 'nobody empties the issue log');

-- Limits: 3 a day.
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select issue_certificate('Alice');
-- Deleting one does not give a new chance the same day.
delete from certificates where id <> (select id from ids where who = 'alice');
select issue_certificate('Alice');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1', $q$select issue_certificate('Alice')$q$, '3 certificates a day', 'a 4th certificate the same day, even after a deletion');
reset role;
update certificate_issues set issued_at = now() - interval '2 days';
insert into certificates(user_id, holder_name, lessons, lesson_count)
select '00000000-0000-0000-0000-0000000000c1', 'Alice', '[]', 1 from generate_series(1, 8);
set role authenticated;
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1', $q$select issue_certificate('Alice')$q$, 'at most 10 certificates', 'an 11th certificate');

-- Deleting: the link no longer answers.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
delete from certificates where id = (select id from ids where who = 'alice');
select pg_temp.check((select count(*) from verify_certificate((select id from ids where who = 'alice'))) = 0, 'a deleted certificate no longer checks');
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.check((select count(*) from certificates) = 0, 'deleting the account deletes the certificates');
