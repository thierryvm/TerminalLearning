-- Migration 055: the gradebook line of a learner's launch, kept only on the platform's host.
-- Every check raises.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{}');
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
                               dep text default '1', exp_ms bigint default null, role text default 'learner', g text default null) returns jsonb language sql as $$
  select jsonb_build_object('v', 1, 'j', j, 'p', plat, 'b', pg_temp.bindhash(bind), 'i', iss, 'c', client, 'd', dep,
    'u', sub, 'r', role, 'x', 'course-7', 'l', 'res-1', 'g', g, 'e', coalesce(exp_ms, pg_temp.now_ms() + 600000)) $$;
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
create function pg_temp.line_of(s text) returns text language sql security definer as $$
  select lineitem_url from public.lti_ags_targets where lti_sub = s $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

\set alice '00000000-0000-0000-0000-0000000000c1'
\set bob   '00000000-0000-0000-0000-0000000000c2'
\set bind  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
\set line  'https://moodle.a.be/mod/lti/services.php/7/lineitems/3/lineitem?type_id=1'

-- The token endpoint must be https on the issuer's host.
select pg_temp.check(pg_temp.try('update lti_platforms set auth_token_url = ''https://moodle.a.be/mod/lti/token.php'' where label = ''Moodle A''') = '', 'token URL on the host');
select pg_temp.check(pg_temp.try('update lti_platforms set auth_token_url = ''https://evil.be/token'' where label = ''Moodle A''') ~ 'token_url_same_host', 'token URL elsewhere refused');
select pg_temp.check(pg_temp.try('update lti_platforms set auth_token_url = ''https://moodle.a.be.evil.be/token'' where label = ''Moodle A''') ~ 'token_url_same_host', 'look-alike host refused');

set role authenticated;

-- A learner's launch keeps its gradebook line.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'm-alice', :'bind', g => :'line')), :'bind') = '', 'alice links');
select pg_temp.check(pg_temp.line_of('m-alice') = :'line', 'line item kept');
-- A later launch with a new line updates it.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj02', 'm-alice', :'bind', g => :'line' || '&x=2')), :'bind') = '', 'alice relaunches');
select pg_temp.check(pg_temp.line_of('m-alice') = :'line' || '&x=2', 'line item updated');
-- A later launch without the grade service forgets the old line item.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj06', 'm-alice', :'bind')), :'bind') = '', 'alice relaunches without grades');
select pg_temp.check(pg_temp.line_of('m-alice') is null, 'stale line item removed');
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj07', 'm-alice', :'bind', g => :'line')), :'bind') = '', 'alice relaunches with grades');
-- A line on another host is never kept.
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj03', 'm-bob', :'bind', g => 'https://evil.be/lineitem')), :'bind') = '', 'bob links');
select pg_temp.check(pg_temp.line_of('m-bob') is null, 'foreign line item dropped');
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj04', 'm-bob', :'bind', g => 'http://moodle.a.be/lineitem')), :'bind') = '', 'bob relaunches');
select pg_temp.check(pg_temp.line_of('m-bob') is null, 'plain http line item dropped');
-- An instructor's launch keeps nothing (no score for teachers).
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj05', 'm-bob', :'bind', role => 'instructor', g => :'line')), :'bind') = '', 'bob as instructor');
select pg_temp.check(pg_temp.line_of('m-bob') is null, 'no line item for an instructor');

-- Closed to clients.
select pg_temp.as_user(:'alice');
select pg_temp.check(pg_temp.try('select * from public.lti_ags_targets') ~ 'permission denied', 'lti_ags_targets closed');
reset role;
