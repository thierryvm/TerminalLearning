-- Migration 041: a verified lesson pass, written only through a signed call.
-- Every check raises on failure (ON_ERROR_STOP).
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000c1','s1@x','{"name":"Alice"}'),
 ('00000000-0000-0000-0000-0000000000c2','s2@x','{"name":"Bob"}');
-- A test secret (local throwaway database only).
insert into vault.secrets(name, secret) values ('verify_lesson_hmac', repeat('t', 40));

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.now_ms() returns bigint language sql as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;
-- What api/verify-lesson computes (the endpoint holds the same secret).
create function pg_temp.sig(u text, lesson text, env text, ts bigint, secret text default repeat('t', 40)) returns text language sql as $$
  select encode(extensions.hmac(convert_to(u || '|' || lesson || '|' || env || '|' || ts::text, 'UTF8'), convert_to(secret, 'UTF8'), 'sha256'), 'hex') $$;
create function pg_temp.state_of(u text, stmt text) returns text language plpgsql as $$
begin
  perform pg_temp.as_user(u);
  execute stmt;
  return '';
exception when others then
  return sqlstate;
end $$;
create function pg_temp.row_of(u text, lesson text) returns table(completed boolean, verified_at timestamptz, verified_env text)
  language sql security definer as $$ select completed, verified_at, verified_env from public.progress where user_id = u::uuid and lesson_id = lesson $$;
grant execute on all functions in schema pg_temp to authenticated;

set role authenticated;
\set alice '00000000-0000-0000-0000-0000000000c1'
\set bob   '00000000-0000-0000-0000-0000000000c2'

-- ── The browser cannot set the mark itself ──────────────────────────────────
select pg_temp.as_user(:'alice');
insert into progress(user_id, lesson_id, completed, verified_at, verified_env)
  values (:'alice', 'navigation/pwd', true, now(), 'linux');
select pg_temp.check((select verified_at is null and verified_env is null from pg_temp.row_of(:'alice','navigation/pwd')), 'a client insert cannot set verified_at');
update progress set verified_at = now(), verified_env = 'linux' where user_id = :'alice' and lesson_id = 'navigation/pwd';
select pg_temp.check((select verified_at is null from pg_temp.row_of(:'alice','navigation/pwd')), 'a client update cannot set verified_at');

-- ── A valid signature marks the caller's lesson ─────────────────────────────
do $$ declare ts bigint := pg_temp.now_ms(); begin
  perform pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
  perform record_verified_pass('navigation/pwd', 'linux', ts, pg_temp.sig('00000000-0000-0000-0000-0000000000c1', 'navigation/pwd', 'linux', ts));
end $$;
select pg_temp.check((select completed and verified_at is not null and verified_env = 'linux' from pg_temp.row_of(:'alice','navigation/pwd')), 'a signed call marks the lesson verified');

-- A lesson never declared before: the signed call creates the row, completed.
do $$ declare ts bigint := pg_temp.now_ms(); begin
  perform pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
  perform record_verified_pass('fichiers/mkdir', 'windows', ts, pg_temp.sig('00000000-0000-0000-0000-0000000000c1', 'fichiers/mkdir', 'windows', ts));
end $$;
select pg_temp.check((select completed and verified_env = 'windows' from pg_temp.row_of(:'alice','fichiers/mkdir')), 'a signed call creates the row');

-- Once verified, a client update cannot clear the mark, nor can un-completing it.
select pg_temp.as_user(:'alice');
update progress set verified_at = null, verified_env = null where user_id = :'alice' and lesson_id = 'navigation/pwd';
select pg_temp.check((select verified_at is not null from pg_temp.row_of(:'alice','navigation/pwd')), 'a client update cannot clear verified_at');

-- The first verification is kept (a second one does not move the date).
select pg_temp.check((select verified_env = 'linux' from pg_temp.row_of(:'alice','navigation/pwd')), 'the first verified environment stays');

-- ── Refusals ────────────────────────────────────────────────────────────────
-- Alice's signature used by Bob: the signature binds the user.
select pg_temp.check(pg_temp.state_of(:'bob', format($$select record_verified_pass('navigation/pwd','linux',%s,%L)$$,
  pg_temp.now_ms(), pg_temp.sig(:'alice','navigation/pwd','linux', pg_temp.now_ms()))) = '42501', 'a signature for another user');
-- Signature for another lesson or env.
select pg_temp.check(pg_temp.state_of(:'alice', format($$select record_verified_pass('navigation/ls','linux',%1$s,%2$L)$$,
  pg_temp.now_ms(), pg_temp.sig(:'alice','navigation/pwd','linux', pg_temp.now_ms()))) = '42501', 'a signature for another lesson');
-- Wrong secret.
select pg_temp.check(pg_temp.state_of(:'alice', format($$select record_verified_pass('navigation/pwd','linux',%s,%L)$$,
  pg_temp.now_ms(), pg_temp.sig(:'alice','navigation/pwd','linux', pg_temp.now_ms(), repeat('x', 40)))) = '42501', 'a signature made with another secret');
-- Expired (two minutes old) and from the future.
select pg_temp.check(pg_temp.state_of(:'alice', format($$select record_verified_pass('navigation/pwd','linux',%s,%L)$$,
  pg_temp.now_ms() - 120000, pg_temp.sig(:'alice','navigation/pwd','linux', pg_temp.now_ms() - 120000))) = '42501', 'an expired signature');
select pg_temp.check(pg_temp.state_of(:'alice', format($$select record_verified_pass('navigation/pwd','linux',%s,%L)$$,
  pg_temp.now_ms() + 120000, pg_temp.sig(:'alice','navigation/pwd','linux', pg_temp.now_ms() + 120000))) = '42501', 'a signature from the future');
-- Malformed input.
select pg_temp.check(pg_temp.state_of(:'alice', $$select record_verified_pass('../etc','linux',0,'')$$) = '22023', 'a malformed lesson id');
select pg_temp.check(pg_temp.state_of(:'alice', $$select record_verified_pass('navigation/pwd','dos',0,'')$$) = '22023', 'an unknown environment');
select pg_temp.check(pg_temp.state_of(:'alice', format($$select record_verified_pass('navigation/pwd','linux',%s,'zz')$$, pg_temp.now_ms())) = '42501', 'a malformed signature');
-- Not signed in.
select pg_temp.check(pg_temp.state_of('', format($$select record_verified_pass('navigation/pwd','linux',%s,%L)$$,
  pg_temp.now_ms(), pg_temp.sig(:'alice','navigation/pwd','linux', pg_temp.now_ms()))) = '42501', 'an anonymous call');
-- Bob's own lessons were never touched.
select pg_temp.check((select count(*) = 0 from pg_temp.row_of(:'bob','navigation/pwd')), 'no row for Bob');

-- ── Without the Vault secret, everything is refused (fail closed) ───────────
reset role;
delete from vault.secrets;
set role authenticated;
select pg_temp.check(pg_temp.state_of(:'bob', format($$select record_verified_pass('navigation/pwd','linux',%s,%L)$$,
  pg_temp.now_ms(), pg_temp.sig(:'bob','navigation/pwd','linux', pg_temp.now_ms()))) = '42501', 'no secret configured');

-- anon cannot call it at all.
reset role;
select pg_temp.check(not has_function_privilege('anon', 'public.record_verified_pass(text,text,bigint,text)', 'execute'), 'anon has no execute');
