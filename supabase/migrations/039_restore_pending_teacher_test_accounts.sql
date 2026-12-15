-- 039 — Remettre les deux comptes de test « pending_teacher » en attente
--
-- Contexte (14/12/2026) : les deux comptes de test en attente d'approbation
-- enseignant (migration 006 : ...104, migration 022b : École B ...204) ont été
-- approuvés par erreur depuis /app/institution en prod. Ce sont des comptes de
-- test : les auditeurs rbac-flow-tester et institution-rbac-auditor ont besoin
-- qu'ils restent `pending_teacher` (tests d'approbation, refus
-- cross-institution).
--
-- Effet : ces DEUX identifiants seulement repassent de `teacher` à
-- `pending_teacher`. role_requested_at est conservé (approve_teacher ne le
-- touche pas), la note de demande reste vide (comme dans 006/022b).
-- Sur une base sans ces comptes (seeds 006/022b non joués), elle ne fait rien.
-- Garde-fous : la migration échoue sans rien changer si un de ces comptes
-- n'est pas dans l'état attendu (ni teacher ni pending_teacher) ou s'il possède
-- déjà une classe. Rejouable : un compte déjà en attente n'est pas touché.
--
-- Triggers : comme 006/022b, la migration tourne sans auth.uid() et désactive
-- prevent_role_escalation_trigger et teacher_request_fields_guard le temps de
-- l'UPDATE, dans la même transaction.
--
-- Rollback : rejouer l'approbation depuis /app/institution (RPC
-- approve_teacher), qui écrit sa ligne d'audit habituelle.

do $$
declare
  test_ids constant uuid[] := array[
    '11111111-1111-1111-1111-111111111104'::uuid,
    '22222222-2222-2222-2222-222222222204'::uuid
  ];
  bad_count int;
  class_count int;
  changed int;
begin
  -- Base sans les comptes de test (06/022b non joués) : rien à faire.
  if not exists (select 1 from public.profiles where id = any (test_ids)) then
    raise notice '039: aucun compte de test ici, rien à faire';
    return;
  end if;

  -- Avant : chaque compte existe et est teacher ou pending_teacher.
  select count(*) into bad_count
    from unnest(test_ids) as t(id)
    left join public.profiles p on p.id = t.id
   where p.id is null or p.role not in ('teacher', 'pending_teacher');
  if bad_count > 0 then
    raise exception '039: % compte(s) de test absent(s) ou dans un rôle inattendu, rien n''est changé', bad_count;
  end if;

  select count(*) into class_count
    from public.classes where teacher_id = any (test_ids);
  if class_count > 0 then
    raise exception '039: les comptes de test possèdent % classe(s), rien n''est changé', class_count;
  end if;

  alter table public.profiles disable trigger prevent_role_escalation_trigger;
  alter table public.profiles disable trigger teacher_request_fields_guard;

  update public.profiles
     set role = 'pending_teacher'
   where id = any (test_ids)
     and role = 'teacher';
  get diagnostics changed = row_count;

  alter table public.profiles enable trigger prevent_role_escalation_trigger;
  alter table public.profiles enable trigger teacher_request_fields_guard;

  -- Après : les deux comptes sont en attente.
  select count(*) into bad_count
    from public.profiles
   where id = any (test_ids) and role <> 'pending_teacher';
  if bad_count > 0 then
    raise exception '039: % compte(s) pas en attente après la mise à jour', bad_count;
  end if;

  raise notice '039: % compte(s) de test remis en attente', changed;
end
$$;
