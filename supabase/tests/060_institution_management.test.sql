-- Migration 060: a school created by the super_admin, run by its own admin,
-- joined by teachers with a staff code that never gives a role by itself.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('00000000-0000-0000-0000-0000000000f1','boss@tl','{"name":"Super"}',now()),
 ('00000000-0000-0000-0000-0000000000a3','Direction@Ecole-A.be','{"name":"Admin A"}',now()),
 ('00000000-0000-0000-0000-0000000000b3','admin@ecole-b.be','{"name":"Admin B"}',now()),
 ('00000000-0000-0000-0000-0000000000a9','pas-confirme@ecole-a.be','{"name":"Unconfirmed"}',null),
 ('00000000-0000-0000-0000-0000000000a1','prof@ecole-a.be','{"name":"Prof A"}',now()),
 ('00000000-0000-0000-0000-0000000000a2','ancien@ecole-a.be','{"name":"Prof solo"}',now()),
 ('00000000-0000-0000-0000-0000000000c1','eleve@ecole-a.be','{"name":"Petit malin"}',now());
insert into auth.identities(user_id, provider) select id, 'email' from auth.users;
alter table profiles disable trigger prevent_role_escalation_trigger;
update profiles set role='super_admin' where id='00000000-0000-0000-0000-0000000000f1';
update profiles set role='teacher' where id='00000000-0000-0000-0000-0000000000a2';
alter table profiles enable trigger prevent_role_escalation_trigger;
insert into classes(id,name,teacher_id) values ('cccccccc-0000-0000-0000-000000000002','Classe solo','00000000-0000-0000-0000-0000000000a2');
delete from admin_audit_log;

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
end $$;
create function pg_temp.fails(u text, stmt text, why text, label text) returns void language plpgsql as $$
declare n int;
begin
  perform pg_temp.as_user(u);
  begin
    execute stmt;
    get diagnostics n = row_count;
  exception when others then
    if sqlerrm !~* why then raise exception 'FAIL: % refused for another reason: %', label, sqlerrm using errcode = 'TLF01'; end if;
    return;
  end;
  if why = 'no row' and n = 0 then return; end if;
  raise exception 'FAIL: % should be refused', label using errcode = 'TLF01';
end $$;
-- As the panel does: look at the account, then name that one (062).
create function pg_temp.name_admin(inst uuid, mail text) returns uuid language sql as
$$ select name_institution_admin(inst, mail, (preview_institution_admin(inst, mail)->>'id')::uuid) $$;
create table public.t_ctx(k text primary key, v text);
grant all on public.t_ctx to authenticated;
grant execute on all functions in schema pg_temp to authenticated, anon;

-- Anonymous: nothing at all.
set role anon;
select pg_temp.fails('', $q$select list_institutions()$q$, 'permission denied', 'anon listing the schools');
select pg_temp.fails('', $q$select join_institution_as_staff('EC000000000000','une note assez longue')$q$, 'permission denied', 'anon joining');
reset role;
set role authenticated;

-- Only the super_admin creates a school and names its admin.
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1', $q$select create_institution('École pirate')$q$, 'PERMISSION_DENIED', 'a student creating a school');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
insert into t_ctx values ('A', create_institution(E'  École\u200B   A ')::text), ('B', create_institution('École B')::text);
select pg_temp.check((select name from institutions where id=(select v::uuid from t_ctx where k='A')) = 'École A', 'the name is cleaned');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select create_institution('école a')$q$, 'DUPLICATE_NAME', 'the same name twice');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select create_institution(' x ')$q$, 'INVALID_NAME', 'a name of one letter');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select pg_temp.name_admin((select v::uuid from t_ctx where k='A'),'pas-confirme@ecole-a.be')$q$, 'NOT_FOUND', 'an unconfirmed address');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select pg_temp.name_admin((select v::uuid from t_ctx where k='A'),'boss@tl')$q$, 'INVALID_STATE', 'a super_admin demoted by mistake');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select pg_temp.name_admin((select v::uuid from t_ctx where k='A'),'prof@ecole-a.be')$q$, 'PERMISSION_DENIED', 'someone naming themself');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select preview_institution_admin((select v::uuid from t_ctx where k='A'),'boss@tl')$q$, 'PERMISSION_DENIED', 'looking up an address');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select institution_admin_candidate((select v::uuid from t_ctx where k='A'),'boss@tl')$q$, 'permission denied', 'the shared check is not for clients');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.check((select x->>'email' = 'Direction@Ecole-A.be' and x->>'role' = 'student' and x ? 'account_created_at' and x ? 'providers' from preview_institution_admin((select v::uuid from t_ctx where k='A'), 'direction@ecole-a.be') x), 'what to compare before naming');
select pg_temp.check((select role from profiles where id='00000000-0000-0000-0000-0000000000a3') = 'student', 'looking names nobody');
select pg_temp.name_admin((select v::uuid from t_ctx where k='A'), ' direction@ecole-a.BE ');
select pg_temp.name_admin((select v::uuid from t_ctx where k='B'), 'admin@ecole-b.be');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select pg_temp.name_admin((select v::uuid from t_ctx where k='B'),'direction@ecole-a.be')$q$, 'INVALID_STATE', 'an admin of A named in B');

-- The staff code: the school's admin only.
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select * from institution_staff_codes$q$, 'permission denied', 'reading the codes table');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1', $q$select get_my_institution_staff()$q$, 'PERMISSION_DENIED', 'a student reading the staff page');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select renew_staff_code()$q$, 'PERMISSION_DENIED', 'a super_admin has no school of their own');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select new_staff_code()$q$, 'permission denied', 'calling the generator');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
insert into t_ctx select 'codeA', get_my_institution_staff()->>'code';
select pg_temp.check((select v from t_ctx where k='codeA') ~ '^EC[0-9A-F]{12}$', 'the admin reads the code of their school');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$update institutions set name='Université de Liège'$q$, 'permission denied', 'an admin renaming their school');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$delete from institutions$q$, 'permission denied', 'a super_admin deleting a school past the checks');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select admin_id from institutions$q$, 'permission denied', 'reading who runs the school');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check(exists (select 1 from institutions where name = 'École A'), 'a member reads the name of their own school');

-- The code only creates a request. It never gives a role.
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select join_institution_as_staff('EC000000000000','Je donne le cours de Linux')$q$, 'INVALID_CODE', 'a wrong code');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select join_institution_as_staff((select v from t_ctx where k='codeA'),'court')$q$, 'note must be', 'a student without a real note');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(join_institution_as_staff((select lower(left(v,2)||'-'||substr(v,3,4)||'-'||substr(v,7,4)||' '||substr(v,11)) from t_ctx where k='codeA'),'Je donne le cours de Linux') = '{"status":"requested","institution":"École A"}'::jsonb, 'typed in lower case with dashes, the request goes to École A');
select pg_temp.check((select role from profiles where id=auth.uid()) = 'pending_teacher', 'still waiting, not a teacher');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$update profiles set role='teacher' where id=auth.uid()$q$, 'Unauthorized role change', 'approving oneself');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select approve_teacher('00000000-0000-0000-0000-0000000000a1')$q$, 'PERMISSION_DENIED', 'approving oneself by RPC');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select join_institution_as_staff((select code from institution_staff_codes limit 1))$q$, 'permission denied', 'reading a code on the way');

-- The right admin sees it, with the address; the other school sees nothing.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check(get_my_institution_staff()->'pending' = '[{"id":"00000000-0000-0000-0000-0000000000a1","email":"prof@ecole-a.be"}]'::jsonb, 'admin A sees the request and its address');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b3');
select pg_temp.check(get_my_institution_staff()->'pending' = '[]'::jsonb, 'admin B does not');
select pg_temp.fails('00000000-0000-0000-0000-0000000000b3', $q$select approve_teacher('00000000-0000-0000-0000-0000000000a1')$q$, 'PERMISSION_DENIED', 'admin B approving a teacher of A');
insert into t_ctx select 'codeB', get_my_institution_staff()->>'code';
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select join_institution_as_staff((select v from t_ctx where k='codeB'))$q$, 'OTHER_INSTITUTION', 'moving a waiting request to another school');

-- Withdrawn, then declined: the person leaves the school each time.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select cancel_teacher_request();
select pg_temp.check((select role='student' and institution_id is null and teacher_request_note is null from profiles where id=auth.uid()), 'withdrawn: a student without a school');
select join_institution_as_staff((select v from t_ctx where k='codeA'),'Je donne le cours de Linux');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select decline_teacher_request('00000000-0000-0000-0000-0000000000a1');
reset role;
select pg_temp.check((select role='student' and institution_id is null from profiles where id='00000000-0000-0000-0000-0000000000a1'), 'declined: a student without a school');
set role authenticated;

-- Approved by their school, then removed by it.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select join_institution_as_staff((select v from t_ctx where k='codeA'),'Je donne le cours de Linux');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select approve_teacher('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(get_my_institution_staff()->'teachers' @> '[{"id":"00000000-0000-0000-0000-0000000000a1"}]'::jsonb, 'approved: in the list of the school');
select pg_temp.check(not (get_my_institution_staff()->'teachers')::text ~ '@', 'no address once approved');
select pg_temp.fails('00000000-0000-0000-0000-0000000000b3', $q$select remove_institution_teacher('00000000-0000-0000-0000-0000000000a1')$q$, 'NOT_FOUND', 'admin B removing a teacher of A');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select remove_institution_teacher('00000000-0000-0000-0000-0000000000a1')$q$, 'PERMISSION_DENIED', 'a teacher removing a teacher');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select remove_institution_teacher('00000000-0000-0000-0000-0000000000a3')$q$, 'NOT_FOUND', 'an admin removing themself');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select remove_institution_teacher('00000000-0000-0000-0000-0000000000a1');
reset role;
select pg_temp.check((select role='student' and institution_id is null from profiles where id='00000000-0000-0000-0000-0000000000a1'), 'removed: a student without a school');
set role authenticated;

-- Leaving school A, by any road, then teaching again in school B: the classes
-- of A never come back.
create function pg_temp.gone(label text) returns void language plpgsql as $$
begin
  -- Called as the former teacher of A, now a teacher of B.
  perform pg_temp.check((select role = 'teacher' from profiles where id = auth.uid()), label || ': teaches again');
  perform pg_temp.check((select count(*) from classes) = 0, label || ': reads no class of A');
  perform pg_temp.fails(auth.uid()::text, $q$select * from get_class_progress('cccccccc-0000-0000-0000-00000000000a')$q$, 'access denied', label || ': the progress of the students of A');
  perform pg_temp.fails(auth.uid()::text, $q$select regenerate_invitation_code('cccccccc-0000-0000-0000-00000000000a')$q$, 'access denied', label || ': a new code for the class of A');
  perform pg_temp.fails(auth.uid()::text, $q$delete from class_enrollments$q$, 'no row', label || ': removing a student of A');
  perform pg_temp.fails(auth.uid()::text, $q$delete from classes$q$, 'no row', label || ': deleting the class of A');
  perform pg_temp.fails(auth.uid()::text, $q$update classes set teacher_id = auth.uid()$q$, 'no row', label || ': taking the class back');
  perform pg_temp.fails(auth.uid()::text, $q$select assign_institution_class('cccccccc-0000-0000-0000-00000000000a', auth.uid())$q$, 'PERMISSION_DENIED', label || ': handing it to oneself');
end $$;
grant execute on function pg_temp.gone(text) to authenticated;
reset role;
create function pg_temp.fresh_codes() returns void language sql security definer as $$
  -- Removing a teacher renews the code.
  update public.t_ctx t set v = c.code
    from public.institution_staff_codes c, public.t_ctx i
   where t.k = 'code' || i.k and i.k in ('A','B') and c.institution_id = i.v::uuid;
$$;
grant execute on function pg_temp.fresh_codes() to authenticated;
set role authenticated;
create function pg_temp.approve_in(admin text, code_key text) returns void language plpgsql as $$
begin
  perform pg_temp.fresh_codes();
  perform pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
  perform join_institution_as_staff((select v from t_ctx where k = code_key), 'Je donne le cours de Linux');
  perform pg_temp.as_user(admin);
  perform approve_teacher('00000000-0000-0000-0000-0000000000a1');
  perform pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
end $$;
grant execute on function pg_temp.approve_in(text, text) to authenticated;

select pg_temp.approve_in('00000000-0000-0000-0000-0000000000a3', 'codeA');
insert into classes(id,name,teacher_id) values ('cccccccc-0000-0000-0000-00000000000a','Bash de A',auth.uid());
insert into t_ctx select 'classA', invitation_code from classes;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select join_class_by_code((select v from t_ctx where k='classA'));

-- The teacher opened Moodle a minute ago, and linked one of its courses to a class
-- of their own.
reset role;
select pg_temp.as_user('');
insert into lti_platforms(id, label, issuer, client_id, auth_login_url, jwks_url, deployment_ids, enabled) values
 ('11111111-0000-0000-0000-000000000001','Moodle A','https://moodle.a.be','c1','https://moodle.a.be/l','https://moodle.a.be/k','{1}',true);
insert into lti_course_grants(user_id, platform_id, context_id, course_role, expires_at) values
 ('00000000-0000-0000-0000-0000000000a1','11111111-0000-0000-0000-000000000001','cours-bash','instructor', now() + interval '30 minutes');
insert into classes(id,name,teacher_id,institution_id) values ('cccccccc-0000-0000-0000-00000000000e','À moi','00000000-0000-0000-0000-0000000000a1',null);
insert into lti_course_classes(platform_id, context_id, class_id, linked_by) values
 ('11111111-0000-0000-0000-000000000001','cours-perso','cccccccc-0000-0000-0000-00000000000e','00000000-0000-0000-0000-0000000000a1');
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select link_lti_course('cccccccc-0000-0000-0000-00000000000a');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select link_lti_course('cccccccc-0000-0000-0000-00000000000e')$q$, 'course_of_another_school', 'moving a course of the school to a class outside it');

-- Road 1: removed with the button.
select pg_temp.fresh_codes();
insert into t_ctx select 'before', v from t_ctx where k = 'codeA';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select remove_institution_teacher('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(get_my_institution_staff()->'classes_without_teacher' = '[{"id":"cccccccc-0000-0000-0000-00000000000a","name":"Bash de A","students":1}]'::jsonb, 'the school keeps the class and its student');
select pg_temp.check(get_my_institution_staff()->>'code' <> (select v from t_ctx where k='before'), 'the code they knew is closed');
reset role;
select pg_temp.check((select count(*) from lti_course_grants) = 0, 'the proof of their last launch is gone');
select pg_temp.check((select array_agg(context_id) from lti_course_classes) = array['cours-bash'], 'the school keeps its course, not the one linked to their own class');
delete from classes where id = 'cccccccc-0000-0000-0000-00000000000e';
insert into lti_course_grants(user_id, platform_id, context_id, course_role, expires_at) values
 ('00000000-0000-0000-0000-0000000000a1','11111111-0000-0000-0000-000000000001','cours-bash','instructor', now() + interval '30 minutes');
set role authenticated;
select pg_temp.fails('00000000-0000-0000-0000-0000000000a9', $q$select join_class_by_code((select v from t_ctx where k='classA'))$q$, 'invalid invitation code', 'the code of a class without a teacher');
select pg_temp.approve_in('00000000-0000-0000-0000-0000000000b3', 'codeB');
select pg_temp.gone('removed, then approved by B');
-- Moodle A still lists them: a new launch does not take the course to school B.
insert into classes(id,name,teacher_id) values ('cccccccc-0000-0000-0000-00000000000b','Bash de B',auth.uid());
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select link_lti_course('cccccccc-0000-0000-0000-00000000000b')$q$, 'course_of_another_school', 'taking the course of A to B');
delete from classes where id = 'cccccccc-0000-0000-0000-00000000000b';

-- The admin hands the class to another teacher of the school, with a new code.
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select assign_institution_class('cccccccc-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000a1')$q$, 'NOT_FOUND', 'a class of A to a teacher of B');
select pg_temp.fails('00000000-0000-0000-0000-0000000000b3', $q$select assign_institution_class('cccccccc-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000a1')$q$, 'NOT_FOUND', 'admin B taking a class of A');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$update classes set teacher_id = auth.uid()$q$, 'no row', 'admin A past the function');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b3');
select remove_institution_teacher('00000000-0000-0000-0000-0000000000a1');
select pg_temp.approve_in('00000000-0000-0000-0000-0000000000a3', 'codeA');
select pg_temp.check((select count(*) from classes) = 0, 'back in A, the class does not return by itself');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select assign_institution_class('cccccccc-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000a1');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select assign_institution_class('cccccccc-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000a3')$q$, 'NOT_FOUND', 'taking a class from a teacher still there');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select archived_at is not null and invitation_code <> (select v from t_ctx where k='classA') from classes), 'given back by the admin: with a new code, for the teacher to reopen');
select pg_temp.check((select count(*) from get_class_progress('cccccccc-0000-0000-0000-00000000000a')) = 1, 'and its student is still there');
update classes set archived_at = null;
insert into class_evaluations(class_id, student_id, level) values ('cccccccc-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000c1','acquired');

-- Road 2: a hand-made PATCH by the admin.
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$update profiles set role='pending_teacher' where id='00000000-0000-0000-0000-0000000000a1'$q$, 'Unauthorized role change', 'sending a teacher back to the queue to read their address');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
update profiles set role='student' where id='00000000-0000-0000-0000-0000000000a1';
select pg_temp.approve_in('00000000-0000-0000-0000-0000000000b3', 'codeB');
select pg_temp.gone('demoted by PATCH, then approved by B');

-- Road 3: an admin with a class, revoked.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b3');
select remove_institution_teacher('00000000-0000-0000-0000-0000000000a1');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.name_admin((select v::uuid from t_ctx where k='A'), 'prof@ecole-a.be');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a1', $q$select assign_institution_class('cccccccc-0000-0000-0000-00000000000a', auth.uid())$q$, 'NOT_FOUND', 'an admin gives no homework: a class goes to a teacher');
insert into classes(id,name,teacher_id) values ('cccccccc-0000-0000-0000-00000000000c','Classe de l''admin',auth.uid());
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select revoke_institution_admin('00000000-0000-0000-0000-0000000000a1');
select pg_temp.approve_in('00000000-0000-0000-0000-0000000000b3', 'codeB');
select pg_temp.gone('a revoked admin, then approved by B');

-- Road 4: a detour through super_admin, by hand.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
update profiles set institution_id = (select v::uuid from t_ctx where k='A') where id = '00000000-0000-0000-0000-0000000000a1';
update classes set teacher_id = '00000000-0000-0000-0000-0000000000a1' where id = 'cccccccc-0000-0000-0000-00000000000a';
update profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-0000000000a1';
update profiles set role = 'teacher', institution_id = (select v::uuid from t_ctx where k='B') where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.gone('through super_admin');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b3');
select remove_institution_teacher('00000000-0000-0000-0000-0000000000a1');

-- A withdrawal by PATCH leaves the school too: no way back in without the code.
select pg_temp.fresh_codes();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select join_institution_as_staff((select v from t_ctx where k='codeA'),'Je donne le cours de Linux');
update profiles set role='student' where id=auth.uid();
select pg_temp.check((select institution_id is null from profiles where id=auth.uid()), 'withdrawn by PATCH: no school left');

-- A teacher approved elsewhere joins, and keeps their classes.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.check(join_institution_as_staff((select v from t_ctx where k='codeA'))->>'status' = 'joined', 'an approved teacher joins at once');
select pg_temp.check((select count(*) from classes) = 1, 'their class is still theirs');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a2', $q$update profiles set institution_id=(select v::uuid from t_ctx where k='B') where id=auth.uid()$q$, 'row-level security', 'changing school by hand');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select join_institution_as_staff((select v from t_ctx where k='codeB'))$q$, 'INVALID_STATE', 'an admin joining another school');

-- 048 still holds: a direct PATCH by the admin touches the role alone.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
update profiles set display_name='Pirate', institution_id=(select v::uuid from t_ctx where k='B') where id='00000000-0000-0000-0000-0000000000a2';
select pg_temp.check((select display_name is null and institution_id=(select v::uuid from t_ctx where k='A') from profiles where id='00000000-0000-0000-0000-0000000000a2'), 'a PATCH by the admin changes neither name nor school');

-- A renewed code closes the old one.
select pg_temp.check(renew_staff_code() <> (select v from t_ctx where k='codeA'), 'a new code');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1', $q$select join_institution_as_staff((select v from t_ctx where k='codeA'),'Je suis prof, promis juré')$q$, 'INVALID_CODE', 'the old code');

-- Revoking an admin also renews the code they knew.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
insert into t_ctx select 'codeA2', get_my_institution_staff()->>'code';
select pg_temp.fails('00000000-0000-0000-0000-0000000000b3', $q$select revoke_institution_admin('00000000-0000-0000-0000-0000000000a3')$q$, 'PERMISSION_DENIED', 'admin B revoking admin A');
select pg_temp.fails('00000000-0000-0000-0000-0000000000f1', $q$select delete_institution((select v::uuid from t_ctx where k='A'))$q$, 'IN_USE', 'deleting a school in use');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.check((select bool_or(e->>'name'='École A' and (e->>'teachers')::int=1 and e->'admins'->0->>'email'='Direction@Ecole-A.be') from jsonb_array_elements(list_institutions()) e), 'the super_admin sees each school, its admin and its teachers');
select revoke_institution_admin('00000000-0000-0000-0000-0000000000a3');
select pg_temp.fails('00000000-0000-0000-0000-0000000000a3', $q$select get_my_institution_staff()$q$, 'PERMISSION_DENIED', 'a revoked admin');
select pg_temp.fails('00000000-0000-0000-0000-0000000000c1', $q$select join_institution_as_staff((select v from t_ctx where k='codeA2'),'Je suis prof, promis juré')$q$, 'INVALID_CODE', 'the code the revoked admin knew');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select revoke_institution_admin('00000000-0000-0000-0000-0000000000b3');
select delete_institution((select v::uuid from t_ctx where k='B'));
reset role;
select pg_temp.check((select count(*) from institutions) = 1, 'an empty school can be deleted');
select pg_temp.check((select admin_id is null from institutions), 'admin_id follows');
select pg_temp.check((select array_agg(distinct action) @> array['create_institution','name_institution_admin','revoke_institution_admin','delete_institution','renew_staff_code','assign_institution_class','left_institution','remove_institution_teacher','teacher_joined_institution','approve_teacher','decline_teacher'] from admin_audit_log), 'every step is in the audit log');

-- Road 5: the account is deleted. The class stays with the school, and so does
-- what was written in a class handed to someone else.
update classes set teacher_id = '00000000-0000-0000-0000-0000000000a2', archived_at = null where id = 'cccccccc-0000-0000-0000-00000000000a';
-- As the dashboard or the service role does it: no signed-in caller.
select pg_temp.as_user('');
delete from auth.users where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
select pg_temp.check((select teacher_id is null and archived_at is not null from classes where id = 'cccccccc-0000-0000-0000-00000000000a'), 'account deleted: the class stays');
select pg_temp.check((select count(*) from class_enrollments where class_id = 'cccccccc-0000-0000-0000-00000000000a') = 1, 'with its student');
select pg_temp.check((select count(*) from class_evaluations where teacher_id is null) = 1, 'and their evaluation');

-- A person with audit rows can delete their account (actor_id was NOT NULL).
delete from auth.users where id='00000000-0000-0000-0000-0000000000a3';
select pg_temp.check((select count(*) from admin_audit_log where actor_id is null) > 0, 'the audit rows stay, without the person');
drop table public.t_ctx;
