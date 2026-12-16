#!/usr/bin/env bash
# Replays every migration in order on a disposable PostgreSQL database, then
# runs the privilege and lifecycle assertions in tests/db/assertions.sql.
# Usage: PGURL=postgres://postgres@localhost:5432/postgres bash tests/db/replay.sh
# The target must be a throwaway database. The script refuses Supabase hosts.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
: "${PGURL:?set PGURL to a disposable PostgreSQL database}"
case "$PGURL" in *supabase.co*|*supabase.com*|*pooler.supabase*) echo "refusing to run against a Supabase host" >&2; exit 2;; esac
db="alagbara_replay_$$"
psql "$PGURL" -v ON_ERROR_STOP=1 -qc "create database $db"
trap 'psql "$PGURL" -qc "drop database if exists $db" >/dev/null' EXIT
target="${PGURL%/*}/$db"
psql "$target" -v ON_ERROR_STOP=1 -q -f "$here/supabase-stubs.sql"
for f in "$root"/supabase/migrations/*.sql; do
  echo "apply $(basename "$f")"
  psql "$target" -v ON_ERROR_STOP=1 -q -1 -f "$f"
done
psql "$target" -v ON_ERROR_STOP=1 -q -f "$here/assertions.sql"
echo "replay and assertions passed"
