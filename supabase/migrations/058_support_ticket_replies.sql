-- Migration 058: written reply on a support ticket, and a notice for its owner.
--
-- Until now the owner of a ticket could only come back and look at its status.
-- The super_admin can now write one reply (editable), and the ticket records
-- when something new happened for its owner: a status change or a reply. The
-- application shows a badge while owner_update_at is newer than owner_seen_at.
--
-- Rights are unchanged: the owner reads their own row, only a super_admin
-- updates it (028). The owner has no UPDATE right, so "seen" goes through the
-- RPC mark_support_ticket_seen(). The dates are always set by the server.
--
-- Compatible with the code already deployed (new nullable columns only):
-- apply it BEFORE the new code. Idempotent.
--
-- Rollback: redeploy the previous code, then drop the trigger, the two
-- functions and the five columns. Dropping admin_reply loses the replies.

begin;

alter table public.support_tickets
  add column if not exists admin_reply     text,
  add column if not exists replied_at      timestamptz,
  add column if not exists owner_update_at timestamptz,
  add column if not exists owner_seen_at   timestamptz;

alter table public.support_tickets
  add column if not exists has_owner_update boolean
    generated always as (
      owner_update_at is not null
      and (owner_seen_at is null or owner_update_at > owner_seen_at)
    ) stored;

alter table public.support_tickets
  drop constraint if exists support_tickets_admin_reply_length;
alter table public.support_tickets
  add constraint support_tickets_admin_reply_length
  check (admin_reply is null or length(admin_reply) between 1 and 4000);

comment on column public.support_tickets.admin_reply is
  'Migration 058. Reply of the super_admin, read by the owner of the ticket.';
comment on column public.support_tickets.has_owner_update is
  'Migration 058. True while the owner has not seen the last status change or reply.';

create or replace function public.track_support_ticket_owner_update()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if TG_OP = 'INSERT' then
    NEW.admin_reply     := null;
    NEW.replied_at      := null;
    NEW.owner_update_at := null;
    NEW.owner_seen_at   := null;
    return NEW;
  end if;

  NEW.admin_reply     := nullif(btrim(NEW.admin_reply, E' \t\r\n'), '');
  NEW.replied_at      := OLD.replied_at;
  NEW.owner_update_at := OLD.owner_update_at;
  -- Only mark_support_ticket_seen() may move this date.
  if coalesce(current_setting('app.support_ticket_seen', true), '') <> '1' then
    NEW.owner_seen_at := OLD.owner_seen_at;
  end if;

  if NEW.admin_reply is distinct from OLD.admin_reply then
    NEW.replied_at := case when NEW.admin_reply is null then null else now() end;
    if NEW.admin_reply is not null then
      NEW.owner_update_at := now();
    end if;
  end if;
  if NEW.status is distinct from OLD.status then
    NEW.owner_update_at := now();
  end if;
  return NEW;
end;
$$;

drop trigger if exists support_tickets_track_owner_update on public.support_tickets;
create trigger support_tickets_track_owner_update
  before insert or update on public.support_tickets
  for each row
  execute function public.track_support_ticket_owner_update();

revoke execute on function public.track_support_ticket_owner_update() from public, anon, authenticated;

-- p_seen_until is the owner_update_at the page displayed: an update that lands
-- after the page was loaded stays unseen.
create or replace function public.mark_support_ticket_seen(p_ticket_id uuid, p_seen_until timestamptz)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null or p_ticket_id is null or p_seen_until is null then
    return;
  end if;
  perform set_config('app.support_ticket_seen', '1', true);
  update public.support_tickets
     set owner_seen_at = greatest(owner_seen_at, least(p_seen_until, now()))
   where id = p_ticket_id
     and user_id = auth.uid()
     and has_owner_update;
  perform set_config('app.support_ticket_seen', '', true);
end;
$$;

revoke execute on function public.mark_support_ticket_seen(uuid, timestamptz) from public, anon;
grant execute on function public.mark_support_ticket_seen(uuid, timestamptz) to authenticated;

comment on function public.mark_support_ticket_seen(uuid, timestamptz) is
  'Migration 058. The owner of a ticket marks its last update as seen. SECURITY DEFINER: the owner has no UPDATE right on support_tickets. Silent on a ticket that is not theirs.';

commit;
