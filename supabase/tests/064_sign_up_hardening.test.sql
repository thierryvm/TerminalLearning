-- Migration 064: whoever signs up with an address that is not theirs leaves
-- nothing behind, neither a password nor a name, and cannot take it over later.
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

-- Names.
insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values
 ('00000000-0000-0000-0000-0000000000b1','nom@x.be','{"name":"Faux Nom","user_name":"faux","chosen_name":"Faux","age_confirmed":true}','{"provider":"email","providers":["email"]}'),
 ('00000000-0000-0000-0000-0000000000b2','age@x.be','{"name":"Faux Nom"}','{"provider":"email","providers":["email"]}'),
 ('00000000-0000-0000-0000-0000000000b3','google@x.be','{"name":"Marie Dupont"}','{"provider":"google","providers":["google"]}');
select pg_temp.check((select raw_user_meta_data = '{"age_confirmed": true}' from auth.users where id = '00000000-0000-0000-0000-0000000000b1'), 'only the answer to the age question stays');
select pg_temp.check((select username is null and display_name is null and age_confirmed_at is not null from profiles where id = '00000000-0000-0000-0000-0000000000b1'), 'the profile has no name, and knows the age answer');
select pg_temp.check((select username is null and age_confirmed_at is null from profiles where id = '00000000-0000-0000-0000-0000000000b2'), 'no answer about the age is made up');
select pg_temp.check((select username = 'Marie Dupont' from profiles where id = '00000000-0000-0000-0000-0000000000b3'), 'a Google account keeps its name');
-- GoTrue writes the same fields again before the address is confirmed.
update auth.users set raw_user_meta_data = '{"sub":"1","email":"nom@x.be","name":"Faux Nom","chosen_name":"Faux","age_confirmed":true}' where id = '00000000-0000-0000-0000-0000000000b1';
select pg_temp.check((select raw_user_meta_data = '{"sub":"1","email":"nom@x.be","age_confirmed":true}' from auth.users where id = '00000000-0000-0000-0000-0000000000b1'), 'nor when they are written again');
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000b1';
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"chosen_name":"Noa"}' where id = '00000000-0000-0000-0000-0000000000b1';
select pg_temp.check((select display_name = 'Noa' from profiles where id = '00000000-0000-0000-0000-0000000000b1'), 'the name chosen afterwards is kept');

-- Address.
update auth.users set email_change = 'Victime@x.be' where id = '00000000-0000-0000-0000-0000000000a3';
do $$
begin
  update auth.users set email = 'victime@x.be', email_change = '' where id = '00000000-0000-0000-0000-0000000000a3';
  raise exception 'FAIL: an account cannot take the address of someone else' using errcode = 'TLF01';
exception when insufficient_privilege then null;
end $$;
select pg_temp.check((select email = 'ancien@x.be' from auth.users where id = '00000000-0000-0000-0000-0000000000a3'), 'the account keeps its address');
update auth.users set email = 'corrige@x.be' where id = '00000000-0000-0000-0000-0000000000a2';
select pg_temp.check((select email = 'corrige@x.be' from auth.users where id = '00000000-0000-0000-0000-0000000000a2'), 'the dashboard can still correct an address');

select pg_temp.check(not has_function_privilege(r, f, 'execute'), f || ' cannot be called by ' || r)
  from unnest(array['anon', 'authenticated']) r,
       unnest(array['public.erase_first_password()', 'public.keep_age_answer_only()', 'public.refuse_address_change()']) f;
