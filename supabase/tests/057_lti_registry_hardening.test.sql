-- Migration 057: same-host login and key URLs, bounded deployment ids, gradebook lines forgotten on unlink.
-- Every check raises.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-0000-0000-0000000000e1','s1@x','{}');
insert into lti_platforms(id, label, issuer, client_id, auth_login_url, jwks_url, deployment_ids, enabled, auth_token_url) values
 ('11111111-0000-0000-0000-000000000001', 'Moodle A', 'https://moodle.a.be', 'clientA',
  'https://moodle.a.be/mod/lti/auth.php', 'https://moodle.a.be/mod/lti/certs.php', '{"1"}', true, 'https://moodle.a.be/mod/lti/token.php');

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

select pg_temp.check(pg_temp.try($q$update lti_platforms set jwks_url = 'https://evil.be/certs.php'$q$) ~ 'urls_same_host', 'key URL elsewhere refused');
select pg_temp.check(pg_temp.try($q$update lti_platforms set auth_login_url = 'https://moodle.a.be.evil.be/auth.php'$q$) ~ 'urls_same_host', 'look-alike login host refused');
select pg_temp.check(pg_temp.try($q$update lti_platforms set jwks_url = 'https://moodle.a.be/other/certs.php'$q$) = '', 'same host, other path accepted');
select pg_temp.check(pg_temp.try($q$update lti_platforms set deployment_ids = array[repeat('d', 256)]$q$) ~ 'deployment_ids_length', 'long deployment id refused');
select pg_temp.check(pg_temp.try($q$update lti_platforms set deployment_ids = array['1', repeat('d', 255)]$q$) = '', '255 characters accepted');

-- Unlinking forgets the gradebook lines of that Moodle account, and only those.
insert into lti_account_links(platform_id, lti_sub, user_id) values
 ('11111111-0000-0000-0000-000000000001', 'm-alice', '00000000-0000-0000-0000-0000000000e1');
insert into lti_ags_targets(platform_id, lti_sub, resource_link_id, lineitem_url) values
 ('11111111-0000-0000-0000-000000000001', 'm-alice', 'res-1', 'https://moodle.a.be/lineitems/1/lineitem'),
 ('11111111-0000-0000-0000-000000000001', 'm-alice', 'res-2', 'https://moodle.a.be/lineitems/2/lineitem'),
 ('11111111-0000-0000-0000-000000000001', 'm-other', 'res-1', 'https://moodle.a.be/lineitems/3/lineitem');
delete from lti_account_links where lti_sub = 'm-alice';
select pg_temp.check((select count(*) from lti_ags_targets where lti_sub = 'm-alice') = 0, 'alice''s lines forgotten');
select pg_temp.check((select count(*) from lti_ags_targets where lti_sub = 'm-other') = 1, 'other lines kept');

-- Deleting the account cascades to the link, then to the lines.
insert into lti_account_links(platform_id, lti_sub, user_id) values
 ('11111111-0000-0000-0000-000000000001', 'm-alice', '00000000-0000-0000-0000-0000000000e1');
insert into lti_ags_targets(platform_id, lti_sub, resource_link_id, lineitem_url) values
 ('11111111-0000-0000-0000-000000000001', 'm-alice', 'res-1', 'https://moodle.a.be/lineitems/1/lineitem');
delete from auth.users where id = '00000000-0000-0000-0000-0000000000e1';
select pg_temp.check((select count(*) from lti_ags_targets where lti_sub = 'm-alice') = 0, 'account deletion forgets the lines');
