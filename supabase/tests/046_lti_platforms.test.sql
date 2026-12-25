-- Migration 046: who registers an LTI platform, and what the OIDC endpoints
-- may read of it. Every check raises on failure.
\set QUIET on
alter table profiles disable trigger prevent_role_escalation_trigger;
insert into institutions(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','A'),('bbbbbbbb-0000-0000-0000-000000000001','B');
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000d1','sa@x','{}'),
 ('00000000-0000-0000-0000-0000000000a3','ia@x','{}'),
 ('00000000-0000-0000-0000-0000000000b3','ib@x','{}'),
 ('00000000-0000-0000-0000-0000000000a1','t1@x','{}');
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000d1';
update profiles set role='institution_admin', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000a3';
update profiles set role='institution_admin', institution_id='bbbbbbbb-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000b3';
update profiles set role='teacher', institution_id='aaaaaaaa-0000-0000-0000-000000000001' where id='00000000-0000-0000-0000-0000000000a1';
alter table profiles enable trigger prevent_role_escalation_trigger;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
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

set role authenticated;

-- The super_admin registers school A's Moodle (disabled by default) and enables it.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
insert into lti_platforms(label, institution_id, issuer, client_id, auth_login_url, jwks_url, deployment_ids)
values ('Moodle A', 'aaaaaaaa-0000-0000-0000-000000000001', 'https://moodle.a.be', 'clientA',
        'https://moodle.a.be/mod/lti/auth.php', 'https://moodle.a.be/mod/lti/certs.php', '{"1"}');
select pg_temp.check((select enabled from lti_platforms) = false, 'a new platform starts disabled');
select pg_temp.check((select count(*) from lti_platform_config('https://moodle.a.be', 'clientA')) = 0, 'a disabled platform is invisible to the endpoints');
update lti_platforms set enabled = true;

-- Bad URLs never get in (SSRF: the endpoints fetch these).
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','http://moodle.x.be','c','https://moodle.x.be/a','https://moodle.x.be/k')$q$,
  'lti_platforms_issuer_https', 'an http issuer');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://moodle.x.be','c','https://moodle.x.be/a','https://u@moodle.x.be/k')$q$,
  'lti_platforms_jwks_url_https', 'a jwks URL with credentials');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://moodle.x.be','c','javascript:alert(1)','https://moodle.x.be/k')$q$,
  'lti_platforms_auth_url_https', 'a javascript: login URL');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://moodle.x.be','c','https://moodle.x.be/a','https://169.254.169.254/latest')$q$,
  'lti_platforms_jwks_url_https', 'a jwks URL on an IP literal');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://moodle.x.be','c','https://moodle.x.be/a','https://moodle.x.be:8443/k')$q$,
  'lti_platforms_jwks_url_https', 'a jwks URL with a port');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://moodle.x.be','c','https://moodle.x.be/a','https://api.localhost/k')$q$,
  'lti_platforms_jwks_url_https', 'a jwks URL on localhost');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://intranet','c','https://moodle.x.be/a','https://moodle.x.be/k')$q$,
  'lti_platforms_issuer_https', 'an undotted host');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://moodle.x.be','c','https://moodle.x.be/a','https://db.internal/k')$q$,
  'lti_platforms_jwks_url_https', 'a .internal host');
select pg_temp.fails('00000000-0000-0000-0000-0000000000d1',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url, deployment_ids) values ('x','https://moodle.x.be','c','https://moodle.x.be/a','https://moodle.x.be/k','{""}')$q$,
  'lti_platforms_deployments_bounded', 'an empty deployment id');

-- Nobody else writes.
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3',
  $q$insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url) values ('x','https://moodle.x.be','c','https://moodle.x.be/a','https://moodle.x.be/k')$q$,
  'row-level security', 'an institution_admin registering a platform');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3',
  $q$update lti_platforms set jwks_url = 'https://evil.example/k'$q$, 'no row', 'an institution_admin changing the key URL');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $q$update lti_platforms set enabled = false$q$, 'no row', 'a teacher changing a platform');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3',
  $q$delete from lti_platforms$q$, 'no row', 'an institution_admin removing its platform (admin panel « Retirer »)');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1',
  $q$delete from lti_platforms$q$, 'no row', 'a teacher removing a platform');

-- Reading the table.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check((select count(*) from lti_platforms) = 1, 'the institution_admin of school A sees its platform');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b3');
select pg_temp.check((select count(*) from lti_platforms) = 0, 'the institution_admin of school B does not');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from lti_platforms) = 0, 'a teacher does not');

-- What anon (the endpoints) can read.
reset role;
set role anon;
select pg_temp.as_user('');
select pg_temp.fails('', $q$select * from lti_platforms$q$, 'permission denied', 'anon reading the table');
select pg_temp.check((select jwks_url from lti_platform_config('https://moodle.a.be', 'clientA')) = 'https://moodle.a.be/mod/lti/certs.php', 'anon reads one enabled platform by issuer and client');
select pg_temp.check((select client_id from lti_platform_config('https://moodle.a.be')) = 'clientA', 'client_id may be omitted when the issuer is unique');
select pg_temp.check((select id from lti_platform_config('https://moodle.a.be', 'clientA')) is not null, 'the platform id is returned (account links key on it)');
select pg_temp.check((select count(*) from lti_platform_config('https://moodle.a.be', 'clientA')) = 1, 'exactly one row for issuer + client');
select pg_temp.check((select count(*) from lti_platform_config('https://moodle.a.be', 'other')) = 0, 'a wrong client_id finds nothing');
select pg_temp.check((select count(*) from lti_platform_config('https://moodle.b.be', 'clientA')) = 0, 'a wrong issuer finds nothing');

-- Two registrations for one issuer: no guess without client_id.
reset role;
insert into lti_platforms(label, issuer, client_id, auth_login_url, jwks_url, enabled)
values ('Moodle A bis', 'https://moodle.a.be', 'clientA2', 'https://moodle.a.be/mod/lti/auth.php', 'https://moodle.a.be/mod/lti/certs.php', true);
set role anon;
select pg_temp.check((select count(*) from lti_platform_config('https://moodle.a.be')) = 0, 'no guess between two registrations');
select pg_temp.check((select client_id from lti_platform_config('https://moodle.a.be', 'clientA2')) = 'clientA2', 'the named one is found');

-- The super_admin removes a registration (admin panel « Retirer »).
reset role;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
delete from lti_platforms where client_id = 'clientA2';
select pg_temp.check((select count(*) from lti_platforms where issuer = 'https://moodle.a.be') = 1, 'the super_admin removes one registration, the other stays');
