-- Migration 063: a journal of the failures of the terminal's own systems.
--
-- Python (and the Linux machine) runs in the visitor's browser: when it does
-- not load or crashes, nobody but them knows. The page now says so here, for
-- everyone, with or without an account, and a super_admin reads it in
-- /app/admin.
--
-- What a row holds: a day, a system, a code for what happened, the page, the
-- browser, the system of the computer, the name of the error, and how many
-- times. Never who, nor an IP address, nor what was typed: no column can take
-- it. Every value has a fixed shape, because anyone can call the function.
--
-- Security:
--   - RLS on, no policy, no grant: the table is out of reach of the API
--   - report_failure(): SECURITY DEFINER, for anon too. A value of another
--     shape is ignored without a word. Rows are counters, 300 new ones a day
--     at most: a flood can spoil a day of the journal, not fill the database
--   - admin_failures(): SECURITY DEFINER with a super_admin gate, like 032
--   - 90 days are kept
--
-- Rollback: drop function public.report_failure(text,text,text,text,text,text),
-- public.admin_failures(); drop table public.failure_reports. The site ignores
-- a report that fails.

begin;

create table public.failure_reports (
  day        date        not null,
  system     text        not null check (system in ('python', 'machine')),
  kind       text        not null check (kind ~ '^[a-z_]{1,30}$'),
  -- `navigation/pwd`, `epreuve/fondations`, `machine`
  place      text        not null check (place ~ '^[a-z0-9-]{1,60}(/[a-z0-9-]{1,60})?$'),
  browser    text        not null check (browser ~ '^[A-Za-z]{1,20}( [0-9]{1,4})?$'),
  os         text        not null check (os in ('Windows', 'macOS', 'Linux', 'Android', 'iOS', 'other')),
  -- The name of the error (`RangeError`), or nothing.
  detail     text        not null check (detail ~ '^[A-Za-z]{0,40}$'),
  times      integer     not null default 1,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  primary key (day, system, kind, place, browser, os, detail)
);

alter table public.failure_reports enable row level security;
-- No GRANT on purpose: read and written through the two functions below.
revoke all on table public.failure_reports from public, anon, authenticated;

create function public.report_failure(
  p_system text, p_kind text, p_place text, p_browser text, p_os text, p_detail text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today constant date := (now() at time zone 'utc')::date;
begin
  update public.failure_reports f
     set times = f.times + 1, last_seen = now()
   where f.day = today and f.system = p_system and f.kind = p_kind and f.place = p_place
     and f.browser = p_browser and f.os = p_os and f.detail = p_detail
     and f.times < 100000;
  if found or (select count(*) from public.failure_reports f where f.day = today) >= 300 then
    return;
  end if;

  delete from public.failure_reports f where f.day < today - 90;
  insert into public.failure_reports (day, system, kind, place, browser, os, detail)
  values (today, p_system, p_kind, p_place, p_browser, p_os, p_detail)
  on conflict do nothing;
exception
  -- Not one of our pages: nothing is kept, nothing is said.
  when check_violation or not_null_violation then return;
end;
$$;

revoke execute on function public.report_failure(text, text, text, text, text, text) from public;
grant execute on function public.report_failure(text, text, text, text, text, text) to anon, authenticated;

comment on function public.report_failure(text, text, text, text, text, text) is
  'Migration 063. Counts a failure of Python or of the Linux machine. Open to anon on purpose: visitors without an account learn too. Keeps no identity, and ignores any value that is not of the expected shape.';

create function public.admin_failures()
returns table (
  day date, system text, kind text, place text, browser text, os text, detail text,
  times integer, first_seen timestamptz, last_seen timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.get_my_role() is distinct from 'super_admin' then
    raise exception 'PERMISSION_DENIED: super_admin role required';
  end if;
  return query
    select f.day, f.system, f.kind, f.place, f.browser, f.os, f.detail, f.times, f.first_seen, f.last_seen
      from public.failure_reports f
     where f.day > (now() at time zone 'utc')::date - 30
     order by f.last_seen desc
     limit 1000;
end;
$$;

revoke execute on function public.admin_failures() from public, anon;
grant execute on function public.admin_failures() to authenticated;

comment on function public.admin_failures() is
  'Migration 063. The failures of the last 30 days, for /app/admin. SECURITY DEFINER with an internal super_admin gate (PERMISSION_DENIED otherwise) and no access for anon.';

commit;
