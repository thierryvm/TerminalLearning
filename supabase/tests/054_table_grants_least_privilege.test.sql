-- Migration 054: anon and authenticated hold only the privileges that a
-- policy uses. Every check raises on failure.
\set QUIET on
create function pg_temp.expect(tbl text, who text, wanted text) returns void language plpgsql as $$
declare got text;
begin
  select coalesce(string_agg(p, ',' order by p), '') into got
    from unnest(array['DELETE','INSERT','REFERENCES','SELECT','TRIGGER','TRUNCATE','UPDATE']) p
   where has_table_privilege(who, 'public.' || tbl, p);
  if got <> wanted then raise exception 'FAIL: % on % holds [%], expected [%]', who, tbl, got, wanted; end if;
end $$;

select pg_temp.expect('progress', 'authenticated', 'DELETE,INSERT,SELECT,UPDATE');
select pg_temp.expect('profiles', 'authenticated', 'SELECT,UPDATE');
select pg_temp.expect('institutions', 'authenticated', ''); -- 060: three columns to read, writes by functions only
select pg_temp.expect('classes', 'authenticated', 'DELETE,INSERT,SELECT,UPDATE');
select pg_temp.expect('class_enrollments', 'authenticated', 'DELETE,SELECT');
select pg_temp.expect('support_tickets', 'authenticated', 'DELETE,INSERT,SELECT,UPDATE');
select pg_temp.expect('class_assignments', 'authenticated', 'INSERT,SELECT,UPDATE');
select pg_temp.expect('class_evaluations', 'authenticated', 'DELETE,INSERT,SELECT,UPDATE');
select pg_temp.expect('lti_launches', 'authenticated', '');
select pg_temp.expect('admin_audit_log', 'authenticated', 'SELECT');
select pg_temp.expect('security_audit_logs', 'authenticated', '');
select pg_temp.expect(t, 'anon', '') from unnest(array['progress','profiles','institutions','classes',
  'class_enrollments','support_tickets','class_assignments','class_evaluations','lti_launches','admin_audit_log','security_audit_logs']) t;

-- No table of the schema can be emptied from a browser role.
do $$ declare bad text; begin
  select string_agg(c.relname || ' (' || r || ')', ', ') into bad
    from pg_class c, unnest(array['anon','authenticated']) r
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p')
     and has_table_privilege(r, c.oid, 'TRUNCATE, REFERENCES, TRIGGER');
  if bad is not null then raise exception 'FAIL: truncate, references or trigger left on %', bad; end if;
end $$;

do $$ begin
  if exists (select 1 from pg_class c, unnest(array['anon','authenticated']) r
             where c.relnamespace = 'public'::regnamespace and c.relkind = 'S'
               and has_sequence_privilege(r, c.oid, 'USAGE, SELECT, UPDATE')) then
    raise exception 'FAIL: a sequence is open to a browser role';
  end if;
end $$;

-- A table created later starts closed.
create table public.later (id int);
select pg_temp.expect('later', 'authenticated', '');
select pg_temp.expect('later', 'anon', '');

-- What the site does every day still works: a new account, its progress, its profile.
insert into auth.users(id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000c1', 's1@x', '{"name":"Alice"}');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
insert into progress(user_id, lesson_id, completed) values ('00000000-0000-0000-0000-0000000000c1', 'navigation/pwd', true)
  on conflict (user_id, lesson_id) do update set completed = excluded.completed;
do $$ begin
  if (select count(*) from progress) <> 1 then raise exception 'FAIL: own progress unreadable'; end if;
  if (select count(*) from profiles) <> 1 then raise exception 'FAIL: own profile unreadable'; end if;
end $$;
insert into support_tickets(user_id, type, description)
 values ('00000000-0000-0000-0000-0000000000c1', 'bug', 'Le terminal ne répond plus après une commande.');
reset role;
