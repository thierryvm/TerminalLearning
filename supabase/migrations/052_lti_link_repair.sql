-- Migration 052 — LTI 1.3 (Moodle), repairing a wrong link (ADR-011).
--
-- Migration 050 let only the Terminal Learning account that holds a link
-- remove it. If a student's Moodle account got linked to someone else's
-- account (a session left open on a school PC, a pre-planted sign-in), the
-- student was stuck with 'linked_elsewhere' on every launch. Now:
--   * link_lti_account(ticket, bind, p_take_over => true) moves the link to the
--     caller. A fresh, platform-signed, browser-bound launch of that Moodle
--     account is the proof of ownership; the caller asks for it explicitly.
--   * get_my_lti_links() lists the caller's links with the school's name
--     (lti_platforms stays closed to students), for the profile screen where
--     a link can be removed (delete own, migration 050).
-- Not applied in production while LTI is off: goes with 046 and 050 at go-live.

alter table public.lti_account_links add column if not exists taken_over_at timestamptz;

-- Every take-over leaves a trace: which Moodle account moved, from whom, to
-- whom, when. No client reads it (RLS on, no grant); support and audits do.
create table if not exists public.lti_link_takeovers (
  id               bigint generated always as identity primary key,
  platform_id      uuid not null references public.lti_platforms(id) on delete cascade,
  lti_sub          text not null,
  previous_user_id uuid references auth.users(id) on delete set null,
  new_user_id      uuid references auth.users(id) on delete set null,
  taken_over_at    timestamptz not null default now()
);
alter table public.lti_link_takeovers enable row level security;
revoke all on public.lti_link_takeovers from public, anon, authenticated;

drop function if exists public.link_lti_account(text, text);

create or replace function public.link_lti_account(p_ticket text, p_bind text, p_take_over boolean default false)
returns table (platform_label text, course_role text, context_id text, already_linked boolean, taken_over boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller   uuid := auth.uid();
  now_ms   bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  secret   text;
  payload  text;
  expected text;
  t        jsonb;
  exp_ms   bigint;
  plat     public.lti_platforms%rowtype;
  sub      text;
  role     text;
  existing uuid;
begin
  if caller is null then
    raise exception 'lti: signed_out' using errcode = '42501';
  end if;
  if p_ticket is null or char_length(p_ticket) > 4096
     or p_ticket !~ '^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$' then
    raise exception 'lti: invalid_ticket' using errcode = '22023';
  end if;
  if p_bind is null or p_bind !~ '^[A-Za-z0-9_-]{43}$' then
    raise exception 'lti: browser_mismatch' using errcode = '42501';
  end if;

  select decrypted_secret into secret
    from vault.decrypted_secrets
   where name = 'lti_ticket_hmac'
   limit 1;
  if secret is null or char_length(secret) < 32 then
    raise exception 'lti: not_configured' using errcode = '42501';
  end if;

  payload := split_part(p_ticket, '.', 1);
  expected := rtrim(translate(encode(
    extensions.hmac(convert_to('lti-ticket|' || payload, 'UTF8'), convert_to(secret, 'UTF8'), 'sha256'),
    'base64'), '+/', '-_'), '=');
  if expected is distinct from split_part(p_ticket, '.', 2) then
    raise exception 'lti: invalid_ticket' using errcode = '42501';
  end if;

  -- Signed by us: the payload is our own JSON. Still parsed defensively.
  begin
    t := convert_from(decode(
      rpad(translate(payload, '-_', '+/'), ((char_length(payload) + 3) / 4) * 4, '='),
      'base64'), 'UTF8')::jsonb;
    exp_ms := (t ->> 'e')::bigint;
  exception when others then
    raise exception 'lti: invalid_ticket' using errcode = '22023';
  end;
  if jsonb_typeof(t) <> 'object' or t ->> 'v' is distinct from '1' then
    raise exception 'lti: invalid_ticket' using errcode = '22023';
  end if;
  if exp_ms is null or exp_ms < now_ms or exp_ms > now_ms + 15 * 60000 then
    raise exception 'lti: expired' using errcode = '42501';
  end if;

  -- The ticket only works in the browser that received the launch.
  if rtrim(translate(encode(extensions.digest(convert_to(p_bind, 'UTF8'), 'sha256'), 'base64'), '+/', '-_'), '=')
     is distinct from t ->> 'b' then
    raise exception 'lti: browser_mismatch' using errcode = '42501';
  end if;

  sub := t ->> 'u';
  role := t ->> 'r';
  if sub is null or char_length(sub) not between 1 and 255
     or role is null or role not in ('instructor', 'learner')
     or coalesce(t ->> 'j', '') !~ '^[A-Za-z0-9_-]{22}$'
     or coalesce(t ->> 'p', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'lti: invalid_ticket' using errcode = '22023';
  end if;

  -- The registration must still be the one that signed the launch.
  select * into plat from public.lti_platforms p
   where p.id = (t ->> 'p')::uuid
     and p.enabled
     and p.issuer = t ->> 'i'
     and p.client_id = t ->> 'c'
     and (t ->> 'd') = any (p.deployment_ids);
  if not found then
    raise exception 'lti: platform_unavailable' using errcode = '42501';
  end if;

  -- Single use. Rolled back with everything else if a later check refuses.
  delete from public.lti_ticket_uses where expires_at < now();
  insert into public.lti_ticket_uses (ticket_id, expires_at)
    values (t ->> 'j', to_timestamp(exp_ms / 1000.0))
    on conflict do nothing;
  if not found then
    raise exception 'lti: ticket_used' using errcode = '42501';
  end if;

  select l.user_id into existing from public.lti_account_links l
   where l.platform_id = plat.id and l.lti_sub = sub
   for update;
  -- The launch proves this browser's user holds the Moodle account (platform
  -- signature + nonce + bind cookie). A Moodle account linked to the wrong
  -- Terminal Learning account (shared lab PC, someone else's session left
  -- open) is moved here, but only on an explicit request.
  if existing is not null and existing <> caller then
    if not coalesce(p_take_over, false) then
      raise exception 'lti: linked_elsewhere' using errcode = '42501';
    end if;
    if exists (select 1 from public.lti_account_links l
                where l.platform_id = plat.id and l.user_id = caller) then
      raise exception 'lti: account_has_other_link' using errcode = '42501';
    end if;
    begin
      update public.lti_account_links l
         set user_id = caller, linked_at = now(), last_launch_at = now(), taken_over_at = now()
       where l.platform_id = plat.id and l.lti_sub = sub;
    exception when unique_violation then
      -- A link of the caller's on this platform appeared meanwhile.
      raise exception 'lti: account_has_other_link' using errcode = '42501';
    end;
    insert into public.lti_link_takeovers (platform_id, lti_sub, previous_user_id, new_user_id)
      values (plat.id, sub, existing, caller);
    return query select plat.label, role, t ->> 'x', false, true;
    return;
  end if;

  if existing = caller then
    update public.lti_account_links l set last_launch_at = now()
     where l.platform_id = plat.id and l.lti_sub = sub;
  else
    if exists (select 1 from public.lti_account_links l
                where l.platform_id = plat.id and l.user_id = caller) then
      raise exception 'lti: account_has_other_link' using errcode = '42501';
    end if;
    begin
      insert into public.lti_account_links (platform_id, lti_sub, user_id)
        values (plat.id, sub, caller);
    exception when unique_violation then
      raise exception 'lti: account_has_other_link' using errcode = '42501';
    end;
  end if;

  return query select plat.label, role, t ->> 'x', existing is not null, false;
end;
$$;

revoke execute on function public.link_lti_account(text, text, boolean) from public, anon;
grant execute on function public.link_lti_account(text, text, boolean) to authenticated;

comment on function public.link_lti_account(text, text, boolean) is
  'ADR-011 — links the caller to the Moodle account of a signed, unexpired, single-use launch ticket opened in the same browser (bind cookie); with p_take_over, moves a link held by another account. Vault secret lti_ticket_hmac = LTI_SECRET.';

create or replace function public.get_my_lti_links()
returns table (platform_id uuid, platform_label text, linked_at timestamptz, last_launch_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select l.platform_id, p.label, l.linked_at, l.last_launch_at
    from public.lti_account_links l
    join public.lti_platforms p on p.id = l.platform_id
   where l.user_id = auth.uid()
   order by l.linked_at;
$$;

revoke execute on function public.get_my_lti_links() from public, anon;
grant execute on function public.get_my_lti_links() to authenticated;
