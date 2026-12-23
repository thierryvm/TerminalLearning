-- Migration 056: my_lti_grade_targets() answers only for the caller, from server-set data.
-- Every check raises.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000d1','s1@x','{}'),
 ('00000000-0000-0000-0000-0000000000d2','s2@x','{}');
insert into lti_platforms(id, label, issuer, client_id, auth_login_url, jwks_url, deployment_ids, enabled, auth_token_url) values
 ('11111111-0000-0000-0000-000000000001', 'Moodle A', 'https://moodle.a.be', 'clientA',
  'https://moodle.a.be/mod/lti/auth.php', 'https://moodle.a.be/mod/lti/certs.php', '{"1"}', true, 'https://moodle.a.be/mod/lti/token.php'),
 ('22222222-0000-0000-0000-000000000002', 'Moodle B', 'https://moodle.b.be', 'clientB',
  'https://moodle.b.be/mod/lti/auth.php', 'https://moodle.b.be/mod/lti/certs.php', '{"1"}', false, 'https://moodle.b.be/mod/lti/token.php'),
 ('33333333-0000-0000-0000-000000000003', 'Moodle C', 'https://moodle.c.be', 'clientC',
  'https://moodle.c.be/mod/lti/auth.php', 'https://moodle.c.be/mod/lti/certs.php', '{"1"}', true, null);
insert into lti_account_links(platform_id, lti_sub, user_id) values
 ('11111111-0000-0000-0000-000000000001', 'm-alice', '00000000-0000-0000-0000-0000000000d1'),
 ('22222222-0000-0000-0000-000000000002', 'm-alice-b', '00000000-0000-0000-0000-0000000000d1'),
 ('33333333-0000-0000-0000-000000000003', 'm-alice-c', '00000000-0000-0000-0000-0000000000d1'),
 ('11111111-0000-0000-0000-000000000001', 'm-bob', '00000000-0000-0000-0000-0000000000d2');
insert into lti_ags_targets(platform_id, lti_sub, resource_link_id, lineitem_url) values
 ('11111111-0000-0000-0000-000000000001', 'm-alice', 'res-1', 'https://moodle.a.be/lineitems/1/lineitem'),
 ('22222222-0000-0000-0000-000000000002', 'm-alice-b', 'res-1', 'https://moodle.b.be/lineitems/1/lineitem'),
 ('33333333-0000-0000-0000-000000000003', 'm-alice-c', 'res-1', 'https://moodle.c.be/lineitems/1/lineitem'),
 ('11111111-0000-0000-0000-000000000001', 'm-bob', 'res-1', 'https://moodle.a.be/lineitems/9/lineitem'),
 -- A line for a Moodle account nobody linked: never returned.
 ('11111111-0000-0000-0000-000000000001', 'm-ghost', 'res-1', 'https://moodle.a.be/lineitems/7/lineitem');
-- Server-set marks (as record_verified_pass would): alice has two verified lessons, one plain done lesson.
alter table progress disable trigger user;
insert into progress(user_id, lesson_id, completed, completed_at, verified_at, verified_env) values
 ('00000000-0000-0000-0000-0000000000d1', 'navigation/pwd', true, now(), now(), 'linux'),
 ('00000000-0000-0000-0000-0000000000d1', 'navigation/ls', true, now(), now(), 'linux'),
 ('00000000-0000-0000-0000-0000000000d1', 'navigation/cd', true, now(), null, null),
 ('00000000-0000-0000-0000-0000000000d2', 'navigation/pwd', true, now(), null, null);
alter table progress enable trigger user;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.try(sql text) returns text language plpgsql as $$
begin
  execute sql;
  return '';
exception when others then
  return sqlerrm;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.check(jsonb_array_length(public.my_lti_grade_targets() -> 'targets') = 1, 'alice: one target (disabled platform and missing token URL left out)');
select pg_temp.check(public.my_lti_grade_targets() #>> '{targets,0,lineitem_url}' = 'https://moodle.a.be/lineitems/1/lineitem', 'alice: her own line');
select pg_temp.check(public.my_lti_grade_targets() #>> '{targets,0,auth_token_url}' = 'https://moodle.a.be/mod/lti/token.php', 'token URL returned');
select pg_temp.check(public.my_lti_grade_targets() -> 'verified' = '["navigation/ls", "navigation/pwd"]'::jsonb, 'alice: only server-verified lessons');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_temp.check(public.my_lti_grade_targets() #>> '{targets,0,lti_sub}' = 'm-bob', 'bob: his own line only');
select pg_temp.check(jsonb_array_length(public.my_lti_grade_targets() -> 'targets') = 1, 'bob: never alice''s or an unlinked line');
select pg_temp.check(public.my_lti_grade_targets() -> 'verified' = '[]'::jsonb, 'bob: a plain done lesson is not verified');

-- After unlinking, nothing is returned.
reset role;
delete from lti_account_links where lti_sub = 'm-bob';
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select pg_temp.check(public.my_lti_grade_targets() -> 'targets' = '[]'::jsonb, 'bob unlinked: no target');

-- No user, no answer; anon cannot call it.
select pg_temp.as_user('');
select pg_temp.check(public.my_lti_grade_targets() is null, 'no JWT: null');
reset role;
set role anon;
select pg_temp.check(pg_temp.try('select public.my_lti_grade_targets()') ~ 'permission denied', 'anon refused');
reset role;
