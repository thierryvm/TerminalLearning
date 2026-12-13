#!/usr/bin/env bash
# Replays every migration on a throwaway local Postgres, then runs the SQL
# test files given as arguments (default: every *.test.sql here).
# Needs a running Postgres reachable with: psql -h "$PGHOST" -p "$PGPORT" -U postgres
#   PGHOST=/tmp/pgt PGPORT=5544 supabase/tests/run.sh
set -u
here="$(cd "$(dirname "$0")" && pwd)"
P="psql -h ${PGHOST:-localhost} -p ${PGPORT:-5432} -U postgres -q -X"
DB=tl_test
$P -c "drop database if exists $DB" -c "create database $DB" >/dev/null
$P -c "alter database $DB set search_path = public, extensions" >/dev/null
$P -d $DB -f "$here/stub.sql" >/dev/null 2>&1
for f in "$here"/../migrations/*.sql; do
  case "$(basename "$f")" in
    # Test-user seeds (need Supabase's full auth.users) and two migrations
    # that use top-level ASSERT (needs psql 17 or Supabase's runner).
    006_*|011_*|012_*|022b_*) continue ;;
  esac
  $P -d $DB -v ON_ERROR_STOP=1 -f "$f" >/dev/null 2>/tmp/migration.err || { echo "migration failed: $(basename "$f")"; cat /tmp/migration.err; exit 1; }
done
# Supabase grants EXECUTE on new public functions to anon/authenticated by
# default privileges; mirror it for the one function a teacher needs to create a class.
$P -d $DB -c "grant execute on function public.generate_invitation_code() to authenticated; grant all on all tables in schema public to anon, authenticated" >/dev/null
status=0
tests=("$@"); [ ${#tests[@]} -eq 0 ] && tests=("$here"/*.test.sql)
for t in "${tests[@]}"; do
  if $P -d $DB -v ON_ERROR_STOP=1 -f "$t" >/dev/null; then echo "PASS $(basename "$t")"; else echo "FAIL $(basename "$t")"; status=1; fi
done
exit $status
