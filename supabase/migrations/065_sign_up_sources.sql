-- Migration 065: how many sign-ups come from the page of the Instagram tips.
--
-- Nothing said whether a new account came from Instagram. The page behind the
-- link of the Instagram account (/reels) now adds one to a counter when someone
-- signs up after it, and a super_admin reads the total of each week.
--
-- What a row holds: a week, a source, a number. Never who, nor an IP address,
-- nor a page. A week, not a day: few people sign up, and a day would point to
-- one of them. A week with a single account still can, for a super_admin.
--
-- Security:
--   - RLS on, no policy, no grant: the table is out of reach of the API
--   - count_sign_up(): SECURITY DEFINER, for anon too, since signing up by email
--     gives no session before the address is confirmed. One source is accepted,
--     anything else is ignored: at most one row a week
--   - Anyone can call it, so the number is indicative. admin_sign_ups() never
--     shows more than the accounts really created that week
--   - admin_sign_ups(): SECURITY DEFINER with a super_admin gate, like 032
--   - About a year is kept: both functions set older numbers back to 0. The row
--     stays, since the oldest one says when counting began
--
-- Rollback: drop function public.count_sign_up(text), public.admin_sign_ups();
-- drop table public.sign_up_sources. The site ignores a count that fails.

begin;

create table public.sign_up_sources (
  -- The Monday, in Brussels.
  week   date    not null,
  source text    not null check (source in ('reels')),
  times  integer not null default 0,
  primary key (week, source)
);

alter table public.sign_up_sources enable row level security;
-- No GRANT on purpose: read and written through the two functions below.
revoke all on table public.sign_up_sources from public, anon, authenticated;

-- The first week counted is a full one: the Monday of today, or the next. Before
-- it nothing is counted, and the panel says "not counted", not zero.
insert into public.sign_up_sources (week, source)
values (date_trunc('week', now() at time zone 'Europe/Brussels' + interval '6 days')::date, 'reels');

create function public.count_sign_up(p_source text)
returns void
language plpgsql
security definer
set search_path = ''
set lock_timeout = '200ms'
as $$
declare
  this_week constant date := date_trunc('week', now() at time zone 'Europe/Brussels')::date;
begin
  update public.sign_up_sources s set times = 0 where s.week < this_week - 371 and s.times > 0;
  insert into public.sign_up_sources as s (week, source, times)
  select this_week, p_source, 1 where this_week >= (select min(f.week) from public.sign_up_sources f)
  on conflict (week, source) do update set times = s.times + 1 where s.times < 100000;
exception
  -- Not one of our sources, or too many at once: nothing is kept, nothing is said.
  when check_violation or not_null_violation or lock_not_available then return;
end;
$$;

revoke execute on function public.count_sign_up(text) from public;
grant execute on function public.count_sign_up(text) to anon, authenticated;

comment on function public.count_sign_up(text) is
  'Migration 065. Adds one sign-up to the counter of a source for this week. Open to anon on purpose: an email sign-up has no session yet. Keeps no identity, and ignores an unknown source.';

create function public.admin_sign_ups()
returns table (week date, accounts integer, from_reels integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  this_week constant date := date_trunc('week', now() at time zone 'Europe/Brussels')::date;
begin
  if public.get_my_role() is distinct from 'super_admin' then
    raise exception 'PERMISSION_DENIED: super_admin role required';
  end if;
  update public.sign_up_sources s set times = 0 where s.week < this_week - 371 and s.times > 0;
  return query
    with weeks as (
      select this_week - 7 * n as monday from generate_series(0, 7) n
    ), created as (
      select date_trunc('week', p.created_at at time zone 'Europe/Brussels')::date as monday, count(*)::integer as total
        from public.profiles p
       where p.created_at > now() - interval '64 days'
       group by 1
    )
    select w.monday,
           coalesce(c.total, 0),
           case when w.monday >= (select min(s.week) from public.sign_up_sources s)
                then least(coalesce(r.times, 0), coalesce(c.total, 0)) end
      from weeks w
      left join created c on c.monday = w.monday
      left join public.sign_up_sources r on r.week = w.monday and r.source = 'reels'
     order by w.monday desc;
end;
$$;

revoke execute on function public.admin_sign_ups() from public, anon;
grant execute on function public.admin_sign_ups() to authenticated;

comment on function public.admin_sign_ups() is
  'Migration 065. Accounts created in each of the last 8 weeks and how many came from /reels (null: not counted yet), for /app/admin. SECURITY DEFINER with an internal super_admin gate (PERMISSION_DENIED otherwise) and no access for anon.';

commit;
