-- Migration 064: the password given before an address was confirmed never works.
\set QUIET on
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.password_of(u text) returns text language sql as $$ select encrypted_password from auth.users where id = u::uuid $$;

insert into auth.users(id,email,encrypted_password,confirmation_sent_at,email_confirmed_at) values
 ('00000000-0000-0000-0000-0000000000a1','inscrit@x.be','first',now(),null),
 ('00000000-0000-0000-0000-0000000000a2','tableau.de.bord@x.be','first',null,null),
 ('00000000-0000-0000-0000-0000000000a3','ancien@x.be','first',now(),now());

update auth.users set last_sign_in_at = now(), email_confirmed_at = email_confirmed_at;
select pg_temp.check(pg_temp.password_of('00000000-0000-0000-0000-0000000000a1') = 'first', 'nothing changes before the address is confirmed');
select pg_temp.check(pg_temp.password_of('00000000-0000-0000-0000-0000000000a3') = 'first', 'an account already confirmed keeps its password');

update auth.users set email_confirmed_at = now() where email_confirmed_at is null;
select pg_temp.check(pg_temp.password_of('00000000-0000-0000-0000-0000000000a1') is null, 'confirming the address erases the first password');
select pg_temp.check(pg_temp.password_of('00000000-0000-0000-0000-0000000000a2') = 'first', 'an account created from the dashboard keeps its password');

update auth.users set encrypted_password = 'second' where id = '00000000-0000-0000-0000-0000000000a1';
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.check(pg_temp.password_of('00000000-0000-0000-0000-0000000000a1') = 'second', 'the password chosen afterwards stays');

select pg_temp.check(not has_function_privilege('anon', 'public.erase_first_password()', 'execute')
  and not has_function_privilege('authenticated', 'public.erase_first_password()', 'execute'), 'nobody calls it through the API');
