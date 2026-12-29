#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export PGHOST="$PWD/.testdb" PGPORT=54813 PGDATABASE=postgres
if [ "${1:-start}" = stop ]; then
 pg_ctl -D "$PGHOST" stop
 exit
fi
if ! test -f "$PGHOST/PG_VERSION"; then
 initdb -D "$PGHOST" -A trust --no-locale -E UTF8
fi
if ! pg_ctl -D "$PGHOST" status >/dev/null; then
 pg_ctl -D "$PGHOST" -l "$PGHOST/server.log" -o "-k '$PGHOST' -c listen_addresses='' -p $PGPORT" start
fi
if [ "$(psql -Atc "select to_regclass('public.ma_updates') is null")" = t ]; then
 psql -v ON_ERROR_STOP=1 -f tests/bootstrap.sql -f supabase/migrations/001_ma.sql -f supabase/migrations/002_rpc_boundary.sql
fi
if [ "$(psql -Atc "select to_regclass('ma.rooms') is null")" = t ]; then
 psql -v ON_ERROR_STOP=1 -f supabase/migrations/003_v2.sql
fi
if [ "$(psql -Atc "select count(*) from information_schema.columns where table_schema='ma' and table_name='members' and column_name='gear'")" = 0 ]; then
  psql -v ON_ERROR_STOP=1 -f supabase/migrations/004_ux.sql
fi
