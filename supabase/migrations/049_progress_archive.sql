-- ─── 049: Start the lessons over without losing what they unlocked ──────────
--
-- « Recommencer à zéro » (asked by @thierry, 14 and 21 December 2026): the
-- learner sees every lesson as not done, and nothing they opened locks again.
--
-- A restart therefore archives a row instead of deleting it or turning
-- `completed` off:
--   • archived_at NULL      : the lesson is done in the learner's current run;
--   • archived_at NOT NULL  : done once, to do again. It still opens modules.
-- Doing the lesson again sets archived_at back to NULL.
--
-- `completed`, `completed_at` (first pass, server-stamped, 036) and
-- `verified_at` (041) do not move: the teacher's class page, homework dates and
-- certificates keep what was earned. No function reads the new column.
--
-- Written by the learner's browser under the existing "update own" policy: it
-- only changes what its owner sees. A restart is not a GDPR erasure: deletion
-- goes on working as before (002).
--
-- Must be applied BEFORE the front-end that selects the column is deployed.
--
-- Rollback (after rolling the front-end back):
--   alter table public.progress drop column if exists archived_at;

alter table public.progress add column if not exists archived_at timestamptz;

comment on column public.progress.archived_at is
  'NULL = done in the current run; set = the learner restarted the lessons since. Never locks anything, never read by teacher or certificate functions.';

-- PostgREST must see the column at once, or the first sync fails.
notify pgrst, 'reload schema';
