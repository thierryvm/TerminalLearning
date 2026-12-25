-- Migration 063: a journal of the failures of the terminal's own systems.
--
-- Python (and the Linux machine) runs in the visitor's browser: when it does
-- not load or crashes, nobody but them knows. The page now says so here, for
-- everyone, with or without an account, and a super_admin reads it in
-- /app/admin.
--
-- What a row holds: a day, a system, a code for what happened, the page, the
-- browser, the system of the computer, the name of the error, and how many
-- times. Never who, nor an IP address, nor what was typed. No time of day
-- either: next to the progress of an account, it could point to a learner.
--
-- Security:
--   - RLS on, no policy, no grant: the table is out of reach of the API
--   - report_failure(): SECURITY DEFINER, for anon too, since visitors without
--     an account learn too. Every value comes from a closed list, except the
--     page: letters, digits and dashes, which someone could misuse with a call
--     of their own. The admin page and its export only show the pages they know
--   - Rows are counters, about 60 new ones a day for each code: a flood can
--     spoil a day of the journal, not fill the database. The counts are
--     indicative for the same reason
--   - admin_failures(): SECURITY DEFINER with a super_admin gate, like 032
--   - 90 days are kept: both functions remove what is older
--
-- A new code, browser or error name needs a migration; src/test/failures.test.tsx
-- compares these lists with the ones of the site.
--
-- Rollback: drop function public.report_failure(text,text,text,text,text,text),
-- public.admin_failures(); drop table public.failure_reports. The site ignores
-- a report that fails.

begin;

create table public.failure_reports (
  day     date    not null,
  system  text    not null,
  kind    text    not null,
  -- `navigation/pwd`, `epreuve/fondations`, `machine`
  place   text    not null check (place ~ '^[a-z0-9-]{1,60}(/[a-z0-9-]{1,60})?$'),
  browser text    not null check (browser ~ '^((Edge|Opera|Samsung|Firefox|Chrome|Safari) [0-9]{1,4}|other)$'),
  os      text    not null check (os in ('Windows', 'macOS', 'Linux', 'Android', 'iOS', 'other')),
  -- The name of the error, never its message. Empty: there was none.
  detail  text    not null check (detail in (
    '', 'other', 'Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'EvalError', 'AggregateError',
    'CompileError', 'LinkError', 'RuntimeError', 'PythonError', 'WorkerError',
    'SecurityError', 'NetworkError', 'AbortError', 'DataCloneError', 'NotSupportedError', 'QuotaExceededError'
  )),
  times   integer not null default 1,
  primary key (day, system, kind, place, browser, os, detail),
  constraint failure_reports_kind_check check (
    (system = 'python' and kind in (
      'load_failed', 'load_timeout', 'worker_refused', 'crashed', 'bad_answer', 'not_resumed', 'too_slow'))
    or (system = 'machine' and kind in (
      'load_failed', 'load_timeout', 'start_failed', 'crashed', 'check_failed'))
  )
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
set lock_timeout = '200ms'
as $$
declare
  today constant date := (now() at time zone 'utc')::date;
begin
  delete from public.failure_reports f where f.day < today - 90;

  update public.failure_reports f
     set times = f.times + 1
   where f.day = today and f.system = p_system and f.kind = p_kind and f.place = p_place
     and f.browser = p_browser and f.os = p_os and f.detail = p_detail
     and f.times < 100000;
  -- Two calls at the same instant can go a little over 60: no harm done.
  if found or (
    select count(*) from public.failure_reports f where f.day = today and f.system = p_system and f.kind = p_kind
  ) >= 60 then
    return;
  end if;

  insert into public.failure_reports (day, system, kind, place, browser, os, detail)
  values (today, p_system, p_kind, p_place, p_browser, p_os, p_detail)
  on conflict do nothing;
exception
  -- Not one of our pages, or too many at once: nothing is kept, nothing is said.
  when check_violation or not_null_violation or lock_not_available then return;
end;
$$;

revoke execute on function public.report_failure(text, text, text, text, text, text) from public;
grant execute on function public.report_failure(text, text, text, text, text, text) to anon, authenticated;

comment on function public.report_failure(text, text, text, text, text, text) is
  'Migration 063. Counts a failure of Python or of the Linux machine. Open to anon on purpose: visitors without an account learn too. Keeps no identity, and ignores any value that is not expected.';

create function public.admin_failures()
returns table (
  day date, system text, kind text, place text, browser text, os text, detail text, times integer
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.get_my_role() is distinct from 'super_admin' then
    raise exception 'PERMISSION_DENIED: super_admin role required';
  end if;
  delete from public.failure_reports f where f.day < (now() at time zone 'utc')::date - 90;
  return query
    select f.day, f.system, f.kind, f.place, f.browser, f.os, f.detail, f.times
      from public.failure_reports f
     where f.day > (now() at time zone 'utc')::date - 30
     order by f.day desc, f.times desc
     limit 1000;
end;
$$;

revoke execute on function public.admin_failures() from public, anon;
grant execute on function public.admin_failures() to authenticated;

comment on function public.admin_failures() is
  'Migration 063. The failures of the last 30 days, for /app/admin. SECURITY DEFINER with an internal super_admin gate (PERMISSION_DENIED otherwise) and no access for anon.';

commit;
