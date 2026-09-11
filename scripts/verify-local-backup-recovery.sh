#!/usr/bin/env bash
set -euo pipefail

# Restore verification never replaces the source Compose database or its volume.
if [[ "${DEMO_MODE:-}" != "true" || "${NODE_ENV:-development}" == "production" ]]; then
  echo 'Backup recovery verification is blocked outside DEMO_MODE=true development.' >&2
  exit 1
fi
: "${DEMO_SEED_PASSWORD:?Set DEMO_SEED_PASSWORD for the local Compose configuration.}"

backup_file="${1:?Usage: DEMO_MODE=true scripts/verify-local-backup-recovery.sh path/to/backup.dump}"
if [[ ! -s "$backup_file" ]]; then
  echo 'Backup file is missing or empty.' >&2
  exit 1
fi

restore_database="${BACKUP_RESTORE_DB:-eye_order_restore_check}"
if [[ ! "$restore_database" =~ ^[a-zA-Z_][a-zA-Z0-9_]{0,62}$ ]]; then
  echo 'BACKUP_RESTORE_DB must be a PostgreSQL-safe database identifier.' >&2
  exit 1
fi

source_database="$(docker compose exec -T postgres sh -ceu 'printf %s "$POSTGRES_DB"')"
if [[ "$restore_database" == "$source_database" ]]; then
  echo 'BACKUP_RESTORE_DB must differ from the source database.' >&2
  exit 1
fi

summary_sql="SELECT json_build_object(
  'orders', (SELECT count(*) FROM orders),
  'accounts', (SELECT count(*) FROM accounts),
  'order_events', (SELECT count(*) FROM order_events),
  'sample', (SELECT id::text || ':' || status || ':' || COALESCE((SELECT carrier || '/' || tracking_no FROM shipments WHERE order_id = orders.id LIMIT 1), '-') FROM orders ORDER BY submitted_at, id LIMIT 1)
)::text;"

source_summary="$(printf '%s\n' "$summary_sql" | docker compose exec -T postgres sh -ceu 'psql -v ON_ERROR_STOP=1 -At -U "$POSTGRES_USER" -d "$POSTGRES_DB"')"

already_exists="$(docker compose exec -T -e BACKUP_RESTORE_DB="$restore_database" postgres sh -ceu 'psql -At -U "$POSTGRES_USER" -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '\''$BACKUP_RESTORE_DB'\'';"')"
if [[ "$already_exists" == '1' ]]; then
  echo 'BACKUP_RESTORE_DB already exists; choose a new, empty local database name.' >&2
  exit 1
fi

# The target is known to be new and empty. Never delete a pre-existing database.
docker compose exec -T -e BACKUP_RESTORE_DB="$restore_database" postgres sh -ceu 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres -c "CREATE DATABASE \"$BACKUP_RESTORE_DB\";"'

docker compose exec -T -e BACKUP_RESTORE_DB="$restore_database" postgres sh -ceu 'pg_restore -U "$POSTGRES_USER" -d "$BACKUP_RESTORE_DB" --clean --if-exists' < "$backup_file"
restore_summary="$(printf '%s\n' "$summary_sql" | docker compose exec -T -e BACKUP_RESTORE_DB="$restore_database" postgres sh -ceu 'psql -v ON_ERROR_STOP=1 -At -U "$POSTGRES_USER" -d "$BACKUP_RESTORE_DB"')"

if [[ "$source_summary" != "$restore_summary" ]]; then
  echo 'Backup recovery verification failed: restored data does not match the source.' >&2
  exit 1
fi

printf 'Backup recovery verification passed for %s; it was intentionally retained for inspection.\n' "$restore_database"
