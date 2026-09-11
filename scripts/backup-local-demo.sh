#!/usr/bin/env bash
set -euo pipefail

# This command is deliberately limited to the local, virtual-data Compose demo.
if [[ "${DEMO_MODE:-}" != "true" || "${NODE_ENV:-development}" == "production" ]]; then
  echo 'Local demo backup is blocked outside DEMO_MODE=true development.' >&2
  exit 1
fi
: "${DEMO_SEED_PASSWORD:?Set DEMO_SEED_PASSWORD for the local Compose configuration.}"

umask 077
backup_dir="${BACKUP_DIR:-./var/backups}"
mkdir -p "$backup_dir"

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup_file="$backup_dir/eye-order-$timestamp.dump"
staging_file="$backup_file.partial"

cleanup() {
  rm -f "$staging_file"
}
trap cleanup EXIT

docker compose exec -T postgres sh -ceu 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$staging_file"
test -s "$staging_file"
mv "$staging_file" "$backup_file"
trap - EXIT

# Keep the seven most recent local demo dumps. The backup just created is always retained.
find "$backup_dir" -maxdepth 1 -name 'eye-order-*.dump' -type f -printf '%T@ %p\n' \
  | sort -nr \
  | tail -n +8 \
  | cut -d' ' -f2- \
  | while IFS= read -r obsolete_file; do
      [[ -n "$obsolete_file" ]] && rm -f -- "$obsolete_file"
    done

printf 'Local demo backup created: %s\n' "$backup_file"
