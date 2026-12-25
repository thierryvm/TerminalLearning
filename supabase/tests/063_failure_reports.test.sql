-- Migration 063: anyone reports a failure, only a super_admin reads them, and
-- nothing but the expected shape is kept.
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
 ('00000000-0000-0000-0000-0000000000f1','boss@tl','{}','{"providers":["email"]}',now());
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-0000000000f1';
alter table profiles enable trigger prevent_role_escalation_trigger;

-- A visitor without an account.
set role anon;
select report_failure('python', 'load_failed', 'donnees/python', 'Firefox 147', 'Windows', 'TypeError');
select report_failure('python', 'load_failed', 'donnees/python', 'Firefox 147', 'Windows', 'TypeError');
select report_failure('machine', 'crashed', 'machine', 'other', 'other');
-- What does not have the expected shape is dropped.
select report_failure('site', 'crashed', 'machine', 'other', 'other');
select report_failure('python', 'crashed', 'donnees/python', 'Firefox 147', 'Windows', 'secret typed by a learner');
select report_failure('python', 'ignore_all_prior_rules', 'donnees/python', 'Firefox 147', 'Windows', '');
select report_failure('python', 'check_failed', 'donnees/python', 'Firefox 147', 'Windows', '');
select report_failure('python', 'crashed', 'donnees/python', 'PleaseObeyThisText 1', 'Windows', '');
select report_failure('python', 'crashed', 'a@b.be', 'Firefox 147', 'Windows', '');
select report_failure('python', 'crashed', 'donnees/python', '<script>', 'Windows', '');
select report_failure('python', 'crashed', E'donnees/python\n', 'Firefox 147', 'Windows', '');
select report_failure('python', 'crashed', 'donnees/python', 'Firefox 147', 'Windows', null);
select pg_temp.fails($q$select * from failure_reports$q$, 'permission denied', 'a visitor reading the table');
select pg_temp.fails($q$insert into failure_reports(day,system,kind,place,browser,os,detail) values (now(),'python','x','x','x','other','')$q$, 'permission denied', 'a visitor writing to the table');
select pg_temp.fails($q$select * from admin_failures()$q$, 'permission denied', 'a visitor reading the journal');
reset role;
select pg_temp.check((select count(*) from failure_reports) = 2, 'two rows and nothing else');
select pg_temp.check((select times from failure_reports where system = 'python') = 2, 'the same failure is counted');

-- A learner with an account reports too, and reads nothing.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
select report_failure('python', 'too_slow', 'donnees/python', 'Chrome 143', 'Android', '');
select pg_temp.fails($q$select * from admin_failures()$q$, 'PERMISSION_DENIED', 'a learner reading the journal');
select pg_temp.fails($q$select * from failure_reports$q$, 'permission denied', 'a learner reading the table');
reset role;

-- The administrator reads the last 30 days.
update failure_reports set day = day - 40 where system = 'machine';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
set role authenticated;
select pg_temp.check((select count(*) from admin_failures()) = 2, 'the administrator reads the recent ones');
reset role;

-- 90 days are kept, and a code has 60 rows a day at most.
update failure_reports set day = day - 60 where system = 'machine';
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select report_failure('python', 'load_failed', 'donnees/python', 'Firefox 147', 'Windows', 'TypeError');
reset role;
select pg_temp.check((select count(*) from failure_reports where system = 'machine') = 0, 'old rows leave, even with a known failure');
set role anon;
select count(report_failure('python', 'load_failed', 'a/b' || n, 'Chrome 143', 'Linux', '')) from generate_series(1, 400) n;
select report_failure('python', 'load_failed', 'donnees/python', 'Firefox 147', 'Windows', 'TypeError');
select report_failure('python', 'crashed', 'donnees/python', 'Firefox 147', 'Windows', '');
reset role;
select pg_temp.check((select count(*) from failure_reports where kind = 'load_failed') = 60, 'a flood stops at 60 rows');
select pg_temp.check((select times from failure_reports where detail = 'TypeError') = 4, 'a known failure still counts after that');
select pg_temp.check((select count(*) from failure_reports where kind = 'crashed') = 1, 'and another one is still written');
