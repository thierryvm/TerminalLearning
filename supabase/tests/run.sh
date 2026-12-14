#!/usr/bin/env bash
# Replays every migration on a throwaway local Postgres, then runs the SQL
# test files given as arguments (default: every *.test.sql here), each one
# on its own copy of the migrated database.
# Needs a running Postgres reachable with: psql -h "$PGHOST" -p "$PGPORT" -U postgres
#   PGHOST=/tmp/pgt PGPORT=5544 supabase/tests/run.sh
set -u
here="$(cd "$(dirname "$0")" && pwd)"
P="psql -h ${PGHOST:-localhost} -p ${PGPORT:-5432} -U postgres -q -X"
DB=tl_tpl
$P -c "drop database if exists $DB" -c "create database $DB" >/dev/null
$P -c "alter database $DB set search_path = public, extensions" >/dev/null
$P -d $DB -v ON_ERROR_STOP=1 -f "$here/stub.sql" >/dev/null || { echo "stub.sql failed"; exit 1; }
for f in "$here"/../migrations/*.sql; do
  case "$(basename "$f")" in
    # Test-user seeds (need Supabase's full auth.users) and two migrations
    # that use top-level ASSERT (needs psql 17 or Supabase's runner).
    006_*|011_*|012_*|022b_*) continue ;;
  esac
  $P -d $DB -v ON_ERROR_STOP=1 -f "$f" >/dev/null 2>/tmp/migration.err || { echo "migration failed: $(basename "$f")"; cat /tmp/migration.err; exit 1; }
done
# Supabase grants table and function privileges to anon/authenticated by
# default; RLS does the filtering. Mirror only what these tests exercise, so
# an explicit REVOKE in a migration (e.g. support_tickets from anon) stays visible.
$P -d $DB -c "grant execute on function public.generate_invitation_code() to authenticated; grant select, insert, update, delete on public.institutions, public.profiles, public.classes, public.class_enrollments, public.progress to authenticated" >/dev/null
status=0
tests=("$@"); [ ${#tests[@]} -eq 0 ] && tests=("$here"/*.test.sql)
for t in "${tests[@]}"; do
  # Each test file starts from a fresh copy of the migrated database.
  $P -c "drop database if exists tl_test" -c "create database tl_test template $DB" >/dev/null
  if $P -d tl_test -v ON_ERROR_STOP=1 -f "$t" >/dev/null; then echo "PASS $(basename "$t")"; else echo "FAIL $(basename "$t")"; status=1; fi
done
exit $status
