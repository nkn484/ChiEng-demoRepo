#!/bin/sh
set -eu
: "${DATABASE_URL:?DATABASE_URL required}"
: "${1:?Usage: backup.sh /secure/path/backup.dump}"
umask 077
pg_dump --dbname="$DATABASE_URL" --format=custom --file="$1"
pg_restore --list "$1" >/dev/null
