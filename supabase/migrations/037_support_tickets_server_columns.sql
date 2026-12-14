-- Migration 037 — support_tickets : colonnes serveur, une notification par ticket, quotas
-- Audit profond du 14/12/2026, constat sécurité M1 (rafale d'e-mails vers l'admin).
--
-- Le problème. La migration 028 donne `grant insert` sur toute la table et la
-- politique INSERT ne vérifie que `user_id = auth.uid()`. Un utilisateur connecté
-- pouvait donc écrire lui-même `created_at`. Or `/api/support/notify` n'envoie un
-- e-mail que pour un ticket « frais » (créé il y a moins de 60 s) : avec
-- `created_at = '2099-01-01'`, le ticket restait frais pour toujours et la
-- notification pouvait être rejouée sans fin. Rien ne limitait non plus le nombre
-- de tickets insérés par utilisateur.
--
-- Ce que fait cette migration :
--   1. Trigger BEFORE INSERT : `created_at`, `status`, `resolved_*`,
--      `ai_triage_summary` et `notified_at` sont imposés par le serveur, quelle
--      que soit la valeur envoyée par le client.
--   2. Colonne `notified_at` + RPC `claim_support_ticket_notification(uuid)` :
--      la notification d'un ticket se réserve une seule fois, de façon atomique.
--      L'endpoint n'envoie l'e-mail que si la réservation réussit.
--   3. Quotas par utilisateur, comptés dans un journal que l'utilisateur ne peut
--      ni lire ni modifier (supprimer ses tickets ne remet pas le compteur à zéro) :
--      30 tickets par heure glissante, 5 notifications par heure glissante.
--   4. Plafond global de 50 notifications par heure, tous comptes confondus :
--      ouvrir beaucoup de comptes ne permet pas d'inonder la boîte de l'admin.
--   5. Trigger BEFORE UPDATE : `created_at` et `user_id` ne changent jamais,
--      `notified_at` ne change que par la RPC de réservation.
--
-- Compatibilité : l'ancien code de l'endpoint continue de fonctionner avec cette
-- migration (il n'appelle pas la RPC). Elle s'applique donc AVANT le déploiement
-- du nouveau code. Idempotente (create or replace / if not exists / drop if exists).

-- ─── 1. Colonne notified_at ────────────────────────────────────────────────
alter table public.support_tickets
  add column if not exists notified_at timestamptz;

comment on column public.support_tickets.notified_at is
  'Migration 037. Date de réservation de la notification e-mail. Écrite une seule fois par claim_support_ticket_notification() ; forcée à NULL à l''INSERT.';

-- ─── 2. Journal des événements (quotas) ────────────────────────────────────
-- Aucune politique RLS, aucun grant : seules les fonctions SECURITY DEFINER
-- ci-dessous y écrivent. Les lignes de plus de 24 h sont purgées à chaque
-- création de ticket (pour son auteur) et à chaque réservation (pour tous).
-- Donnée personnelle minimale (user_id + date), supprimée avec le compte.
create table if not exists public.support_ticket_events (
  id         bigint      generated always as identity primary key,
  user_id    uuid        not null references auth.users(id) on delete cascade,
  kind       text        not null check (kind in ('insert', 'notify')),
  created_at timestamptz not null default now()
);

alter table public.support_ticket_events enable row level security;

revoke all on public.support_ticket_events from public;
revoke all on public.support_ticket_events from anon;
revoke all on public.support_ticket_events from authenticated;

create index if not exists support_ticket_events_user_kind_created_idx
  on public.support_ticket_events (user_id, kind, created_at desc);

comment on table public.support_ticket_events is
  'Migration 037. Journal interne des créations de tickets et des notifications, pour les quotas par utilisateur. Sans politique RLS ni grant : écrit uniquement par enforce_support_ticket_insert() et claim_support_ticket_notification(). Purge à 24 h.';

-- ─── 3. Trigger BEFORE INSERT : colonnes serveur + quota de création ───────
create or replace function public.enforce_support_ticket_insert()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  acting_uid   uuid := auth.uid();
  recent_count integer;
begin
  -- Colonnes sous contrôle du serveur : la valeur du client est ignorée.
  NEW.created_at        := now();
  NEW.status            := 'open';
  NEW.resolved_at       := null;
  NEW.resolved_by       := null;
  NEW.ai_triage_summary := null;
  NEW.notified_at       := null;

  -- Appel backend (service_role, auth.uid() NULL) : pas de quota.
  if acting_uid is null then
    return NEW;
  end if;

  -- Sérialise les insertions concurrentes d'un même utilisateur, sinon deux
  -- transactions simultanées compteraient chacune sous le plafond.
  perform pg_advisory_xact_lock(hashtextextended('support_ticket_quota:' || acting_uid::text, 0));

  delete from public.support_ticket_events
   where user_id = acting_uid
     and created_at < now() - interval '24 hours';

  select count(*) into recent_count
    from public.support_ticket_events
   where user_id = acting_uid
     and kind = 'insert'
     and created_at > now() - interval '1 hour';

  if recent_count >= 30 then
    raise exception 'support_ticket_quota_exceeded'
      using errcode = 'P0001',
            hint = 'Trop de signalements envoyés en une heure. Réessaie plus tard.';
  end if;

  insert into public.support_ticket_events (user_id, kind) values (acting_uid, 'insert');

  return NEW;
end;
$$;

drop trigger if exists support_tickets_enforce_insert on public.support_tickets;
create trigger support_tickets_enforce_insert
  before insert on public.support_tickets
  for each row
  execute function public.enforce_support_ticket_insert();

revoke execute on function public.enforce_support_ticket_insert() from public, anon, authenticated;

comment on function public.enforce_support_ticket_insert() is
  'TRIGGER BEFORE INSERT sur support_tickets (migration 037). Impose created_at = now(), status = open, resolved_* / ai_triage_summary / notified_at à NULL, et applique le quota de 30 tickets par heure et par utilisateur. SECURITY DEFINER pour écrire support_ticket_events. EXECUTE révoqué : appelée par trigger, jamais en RPC.';

-- ─── 4. Trigger BEFORE UPDATE : colonnes serveur figées ────────────────────
-- Même un super_admin (ou un jeton super_admin volé) ne peut pas remettre
-- notified_at à NULL pour rejouer une notification, ni réécrire created_at
-- ou le propriétaire d'un ticket. La valeur d'origine est conservée en silence.
create or replace function public.protect_support_ticket_server_columns()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  NEW.created_at := OLD.created_at;
  NEW.user_id    := OLD.user_id;
  if coalesce(current_setting('app.support_ticket_claim', true), '') <> '1' then
    NEW.notified_at := OLD.notified_at;
  end if;
  return NEW;
end;
$$;

drop trigger if exists support_tickets_protect_server_columns on public.support_tickets;
create trigger support_tickets_protect_server_columns
  before update on public.support_tickets
  for each row
  execute function public.protect_support_ticket_server_columns();

revoke execute on function public.protect_support_ticket_server_columns() from public, anon, authenticated;

comment on function public.protect_support_ticket_server_columns() is
  'TRIGGER BEFORE UPDATE sur support_tickets (migration 037). Fige created_at et user_id ; notified_at ne change que dans la transaction de claim_support_ticket_notification() (drapeau local app.support_ticket_claim).';

-- ─── 5. RPC : réserver la notification d'un ticket (une seule fois) ────────
-- Retourne true si l'appelant est propriétaire du ticket, que le ticket a
-- moins de 2 minutes, qu'aucune notification n'a déjà été réservée, que
-- l'utilisateur est sous son quota de 5 notifications par heure et que le
-- plafond global de 50 par heure n'est pas atteint. Sinon false,
-- sans dire pourquoi (pas d'oracle sur l'existence d'un ticket).
create or replace function public.claim_support_ticket_notification(p_ticket_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  acting_uid   uuid := auth.uid();
  recent_count integer;
  claimed_id   uuid;
begin
  if acting_uid is null or p_ticket_id is null then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('support_ticket_quota:' || acting_uid::text, 0));

  -- Purge du journal (tous utilisateurs) : rien ne reste plus de 24 h.
  delete from public.support_ticket_events
   where created_at < now() - interval '24 hours';

  select count(*) into recent_count
    from public.support_ticket_events
   where user_id = acting_uid
     and kind = 'notify'
     and created_at > now() - interval '1 hour';

  if recent_count >= 5 then
    return false;
  end if;

  -- Plafond global : au-delà de 50 notifications par heure tous comptes
  -- confondus, plus d'e-mail (les tickets restent visibles au panneau admin).
  -- Verrou à clé fixe pour que deux réservations simultanées ne passent pas
  -- toutes les deux sous le plafond.
  perform pg_advisory_xact_lock(hashtextextended('support_ticket_quota:global', 0));

  select count(*) into recent_count
    from public.support_ticket_events
   where kind = 'notify'
     and created_at > now() - interval '1 hour';

  if recent_count >= 50 then
    return false;
  end if;

  -- Autorise, pour cette transaction seulement, l'écriture de notified_at
  -- (voir protect_support_ticket_server_columns).
  perform set_config('app.support_ticket_claim', '1', true);

  update public.support_tickets
     set notified_at = now()
   where id = p_ticket_id
     and user_id = acting_uid
     and notified_at is null
     and created_at > now() - interval '2 minutes'
     and created_at <= now()
  returning id into claimed_id;

  -- Referme l'autorisation tout de suite : aucun autre UPDATE de la même
  -- transaction ne doit pouvoir toucher notified_at.
  perform set_config('app.support_ticket_claim', '', true);

  if claimed_id is null then
    return false;
  end if;

  insert into public.support_ticket_events (user_id, kind) values (acting_uid, 'notify');
  return true;
end;
$$;

revoke execute on function public.claim_support_ticket_notification(uuid) from public, anon;
grant execute on function public.claim_support_ticket_notification(uuid) to authenticated;

comment on function public.claim_support_ticket_notification(uuid) is
  'Migration 037. Réserve de façon atomique la notification e-mail d''un ticket : true une seule fois par ticket, pour son propriétaire, dans les 2 minutes après la création, sous le quota de 5 notifications par heure et par compte et le plafond global de 50 par heure. Appelée par /api/support/notify avec le jeton de l''utilisateur. SECURITY DEFINER : l''utilisateur n''a aucun droit UPDATE sur support_tickets.';
