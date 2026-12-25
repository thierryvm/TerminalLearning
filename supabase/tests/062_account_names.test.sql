-- Migration 062: the name of an account reaches its profile, two people may
-- share it, and it cannot hide characters.
\set QUIET on
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.name_of(u text) returns text language sql as $$ select display_name from public.profiles where id = u::uuid $$;
create function pg_temp.fails(stmt text, why text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlerrm !~* why then raise exception 'FAIL: % refused for another reason: %', label, sqlerrm using errcode = 'TLF01'; end if;
    return;
  end;
  raise exception 'FAIL: % should be refused', label using errcode = 'TLF01';
end $$;

-- Two people with the same Google name, a GitHub account, an email account.
insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data,email_confirmed_at) values
 ('00000000-0000-0000-0000-0000000000d1','marie1@x.be','{"name":"Marie Dupont","full_name":"Marie Dupont"}','{"providers":["google"]}',now()),
 ('00000000-0000-0000-0000-0000000000d2','marie2@x.be','{"name":"Marie Dupont","full_name":"Marie Dupont"}','{"providers":["google"]}',now()),
 ('00000000-0000-0000-0000-0000000000d4','octo@x.be','{"user_name":"octo","full_name":"Real Name"}','{"providers":["github","email"]}',now()),
 ('00000000-0000-0000-0000-0000000000d3','sans.nom@x.be','{}','{"providers":["email"]}',now()),
 ('00000000-0000-0000-0000-0000000000f1','boss@tl','{}','{"providers":["email"]}',now());
insert into auth.identities(user_id, provider)
  select u.id, p from auth.users u, jsonb_array_elements_text(u.raw_app_meta_data->'providers') p;
select pg_temp.check((select count(*) from profiles where username = 'Marie Dupont') = 2, 'two people with one name');
select pg_temp.check(pg_temp.name_of('00000000-0000-0000-0000-0000000000d3') is null, 'no name chosen yet');

-- A sign-in with GitHub rewrites full_name: nobody sees more than the login.
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"full_name":"Real Name 2"}' where id = '00000000-0000-0000-0000-0000000000d4';
select pg_temp.check((select display_name is null and username = 'octo' from profiles where id = '00000000-0000-0000-0000-0000000000d4'), 'the real name of a GitHub account stays private');

-- The Profile page writes the account: the profile follows.
update auth.users set raw_user_meta_data = '{"chosen_name":"Noa Lambert"}' where id = '00000000-0000-0000-0000-0000000000d3';
select pg_temp.check(pg_temp.name_of('00000000-0000-0000-0000-0000000000d3') = 'Noa Lambert', 'the chosen name reaches the profile');
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"terminal_name":"noa","full_name":"Other"}' where id = '00000000-0000-0000-0000-0000000000d3';
select pg_temp.check(pg_temp.name_of('00000000-0000-0000-0000-0000000000d3') = 'Noa Lambert', 'another setting or a sign-in leaves the name alone');
update auth.users set raw_user_meta_data = jsonb_build_object('chosen_name', E'  Marie\u200B\u3164 \u202EDupont\n' || repeat('x', 200)) where id = '00000000-0000-0000-0000-0000000000d3';
select pg_temp.check(pg_temp.name_of('00000000-0000-0000-0000-0000000000d3') ~ '^Marie Dupont x+$', 'hidden characters are removed');
select pg_temp.check(length(pg_temp.name_of('00000000-0000-0000-0000-0000000000d3')) = 80, 'a name has 80 characters at most');
update auth.users set raw_user_meta_data = jsonb_build_object('chosen_name', E' \u200B ') where id = '00000000-0000-0000-0000-0000000000d3';
select pg_temp.check(pg_temp.name_of('00000000-0000-0000-0000-0000000000d3') is null, 'an empty name is no name');

-- Same cleaning for a direct request of the person.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
set role authenticated;
update profiles set display_name = E'Marie\u202E Dupont ', username = E'marie\u200Bd' where id = '00000000-0000-0000-0000-0000000000d1';
select pg_temp.fails($q$select clean_person_name('x')$q$, 'permission denied', 'a helper is not for clients');
reset role;
select pg_temp.check((select display_name = 'Marie Dupont' and username = 'maried' from profiles where id = '00000000-0000-0000-0000-0000000000d1'), 'a direct request is cleaned too');

-- The account named is the one looked at.
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-0000000000f1';
alter table profiles enable trigger prevent_role_escalation_trigger;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
create table public.t_ctx as select create_institution('École A') as id;
grant select on public.t_ctx to authenticated;
set role authenticated;
select pg_temp.check(preview_institution_admin((select id from t_ctx), 'marie2@x.be')->>'id' = '00000000-0000-0000-0000-0000000000d2', 'the preview gives the account id');
select pg_temp.fails($q$select name_institution_admin((select id from t_ctx), 'marie2@x.be', null)$q$, 'NOT_FOUND', 'naming without having looked');
select pg_temp.fails($q$select name_institution_admin((select id from t_ctx), 'marie2@x.be', '00000000-0000-0000-0000-0000000000d1')$q$, 'NOT_FOUND', 'another account than the one looked at');
select pg_temp.fails($q$select name_institution_admin((select id from t_ctx), 'octo@x.be', '00000000-0000-0000-0000-0000000000d4')$q$, 'INVALID_STATE', 'a password next to GitHub');
reset role;
update auth.users set encrypted_password = 'hash' where id = '00000000-0000-0000-0000-0000000000d1';
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-0000-0000-0000000000d5','deux@x.be',now());
insert into auth.identities(user_id, provider) values ('00000000-0000-0000-0000-0000000000d5','github'),('00000000-0000-0000-0000-0000000000d5','google');
select pg_temp.check(has_single_sign_in('00000000-0000-0000-0000-0000000000d2') and has_single_sign_in('00000000-0000-0000-0000-0000000000d3'), 'Google alone, or a password alone');
select pg_temp.check(not has_single_sign_in('00000000-0000-0000-0000-0000000000d1'), 'a password behind Google');
select pg_temp.check(not has_single_sign_in('00000000-0000-0000-0000-0000000000d5'), 'Google and GitHub');
set role authenticated;
select pg_temp.check((preview_institution_admin((select id from t_ctx), 'marie1@x.be')->>'single_sign_in') = 'false', 'the panel is told');
select pg_temp.check((preview_institution_admin((select id from t_ctx), 'marie1@x.be')->'providers') @> '["email","google"]', 'and names the password');
select pg_temp.check((select e->>'code' ~ '^EC[0-9A-F]{12}$' from jsonb_array_elements(list_institutions()) e), 'the super_admin reads the staff code');
select name_institution_admin((select id from t_ctx), 'marie2@x.be', '00000000-0000-0000-0000-0000000000d2');
reset role;
select pg_temp.check((select role from profiles where id = '00000000-0000-0000-0000-0000000000d2') = 'institution_admin', 'the account looked at gets the role');
set role anon;
select pg_temp.fails($q$select name_institution_admin((select id from t_ctx), 'marie2@x.be', null)$q$, 'permission denied', 'anon naming an admin');
reset role;
