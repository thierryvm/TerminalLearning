-- Migration 052: the owner of a Moodle account takes back a link made to the
-- wrong Terminal Learning account, and sees their links. Every check raises.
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
                               dep text default '1', exp_ms bigint default null) returns jsonb language sql as $$
  select jsonb_build_object('v', 1, 'j', j, 'p', plat, 'b', pg_temp.bindhash(bind), 'i', iss, 'c', client, 'd', dep,
    'u', sub, 'r', 'learner', 'x', 'course-7', 'l', 'res-1', 'e', coalesce(exp_ms, pg_temp.now_ms() + 600000)) $$;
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

\set alice '00000000-0000-0000-0000-0000000000c1'
\set bob   '00000000-0000-0000-0000-0000000000c2'
\set bindA 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
\set bindB 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'

set role authenticated;

-- Alice's session was left open: Bob's Moodle account (moodle-7) got linked to Alice.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-7', :'bindA')), :'bindA') = '',
  'setup: the wrong link');

-- Bob launches from Moodle in his own browser, signed in as himself.
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj02', 'moodle-7', :'bindB')), :'bindB') ~ 'linked_elsewhere',
  'without asking, the link is not moved');
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj02', 'moodle-7', :'bindB')), :'bindA', true) ~ 'browser_mismatch',
  'taking over still needs the launch browser');
select pg_temp.as_user(:'bob');
select pg_temp.check((select taken_over and not already_linked and platform_label = 'Moodle A'
  from link_lti_account(pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj02', 'moodle-7', :'bindB')), :'bindB', true)),
  'the holder of the Moodle account takes the link back');
select pg_temp.check(pg_temp.owner_of('moodle-7') = :'bob', 'the link now belongs to bob');
reset role;
select pg_temp.check((select taken_over_at is not null from public.lti_account_links where lti_sub = 'moodle-7'),
  'the take-over is dated');
select pg_temp.check((select count(*) = 1 and min(previous_user_id::text) = :'alice' and min(new_user_id::text) = :'bob'
  from public.lti_link_takeovers where lti_sub = 'moodle-7'), 'the take-over is recorded with both accounts');

-- Alice cannot take it back with a launch of a Moodle account that is not hers.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj03', 'moodle-8', :'bindA')), :'bindA') = '',
  'alice links her own Moodle account');
select pg_temp.check(pg_temp.owner_of('moodle-7') = :'bob', 'and moodle-7 stays with bob');

-- One Moodle account per TL account and platform, take-over included.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj04', 'moodle-7', :'bindA')), :'bindA', true) ~ 'account_has_other_link',
  'a take-over cannot give one account two Moodle identities');
select pg_temp.check(pg_temp.owner_of('moodle-7') = :'bob', 'refused take-over changed nothing');

-- Each user lists their own links, with the school's name.
select pg_temp.as_user(:'alice');
select pg_temp.check((select count(*) = 1 and min(platform_label) = 'Moodle A' from get_my_lti_links()), 'alice sees one link, named');
select pg_temp.as_user(:'bob');
select pg_temp.check((select count(*) from get_my_lti_links()) = 1, 'bob sees his own link only');
select pg_temp.as_user('');
select pg_temp.check((select count(*) from get_my_lti_links()) = 0, 'nobody signed in sees nothing');

-- Nobody signed in reads or deletes the take-over journal or another user's link.
set role authenticated;
select pg_temp.as_user(:'alice');
do $$ begin
  perform * from public.lti_link_takeovers;
  raise exception 'FAIL: a user should not read lti_link_takeovers';
exception when insufficient_privilege then null;
end $$;
delete from public.lti_account_links where lti_sub = 'moodle-7';
reset role;
select pg_temp.check(pg_temp.owner_of('moodle-7') = :'bob', 'alice cannot delete bob''s link');

set role anon;
do $$ begin
  perform * from public.link_lti_account('x.y', 'z', true);
  raise exception 'FAIL: anon should not execute link_lti_account';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform * from public.get_my_lti_links();
  raise exception 'FAIL: anon should not execute get_my_lti_links';
exception when insufficient_privilege then null;
end $$;
