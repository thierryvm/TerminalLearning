-- Migration 061: a removed Moodle leaves a trace, and a transaction setting
-- alone opens neither the verified passes nor the invitation codes.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000f1','boss@tl','{"name":"Super"}'),
 ('00000000-0000-0000-0000-0000000000a1','t@x','{"name":"Prof"}'),
 ('00000000-0000-0000-0000-0000000000c1','s@x','{"name":"Eleve"}');
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000f1';
update profiles set role='teacher' where id='00000000-0000-0000-0000-0000000000a1';
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id) values ('cccccccc-0000-0000-0000-000000000001','Classe','00000000-0000-0000-0000-0000000000a1');
insert into lti_platforms(id,label,issuer,client_id,auth_login_url,jwks_url)
values ('dddddddd-0000-0000-0000-000000000001','Moodle A','https://moodle.a.be','c','https://moodle.a.be/a','https://moodle.a.be/k');
insert into lti_account_links(platform_id,lti_sub,user_id) values ('dddddddd-0000-0000-0000-000000000001','42','00000000-0000-0000-0000-0000000000c1');
delete from admin_audit_log;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000f1',false);
delete from lti_platforms where id='dddddddd-0000-0000-0000-000000000001';
select pg_temp.check((select count(*) from admin_audit_log where action='delete_lti_platform' and actor_id=auth.uid()
  and metadata->>'label'='Moodle A' and (metadata->>'account_links')::int=1) = 1, 'the removal is logged with what went with it');

-- The setting that record_verified_pass() uses, set by the learner themself.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000c1',false);
select set_config('tl.recording_verified_pass','on',false);
insert into progress(user_id,lesson_id,completed,verified_at,verified_env) values (auth.uid(),'navigation/pwd',true,now(),'linux');
select pg_temp.check((select verified_at is null from progress where user_id=auth.uid()), 'a learner cannot verify their own lesson, setting or not');
update progress set verified_at=now(), verified_env='linux' where user_id=auth.uid();
select pg_temp.check((select verified_at is null from progress where user_id=auth.uid()), 'nor by an update');

-- Same for the invitation code.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false);
select set_config('app.in_regenerate_invitation_code','true',false);
do $$ begin
  update classes set invitation_code='000000000000' where id='cccccccc-0000-0000-0000-000000000001';
  raise exception 'FAIL: a chosen invitation code should be refused' using errcode='TLF01';
exception when insufficient_privilege then null; end $$;
select set_config('app.in_regenerate_invitation_code','',false);
select pg_temp.check(regenerate_invitation_code('cccccccc-0000-0000-0000-000000000001') ~ '^[0-9a-f]{12}$', 'the function still renews a code');
update classes set name='Classe 2' where id='cccccccc-0000-0000-0000-000000000001';
select pg_temp.check((select name from classes) = 'Classe 2', 'a teacher still renames their class');
