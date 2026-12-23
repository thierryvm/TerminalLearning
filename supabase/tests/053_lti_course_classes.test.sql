-- Migration 053: a Moodle course linked to a class; its learners join it on launch.
-- Every check raises.
\set QUIET on
alter table profiles disable trigger prevent_role_escalation_trigger;
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','t1@x','{}'),
 ('00000000-0000-0000-0000-0000000000a2','t2@x','{}'),
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{}');
update profiles set role='teacher' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id) values
 ('cccccccc-0000-0000-0000-000000000001','Bash 101','00000000-0000-0000-0000-0000000000a1'),
 ('cccccccc-0000-0000-0000-000000000002','Réseau','00000000-0000-0000-0000-0000000000a1'),
 ('cccccccc-0000-0000-0000-000000000003','Autre prof','00000000-0000-0000-0000-0000000000a2'),
 ('cccccccc-0000-0000-0000-000000000004','Archivée','00000000-0000-0000-0000-0000000000a1');
update classes set archived_at = now() where id = 'cccccccc-0000-0000-0000-000000000004';
-- A test secret (local throwaway database only).
insert into vault.secrets(name, secret) values ('lti_ticket_hmac', repeat('t', 40));
insert into lti_platforms(id, label, issuer, client_id, auth_login_url, jwks_url, deployment_ids, enabled) values
 ('11111111-0000-0000-0000-000000000001', 'Moodle A', 'https://moodle.a.be', 'clientA',
  'https://moodle.a.be/mod/lti/auth.php', 'https://moodle.a.be/mod/lti/certs.php', '{"1"}', true),
 ('22222222-0000-0000-0000-000000000002', 'Moodle B', 'https://moodle.b.be', 'clientB',
  'https://moodle.b.be/mod/lti/auth.php', 'https://moodle.b.be/mod/lti/certs.php', '{"1"}', true);

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.b64url(b bytea) returns text language sql immutable as $$
  select rtrim(translate(replace(encode(b, 'base64'), E'\n', ''), '+/', '-_'), '=') $$;
-- What api/lti/launch builds (src/lib/lti/oidc.ts seal('lti-ticket', …)).
create function pg_temp.ticket(t jsonb, secret text default repeat('t', 40)) returns text language sql as $$
  select p || '.' || pg_temp.b64url(extensions.hmac(convert_to('lti-ticket|' || p, 'UTF8'), convert_to(secret, 'UTF8'), 'sha256'))
    from (select pg_temp.b64url(convert_to(t::text, 'UTF8')) as p) x $$;
create function pg_temp.bindhash(b text) returns text language sql as $$
  select pg_temp.b64url(extensions.digest(convert_to(b, 'UTF8'), 'sha256')) $$;
create function pg_temp.now_ms() returns bigint language sql as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;
create function pg_temp.claims(j text, sub text, bind text, plat text default '11111111-0000-0000-0000-000000000001',
                               iss text default 'https://moodle.a.be', client text default 'clientA',
                               dep text default '1', exp_ms bigint default null, role text default 'learner', ctx text default 'course-7') returns jsonb language sql as $$
  select jsonb_build_object('v', 1, 'j', j, 'p', plat, 'b', pg_temp.bindhash(bind), 'i', iss, 'c', client, 'd', dep,
    'u', sub, 'r', role, 'x', ctx, 'l', 'res-1', 'e', coalesce(exp_ms, pg_temp.now_ms() + 600000)) $$;
-- '' when the call succeeds, else the error message.
create function pg_temp.try_link(u text, tk text, bind text, take boolean default false) returns text language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  perform * from public.link_lti_account(tk, bind, take);
  return '';
exception when others then
  return sqlerrm;
end $$;
create function pg_temp.owner_of(s text) returns uuid language sql security definer as $$ select user_id from public.lti_account_links where lti_sub = s $$;
grant execute on all functions in schema pg_temp to authenticated, anon;
create function pg_temp.try(sql text) returns text language plpgsql as $$
begin
  execute sql;
  return '';
exception when others then
  return sqlerrm;
end $$;
create function pg_temp.enrolled(s uuid, c uuid) returns boolean language sql security definer as $$
  select exists (select 1 from public.class_enrollments where student_id = s and class_id = c) $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

\set t1 '00000000-0000-0000-0000-0000000000a1'
\set t2 '00000000-0000-0000-0000-0000000000a2'
\set s1 '00000000-0000-0000-0000-0000000000c1'
\set s2 '00000000-0000-0000-0000-0000000000c2'
\set bash '''cccccccc-0000-0000-0000-000000000001'''
\set bind 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
\set role_i '''instructor'''

set role authenticated;

-- A learner launches before the teacher has linked the course: no class yet.
select pg_temp.check(pg_temp.try_link(:'s1', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'm-s1', :'bind')), :'bind') = '', 'learner links');
select pg_temp.check((select state = 'not_linked_yet' and platform_label = 'Moodle A' from get_my_lti_course()), 'learner: course not linked yet');
select pg_temp.check(pg_temp.try('select * from public.link_lti_course(' || quote_literal(:bash) || '::uuid)') ~ 'no_course_launch',
  'a learner launch does not let anyone link the course');

-- Teacher 1 launches as instructor and links the course to Bash 101.
select pg_temp.check(pg_temp.try_link(:'t1', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj02', 'm-t1', :'bind', role => 'instructor')), :'bind') = '', 'teacher links');
select pg_temp.check((select state = 'unlinked' and course_role = 'instructor' from get_my_lti_course()), 'teacher: course to link');
select pg_temp.check(pg_temp.try('select * from public.link_lti_course(''cccccccc-0000-0000-0000-000000000003''::uuid)') ~ 'not_your_class',
  'not another teacher''s class');
select pg_temp.check(pg_temp.try('select * from public.link_lti_course(''cccccccc-0000-0000-0000-000000000004''::uuid)') ~ 'not_your_class',
  'not an archived class');
select pg_temp.check((select class_name = 'Bash 101' from link_lti_course(:bash::uuid)), 'linked to Bash 101');
select pg_temp.check((select state = 'linked' and class_name = 'Bash 101' from get_my_lti_course()), 'teacher sees the link');
-- Linking again to another of their classes moves it.
select pg_temp.check((select class_name = 'Réseau' from link_lti_course('cccccccc-0000-0000-0000-000000000002'::uuid)), 'moved to Réseau');
select pg_temp.check((select class_name = 'Bash 101' from link_lti_course(:bash::uuid)), 'back to Bash 101');

-- The learner launches again: enrolled in Bash 101, no code needed.
select pg_temp.check(pg_temp.try_link(:'s1', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj03', 'm-s1', :'bind')), :'bind') = '', 'learner relaunches');
select pg_temp.check(pg_temp.enrolled(:'s1', :bash::uuid), 'learner enrolled');
select pg_temp.check((select state = 'linked' and class_name = 'Bash 101' from get_my_lti_course()), 'learner sees the class');
-- A learner of another course is not enrolled.
select pg_temp.check(pg_temp.try_link(:'s2', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj04', 'm-s2', :'bind', ctx => 'course-8')), :'bind') = '', 'other course');
select pg_temp.check(not pg_temp.enrolled(:'s2', :bash::uuid), 'other course: not enrolled');

-- Teacher 2 cannot take the course over, even as an instructor of it.
select pg_temp.check(pg_temp.try_link(:'t2', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj05', 'm-t2', :'bind', role => 'instructor')), :'bind') = '', 't2 links');
select pg_temp.check((select state = 'elsewhere' and class_name is null from get_my_lti_course()), 't2 does not see the other class');
select pg_temp.check(pg_temp.try('select * from public.link_lti_course(''cccccccc-0000-0000-0000-000000000003''::uuid)') ~ 'course_linked_elsewhere',
  'course stays with teacher 1');

-- A student removed from the class is not put back by the next launch.
reset role;
delete from class_enrollments where student_id = :'s1';
set role authenticated;
select pg_temp.check(pg_temp.try_link(:'s1', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj07', 'm-s1', :'bind')), :'bind') = '', 's1 relaunches after removal');
select pg_temp.check(not pg_temp.enrolled(:'s1', :bash::uuid), 'a removal sticks');
select pg_temp.check((select state = 'not_member' and class_name is null from get_my_lti_course()), 'removed learner: not a member, no name');

-- A teacher account launching as a Moodle learner is not enrolled as a student.
select pg_temp.check(pg_temp.try_link(:'t2', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj08', 'm-t2', :'bind')), :'bind') = '', 't2 as learner');
select pg_temp.check(not pg_temp.enrolled(:'t2', :bash::uuid), 'teachers are not auto-enrolled');

-- A Moodle instructor whose account is a student cannot link, and is told why.
select pg_temp.check(pg_temp.try_link(:'s2', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj09', 'm-s2', :'bind', role => 'instructor', ctx => 'course-9')), :'bind') = '', 's2 as instructor');
select pg_temp.check((select state = 'not_a_teacher' from get_my_lti_course()), 'student account: not a teacher');
select pg_temp.check(pg_temp.try('select * from public.link_lti_course(' || quote_literal(:bash) || '::uuid)') ~ 'not_a_teacher', 'student account cannot link');

-- Unlinking the Moodle account drops what its launches proved.
delete from lti_account_links where user_id = :'s2';
select pg_temp.check((select count(*) from get_my_lti_course()) = 0, 'unlink drops the course grant');

-- An expired grant proves nothing any more.
reset role;
update lti_course_grants set expires_at = now() - interval '1 second' where user_id = :'t1';
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.check(pg_temp.try('select * from public.link_lti_course(' || quote_literal(:bash) || '::uuid)') ~ 'no_course_launch', 'expired grant');
select pg_temp.check((select count(*) from get_my_lti_course()) = 0, 'no course after expiry');

-- An archived class frees the course for its teacher's next choice; learners are no longer enrolled into it.
reset role;
update classes set archived_at = now() where id = :bash;
set role authenticated;
select pg_temp.check(pg_temp.try_link(:'s2', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj06', 'm-s2', :'bind')), :'bind') = '', 's2 launches from course-7');
select pg_temp.check(not pg_temp.enrolled(:'s2', :bash::uuid), 'no enrolment into an archived class');
select pg_temp.check((select state = 'not_linked_yet' from get_my_lti_course()), 'archived link reads as not linked');
reset role;

-- The tables and the core function are closed to clients.
set role authenticated;
select pg_temp.as_user(:'t1');
select pg_temp.check(pg_temp.try('select * from public.lti_course_classes') ~ 'permission denied', 'lti_course_classes closed');
select pg_temp.check(pg_temp.try('select * from public.lti_course_grants') ~ 'permission denied', 'lti_course_grants closed');
select pg_temp.check(pg_temp.try('select * from public.lti_course_enrolments') ~ 'permission denied', 'lti_course_enrolments closed');
select pg_temp.check(pg_temp.try('select * from public.lti_link_account_core(''a.b'', ''c'', false)') ~ 'permission denied', 'core closed');
set role anon;
select pg_temp.check(pg_temp.try('select * from public.get_my_lti_course()') ~ 'permission denied', 'anon: no course');
select pg_temp.check(pg_temp.try('select * from public.link_lti_course(''cccccccc-0000-0000-0000-000000000002''::uuid)') ~ 'permission denied', 'anon: no link');
reset role;
