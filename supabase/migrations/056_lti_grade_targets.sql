-- Migration 056: where to send the signed-in learner's grade (phase 4, lot 3b, ADR-011).
--
-- api/verify-lesson calls my_lti_grade_targets() with the learner's own JWT,
-- right after the server has recorded a verified lesson. The answer holds:
--   • targets: the Moodle gradebook lines kept at launch (055) for THIS user's
--     Moodle accounts (lti_account_links, by auth.uid(): never a parameter),
--     on enabled platforms that have a token URL;
--   • verified: the lesson ids the server has verified for this user
--     (progress.verified_at, which only record_verified_pass can set, 041).
-- The score is computed on the server from that list, never sent by the browser.
-- Nothing is writable here. Migration 054 closes default privileges: every grant is explicit.
--
-- Rollback:
--   drop function if exists public.my_lti_grade_targets();

create or replace function public.my_lti_grade_targets()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'targets', coalesce((
      select jsonb_agg(t order by t.updated_at desc)
        from (
          select p.issuer, p.client_id, p.auth_token_url, a.lineitem_url, a.lti_sub, a.updated_at
            from public.lti_account_links l
            join public.lti_platforms p on p.id = l.platform_id and p.enabled and p.auth_token_url is not null
            join public.lti_ags_targets a on a.platform_id = l.platform_id and a.lti_sub = l.lti_sub
           where l.user_id = auth.uid()
           order by a.updated_at desc
           limit 2
        ) t
    ), '[]'::jsonb),
    'verified', coalesce((
      select jsonb_agg(pr.lesson_id order by pr.lesson_id)
        from public.progress pr
       where pr.user_id = auth.uid() and pr.verified_at is not null
    ), '[]'::jsonb)
  )
  where auth.uid() is not null
$$;

revoke all on function public.my_lti_grade_targets() from public, anon;
grant execute on function public.my_lti_grade_targets() to authenticated;

comment on function public.my_lti_grade_targets() is
  'Gradebook lines of the caller''s linked Moodle accounts and the caller''s server-verified lessons (lot 3b, ADR-011).';
