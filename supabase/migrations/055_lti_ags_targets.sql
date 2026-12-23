-- Migration 055 — LTI 1.3 (Moodle), lot 3a: where a learner's score goes (ADR-011).
--
-- Assignment and Grade Services: Moodle tells each launch which gradebook line
-- (line item) belongs to the activity, when the tool may post scores to it.
--   * lti_platforms.auth_token_url: the platform's OAuth 2 token endpoint, on
--     the issuer's own host. Null = no grades for this platform.
--   * lti_ags_targets: (platform, Moodle user, activity) -> line item, written
--     only by link_lti_account from a verified launch, on the issuer's host.
--     Nobody reads it directly; sending scores (lot 3b) goes through an RPC.
--   * lti_same_host(url, issuer): https on exactly the issuer's host.
-- Migration 054 (another lot, PR 606) closes default privileges: every grant here is explicit.
-- Not applied in production while LTI is off: goes with 046, 050, 052, 053 at go-live.

create or replace function public.lti_same_host(u text, issuer text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select u is not null and issuer is not null
     and public.lti_public_https_url(u, true)
     and lower(substring(u from '^https://([^/?#]+)')) = lower(substring(issuer from '^https://([^/?#]+)'))
$$;
revoke execute on function public.lti_same_host(text, text) from public, anon;
grant execute on function public.lti_same_host(text, text) to authenticated;

alter table public.lti_platforms add column if not exists auth_token_url text;
alter table public.lti_platforms drop constraint if exists lti_platforms_token_url_same_host;
alter table public.lti_platforms add constraint lti_platforms_token_url_same_host
  check (auth_token_url is null or (public.lti_same_host(auth_token_url, issuer) and char_length(auth_token_url) <= 500));

create table if not exists public.lti_ags_targets (
  platform_id      uuid        not null references public.lti_platforms(id) on delete cascade,
  lti_sub          text        not null check (char_length(lti_sub) between 1 and 255),
  resource_link_id text        not null check (char_length(resource_link_id) between 1 and 255),
  lineitem_url     text        not null check (char_length(lineitem_url) <= 1024),
  updated_at       timestamptz not null default now(),
  primary key (platform_id, lti_sub, resource_link_id)
);
alter table public.lti_ags_targets enable row level security;
revoke all on public.lti_ags_targets from public, anon, authenticated;

create or replace function public.link_lti_account(p_ticket text, p_bind text, p_take_over boolean default false)
returns table (platform_label text, course_role text, context_id text, already_linked boolean, taken_over boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  r       record;
  payload text := split_part(p_ticket, '.', 1);
  plat_id uuid;
  cls     uuid;
  t       jsonb;
  issuer  text;
begin
  -- Verifies everything (signature, expiry, browser, single use) or raises.
  select * into r from public.lti_link_account_core(p_ticket, p_bind, p_take_over);

  -- The ticket is ours and valid: read what it says about the course.
  t := convert_from(decode(
    rpad(translate(payload, '-_', '+/'), ((char_length(payload) + 3) / 4) * 4, '='),
    'base64'), 'UTF8')::jsonb;
  plat_id := (t ->> 'p')::uuid;

  -- Lot 3: the gradebook line of the activity a learner launched, kept only
  -- on the platform's own host (the score is sent there, never elsewhere).
  if r.course_role = 'learner' and char_length(coalesce(t ->> 'l', '')) between 1 and 255
     and char_length(coalesce(t ->> 'u', '')) between 1 and 255 then
    select p.issuer into issuer from public.lti_platforms p where p.id = plat_id;
    if char_length(coalesce(t ->> 'g', '')) not between 1 and 1024 or not public.lti_same_host(t ->> 'g', issuer) then
      -- No (usable) gradebook line on this launch any more: forget the old one.
      delete from public.lti_ags_targets a
       where a.platform_id = plat_id and a.lti_sub = t ->> 'u' and a.resource_link_id = t ->> 'l';
    else
      insert into public.lti_ags_targets (platform_id, lti_sub, resource_link_id, lineitem_url)
        values (plat_id, t ->> 'u', t ->> 'l', t ->> 'g')
        on conflict (platform_id, lti_sub, resource_link_id) do update
          set lineitem_url = excluded.lineitem_url, updated_at = now();
    end if;
  end if;

  delete from public.lti_course_grants g where g.expires_at < now();
  if r.context_id is not null and char_length(r.context_id) between 1 and 255 then
    insert into public.lti_course_grants (user_id, platform_id, context_id, course_role, expires_at)
      values (auth.uid(), plat_id, r.context_id, r.course_role, now() + interval '30 minutes')
      on conflict (user_id) do update
        set platform_id = excluded.platform_id, context_id = excluded.context_id,
            course_role = excluded.course_role,
            expires_at = excluded.expires_at;

    -- A student learner of a linked course joins its class (if still open),
    -- once: a removal by the teacher sticks.
    if r.course_role = 'learner'
       and (select p.role from public.profiles p where p.id = auth.uid()) = 'student' then
      select cc.class_id into cls
        from public.lti_course_classes cc
        join public.classes c on c.id = cc.class_id
       where cc.platform_id = plat_id and cc.context_id = r.context_id
         and c.archived_at is null;
      if cls is not null then
        insert into public.lti_course_enrolments (platform_id, context_id, user_id, class_id)
          values (plat_id, r.context_id, auth.uid(), cls)
          on conflict do nothing;
        if found then
          insert into public.class_enrollments (class_id, student_id)
            values (cls, auth.uid())
            on conflict do nothing;
        end if;
      end if;
    end if;
  else
    delete from public.lti_course_grants g where g.user_id = auth.uid();
  end if;

  return query select r.platform_label, r.course_role, r.context_id, r.already_linked, r.taken_over;
end;
$$;


revoke execute on function public.link_lti_account(text, text, boolean) from public, anon;
grant execute on function public.link_lti_account(text, text, boolean) to authenticated;
