-- Migration 050: linking a Moodle account through a signed, single-use,
-- browser-bound launch ticket. Every check raises on failure.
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
create function pg_temp.try_link(u text, tk text, bind text) returns text language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  perform * from public.link_lti_account(tk, bind);
  return '';
exception when others then
  return sqlerrm;
end $$;
create function pg_temp.links() returns bigint language sql security definer as $$ select count(*) from public.lti_account_links $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

-- The SQL side computes exactly what Node computes (values from node:crypto).
select pg_temp.check(
  pg_temp.b64url(extensions.hmac(convert_to('lti-ticket|eyJ2IjoxfQ', 'UTF8'), convert_to(repeat('t', 40), 'UTF8'), 'sha256'))
    = 'gXYYYtwA2XzBa691BPdTsFcJZ4oLOcmXgJFZDHyxaSw', 'HMAC matches Node createHmac(...).digest(base64url)');
select pg_temp.check(pg_temp.bindhash(repeat('b', 43)) = '8BtXImJhrjdWuTk24cTmuEn5pbCTP6O5GEO_QZW52WQ',
  'bind hash matches Node sha256 base64url');
select pg_temp.check(pg_temp.b64url(convert_to('{"v":1,"u":"é?>"}', 'UTF8')) = 'eyJ2IjoxLCJ1Ijoiw6k_PiJ9',
  'payload encoding matches Node base64url');

\set alice '00000000-0000-0000-0000-0000000000c1'
\set bob   '00000000-0000-0000-0000-0000000000c2'
\set bindA 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
\set bindB 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'

set role authenticated;

-- Direct writes are closed: only the function links.
select pg_temp.as_user(:'alice');
do $$ begin
  insert into lti_account_links(platform_id, lti_sub, user_id)
    values ('11111111-0000-0000-0000-000000000001', 'moodle-42', '00000000-0000-0000-0000-0000000000c1');
  raise exception 'FAIL: a direct insert should be refused';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform * from lti_ticket_uses;
  raise exception 'FAIL: lti_ticket_uses should be unreadable';
exception when insufficient_privilege then null;
end $$;

-- Refusals that consume nothing.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA')), :'bindB') ~ 'browser_mismatch',
  'another browser (wrong bind cookie) is refused');
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA'), repeat('x', 40)), :'bindA') ~ 'invalid_ticket',
  'a ticket signed with another secret is refused');
-- Same signature, payload with one more character: the HMAC itself refuses it.
select pg_temp.check(pg_temp.try_link(:'alice',
  (select 'e' || t from pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA')) t), :'bindA') ~ 'invalid_ticket',
  'a tampered payload is refused');
select pg_temp.check(pg_temp.try_link(:'alice',
  pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA', exp_ms => pg_temp.now_ms() - 1)), :'bindA') ~ 'expired',
  'an expired ticket is refused');
select pg_temp.check(pg_temp.try_link(:'alice',
  pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA', dep => '9')), :'bindA') ~ 'platform_unavailable',
  'an unregistered deployment is refused');
select pg_temp.check(pg_temp.try_link(:'alice',
  pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA', iss => 'https://moodle.b.be')), :'bindA') ~ 'platform_unavailable',
  'a ticket mixing two registrations is refused');
select pg_temp.check(pg_temp.try_link('', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA')), :'bindA') ~ 'signed_out',
  'a signed-out caller is refused');
select pg_temp.check(pg_temp.links() = 0, 'no refusal created a link');

-- Alice links, in her own browser.
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA')), :'bindA') = '',
  'a valid ticket links');
select pg_temp.as_user(:'alice');
select pg_temp.check((select count(*) from lti_account_links) = 1, 'alice sees her link');
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj01', 'moodle-42', :'bindA')), :'bindA') ~ 'ticket_used',
  'the same ticket cannot be used twice');

-- A later launch of the same Moodle account is recognised.
select pg_temp.as_user(:'alice');
select pg_temp.check((select already_linked and course_role = 'learner' and context_id = 'course-7' and platform_label = 'Moodle A'
  from link_lti_account(pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj02', 'moodle-42', :'bindA')), :'bindA')),
  'a second launch is recognised as already linked');

-- Bob cannot take Alice's Moodle account, even with a valid ticket of his own browser.
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj03', 'moodle-42', :'bindB')), :'bindB') ~ 'linked_elsewhere',
  'a Moodle account linked to alice cannot be linked to bob');
select pg_temp.as_user(:'bob');
select pg_temp.check((select count(*) from lti_account_links) = 0, 'bob does not see alice''s link');
-- The refused ticket was not burnt (the whole call rolled back).
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj03', 'moodle-43', :'bindB')), :'bindB') = '',
  'bob links his own Moodle account');
-- One Moodle account per TL account and platform.
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj04', 'moodle-44', :'bindB')), :'bindB') ~ 'account_has_other_link',
  'bob cannot link a second Moodle account of the same platform');
-- The same sub on another platform is another person.
select pg_temp.check(pg_temp.try_link(:'bob', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj05', 'moodle-42', :'bindB',
  plat => '22222222-0000-0000-0000-000000000002', iss => 'https://moodle.b.be', client => 'clientB')), :'bindB') = '',
  'the same sub on platform B is a separate identity');

-- Bob unlinks himself; Alice cannot remove Bob's links.
select pg_temp.as_user(:'alice');
delete from lti_account_links where user_id = :'bob';
select pg_temp.check(pg_temp.links() = 3, 'alice cannot delete bob''s links');
select pg_temp.as_user(:'bob');
delete from lti_account_links where platform_id = '22222222-0000-0000-0000-000000000002';
select pg_temp.check(pg_temp.links() = 2, 'bob can unlink himself');

-- Disabling the platform stops new links at once.
reset role;
update lti_platforms set enabled = false where id = '11111111-0000-0000-0000-000000000001';
set role authenticated;
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj06', 'moodle-42', :'bindA')), :'bindA') ~ 'platform_unavailable',
  'a disabled platform links nobody');

-- Anonymous callers cannot call the function at all.
set role anon;
do $$ begin
  perform * from public.link_lti_account('a.b', 'c');
  raise exception 'FAIL: anon should not execute link_lti_account';
exception when insufficient_privilege then null;
end $$;

-- Without the Vault secret, nothing links.
reset role;
delete from vault.secrets where name = 'lti_ticket_hmac';
update lti_platforms set enabled = true;
set role authenticated;
select pg_temp.check(pg_temp.try_link(:'alice', pg_temp.ticket(pg_temp.claims('jjjjjjjjjjjjjjjjjjjj07', 'moodle-42', :'bindA')), :'bindA') ~ 'not_configured',
  'no secret, no link');
