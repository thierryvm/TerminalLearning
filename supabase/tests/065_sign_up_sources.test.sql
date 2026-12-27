-- Migration 065: anyone adds to the counter of /reels, only a super_admin reads
-- it, and it never shows more sign-ups than there were accounts.
\set QUIET on
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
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

insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data,email_confirmed_at) values
 ('00000000-0000-0000-0000-0000000000a1','eleve@x.be','{}','{"providers":["email"]}',now()),
 ('00000000-0000-0000-0000-0000000000a2','eleve2@x.be','{}','{"providers":["email"]}',now()),
 ('00000000-0000-0000-0000-0000000000f1','boss@tl','{}','{"providers":["email"]}',now());
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-0000000000f1';
alter table profiles enable trigger prevent_role_escalation_trigger;
update profiles set created_at = now() - interval '14 days' where id = '00000000-0000-0000-0000-0000000000a2';

-- Counting begins with a full week: until its Monday, nothing is added.
select pg_temp.check((select count(*) = 1 and bool_and(extract(isodow from week) = 1
  and week - (now() at time zone 'Europe/Brussels')::date between 0 and 6) from sign_up_sources), 'the first week is a full one');
update sign_up_sources set week = date_trunc('week', now() at time zone 'Europe/Brussels')::date + 7;
set role anon;
select count_sign_up('reels');
reset role;
select pg_temp.check((select count(*) = 1 and sum(times) = 0 from sign_up_sources), 'nothing before the first week');
update sign_up_sources set week = week - 7;

-- A visitor whose address is not confirmed yet.
set role anon;
select count_sign_up('reels');
-- What is not a source is dropped.
select count_sign_up('eleve@x.be');
select count_sign_up('');
select count_sign_up(null);
select pg_temp.fails($q$select * from sign_up_sources$q$, 'permission denied', 'a visitor reading the table');
select pg_temp.fails($q$update sign_up_sources set times = 9$q$, 'permission denied', 'a visitor writing to the table');
select pg_temp.fails($q$select * from admin_sign_ups()$q$, 'permission denied', 'a visitor reading the counts');
reset role;
select pg_temp.check((select count(*) = 1 and sum(times) = 1 from sign_up_sources), 'one row, one sign-up');

-- A learner signed in with Google counts too, and reads nothing.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
select count_sign_up('reels');
select pg_temp.fails($q$select * from admin_sign_ups()$q$, 'PERMISSION_DENIED', 'a learner reading the counts');
select pg_temp.fails($q$select * from sign_up_sources$q$, 'permission denied', 'a learner reading the table');
reset role;

-- The administrator reads 8 weeks. Before the first one, nothing was counted.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
set role authenticated;
select pg_temp.check((select count(*) = 8 and count(from_reels) = 1 from admin_sign_ups()), 'eight weeks, one counted');
select pg_temp.check((select accounts = 2 and from_reels = 2 from admin_sign_ups() limit 1), 'this week comes first');
select pg_temp.check((select accounts = 1 and from_reels is null from admin_sign_ups() offset 2 limit 1), 'an older week is not a zero');
reset role;

-- A flood shows no more sign-ups than accounts, and adds no row.
set role anon;
select count(count_sign_up('reels')) from generate_series(1, 300);
reset role;
select pg_temp.check((select count(*) from sign_up_sources) = 1, 'a flood adds no row');
set role authenticated;
select pg_temp.check((select from_reels from admin_sign_ups() limit 1) = 2, 'no more than the accounts created');
reset role;

-- About a year is kept.
insert into sign_up_sources (week, source, times) select min(week) - 378, 'reels', 5 from sign_up_sources;
set role anon;
select count_sign_up('reels');
reset role;
select pg_temp.check((select times = 0 from sign_up_sources order by week limit 1), 'an old number is erased');
set role authenticated;
select pg_temp.check((select count(from_reels) = 8 from admin_sign_ups()), 'once counting has begun, a week without sign-up is a zero');
reset role;
