#!/usr/bin/env bash
# Corre las migraciones + la prueba de RLS en un Postgres efímero.
#   - Local: levanta un Postgres 16 en .tests/pg (necesita initdb/pg_ctl).
#   - CI: usa $DATABASE_URL (servicio postgres del workflow).
# La misma prueba (supabase/tests/rls_test.sql) se corre contra staging con el MCP/psql.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${DATABASE_URL:-}" ]; then
  PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
  [ -x "$PGBIN/initdb" ] || { echo "No hay initdb; define DATABASE_URL"; exit 1; }
  DIR=".tests/pg"; rm -rf "$DIR"; mkdir -p "$DIR"
  RUNAS=""
  if [ "$(id -u)" = "0" ]; then
    id postgres >/dev/null 2>&1 || useradd -r postgres
    chown -R postgres "$DIR"; RUNAS="sudo -u postgres"
    command -v sudo >/dev/null || RUNAS="su postgres -c"
  fi
  run() { if [ "$RUNAS" = "su postgres -c" ]; then su postgres -c "$*"; elif [ -n "$RUNAS" ]; then $RUNAS "$@"; else "$@"; fi; }
  run "$PGBIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
  run "$PGBIN/pg_ctl" -D "$DIR/data" -o "-p 54329 -k /tmp -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
  trap 'run "$PGBIN/pg_ctl" -D "$DIR/data" -m immediate stop >/dev/null' EXIT
  DATABASE_URL="postgresql://postgres@/postgres?host=/tmp&port=54329"
fi

PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -X)
"${PSQL[@]}" -f supabase/tests/auth_stub.sql >/dev/null
for f in supabase/migrations/*.sql; do
  echo "→ $f"
  "${PSQL[@]}" -f "$f" >/dev/null
done
echo "→ supabase/tests/rls_test.sql"
"${PSQL[@]}" -f supabase/tests/rls_test.sql
