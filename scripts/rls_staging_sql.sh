#!/usr/bin/env bash
# Genera la variante de supabase/tests/rls_test.sql para correr en staging por el SQL
# editor o el MCP (una sola llamada). Sin begin/rollback explícitos: la última sentencia
# SIEMPRE lanza una excepción (RLS_OK o RLS_FAIL), así la transacción implícita se revierte
# y no queda ningún dato sintético en staging.
set -euo pipefail
cd "$(dirname "$0")/.."
sed -e '/^begin;$/d' -e '/^rollback;$/d' -e '/^select n, case when ok/d' \
    -e "s/raise notice 'RLS_OK/raise exception 'RLS_OK/" supabase/tests/rls_test.sql
