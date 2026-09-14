#!/usr/bin/env bash
set -euo pipefail

# Restore verification never replaces the source shared database.
if [[ "${DEMO_MODE:-}" != "true" || "${NODE_ENV:-development}" == "production" ]]; then
  echo 'Backup recovery verification is blocked outside DEMO_MODE=true development.' >&2
  exit 1
fi
: "${DEMO_SEED_PASSWORD:?Set DEMO_SEED_PASSWORD for the demo configuration.}"
: "${DATABASE_URL:?Set DATABASE_URL for the shared PostgreSQL source database.}"
: "${BACKUP_RESTORE_DATABASE_URL:?Set BACKUP_RESTORE_DATABASE_URL to an empty, isolated restore database.}"

backup_file="${1:?Usage: DEMO_MODE=true scripts/verify-local-backup-recovery.sh path/to/backup.dump}"
if [[ ! -s "$backup_file" ]]; then
  echo 'Backup file is missing or empty.' >&2
  exit 1
fi

if [[ "$BACKUP_RESTORE_DATABASE_URL" == "$DATABASE_URL" ]]; then
  echo 'BACKUP_RESTORE_DATABASE_URL must differ from DATABASE_URL.' >&2
  exit 1
fi

summary_sql="SELECT json_build_object(
  'orders', (SELECT count(*) FROM orders),
  'accounts', (SELECT count(*) FROM accounts),
  'order_events', (SELECT count(*) FROM order_events),
  'sample', (SELECT id::text || ':' || status || ':' || COALESCE((SELECT carrier || '/' || tracking_no FROM shipments WHERE order_id = orders.id LIMIT 1), '-') FROM orders ORDER BY submitted_at, id LIMIT 1)
)::text;"

source_summary="$(printf '%s\n' "$summary_sql" | psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -At)"

restore_has_schema="$(psql "$BACKUP_RESTORE_DATABASE_URL" -v ON_ERROR_STOP=1 -At -c "SELECT to_regclass('public.orders') IS NOT NULL;")"
if [[ "$restore_has_schema" == 't' ]]; then
  echo 'BACKUP_RESTORE_DATABASE_URL already has an orders table; choose an empty isolated database.' >&2
  exit 1
fi

pg_restore -d "$BACKUP_RESTORE_DATABASE_URL" --clean --if-exists < "$backup_file"
restore_summary="$(printf '%s\n' "$summary_sql" | psql "$BACKUP_RESTORE_DATABASE_URL" -v ON_ERROR_STOP=1 -At)"

if [[ "$source_summary" != "$restore_summary" ]]; then
  echo 'Backup recovery verification failed: restored data does not match the source.' >&2
  exit 1
fi

printf 'Backup recovery verification passed for the isolated restore database; it was intentionally retained for inspection.\n'
