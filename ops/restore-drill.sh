#!/bin/sh
set -eu
: "${RESTORE_DATABASE_URL:?Use a dedicated empty restore database}"
: "${1:?Usage: restore-drill.sh backup.dump}"
# Never pass a production URL; this drill refuses a nonempty public schema.
count=$(psql "$RESTORE_DATABASE_URL" -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")
[ "$count" = 0 ] || { echo 'Restore database must be empty' >&2; exit 1; }
pg_restore --dbname="$RESTORE_DATABASE_URL" --no-owner --exit-on-error "$1"
psql "$RESTORE_DATABASE_URL" -v ON_ERROR_STOP=1 -c 'SELECT count(*) FROM users; SELECT count(*) FROM progress;'
