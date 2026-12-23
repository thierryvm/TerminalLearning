-- Migration 050 — LTI 1.3 (Moodle), lot 2a: link a Moodle account to a
-- Terminal Learning account (ADR-011).
--
-- The launch (api/lti/launch) hands the browser a ticket signed with
-- LTI_SECRET (HMAC-SHA256 over "lti-ticket|<payload>", base64url) and sets a
-- __Host-tl_lti_bind cookie whose sha256 is in the ticket. The signed-in user
-- consents on /app/lti; api/lti/link forwards the ticket and the bind cookie
-- value with the user's own JWT to link_lti_account(), which checks:
--   * the signature, with the Vault secret 'lti_ticket_hmac' (= LTI_SECRET);
--   * the expiry, the browser binding, the registration (enabled, same issuer,
--     client and deployment);
--   * single use (lti_ticket_uses).
-- No service_role key: the function is SECURITY DEFINER (to read Vault and
-- the closed tables) but links only auth.uid(), the caller's own account. Links are keyed on (lti_platforms.id, sub), never
-- (iss, sub), so two registrations cannot stand in for each other.
--
-- Setup in production (with the lot 4 go-live): create the Vault secret
-- 'lti_ticket_hmac' (≥ 32 characters) and the same value as LTI_SECRET on
-- Vercel. Without it the function refuses everything.

create table if not exists public.lti_account_links (
  platform_id    uuid        not null references public.lti_platforms(id) on delete cascade,
  lti_sub        text        not null check (char_length(lti_sub) between 1 and 255),
  user_id        uuid        not null references auth.users(id) on delete cascade,
  linked_at      timestamptz not null default now(),
  last_launch_at timestamptz not null default now(),
  primary key (platform_id, lti_sub),
  unique (platform_id, user_id)
);

alter table public.lti_account_links enable row level security;
revoke all on public.lti_account_links from anon, authenticated;
-- A user sees and may remove their own links (unlinking is their right);
-- creating one goes only through link_lti_account().
grant select, delete on public.lti_account_links to authenticated;

drop policy if exists "lti_account_links: select own" on public.lti_account_links;
create policy "lti_account_links: select own" on public.lti_account_links
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "lti_account_links: delete own" on public.lti_account_links;
create policy "lti_account_links: delete own" on public.lti_account_links
  for delete to authenticated using (user_id = (select auth.uid()));

-- Spent ticket ids (single use). Nobody reads or writes it directly.
create table if not exists public.lti_ticket_uses (
  ticket_id  text        primary key check (ticket_id ~ '^[A-Za-z0-9_-]{22}$'),
  expires_at timestamptz not null
);
alter table public.lti_ticket_uses enable row level security;
revoke all on public.lti_ticket_uses from anon, authenticated;

create or replace function public.link_lti_account(p_ticket text, p_bind text)
returns table (platform_label text, course_role text, context_id text, already_linked boolean)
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
   where l.platform_id = plat.id and l.lti_sub = sub;
  if existing is not null and existing <> caller then
    raise exception 'lti: linked_elsewhere' using errcode = '42501';
  end if;

  if existing = caller then
    update public.lti_account_links l set last_launch_at = now()
     where l.platform_id = plat.id and l.lti_sub = sub;
  else
    if exists (select 1 from public.lti_account_links l
                where l.platform_id = plat.id and l.user_id = caller) then
      raise exception 'lti: account_has_other_link' using errcode = '42501';
    end if;
    insert into public.lti_account_links (platform_id, lti_sub, user_id)
      values (plat.id, sub, caller);
  end if;

  return query select plat.label, role, t ->> 'x', existing is not null;
end;
$$;

revoke execute on function public.link_lti_account(text, text) from public, anon;
grant execute on function public.link_lti_account(text, text) to authenticated;

comment on function public.link_lti_account(text, text) is
  'ADR-011 lot 2a — links the caller to the Moodle account of a signed, unexpired, single-use launch ticket opened in the same browser (bind cookie). Vault secret lti_ticket_hmac = LTI_SECRET.';
