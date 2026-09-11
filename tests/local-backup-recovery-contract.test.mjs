import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const backup = await readFile(new URL('../scripts/backup-local-demo.sh', import.meta.url), 'utf8');
const verify = await readFile(new URL('../scripts/verify-local-backup-recovery.sh', import.meta.url), 'utf8');

test('backs up only the local Compose database and retains seven dumps', () => {
  assert.match(backup, /DEMO_MODE.*true/);
  assert.match(backup, /DEMO_SEED_PASSWORD/);
  assert.match(backup, /docker compose exec -T postgres/);
  assert.match(backup, /pg_dump -U "\$POSTGRES_USER" -Fc "\$POSTGRES_DB"/);
  assert.match(backup, /tail -n \+8/);
  assert.match(backup, /umask 077/);
});

test('restores into an isolated local database and compares source data', () => {
  assert.match(verify, /DEMO_MODE.*true/);
  assert.match(verify, /DEMO_SEED_PASSWORD/);
  assert.match(verify, /BACKUP_RESTORE_DB/);
  assert.match(verify, /must differ from the source database/);
  assert.match(verify, /already exists; choose a new/);
  assert.match(verify, /CREATE DATABASE/);
  assert.match(verify, /pg_restore.*--clean --if-exists/);
  for (const table of ['orders', 'accounts', 'order_events']) {
    assert.match(verify, new RegExp(`FROM ${table}`));
  }
  assert.match(verify, /ORDER BY submitted_at/);
  assert.match(verify, /Backup recovery verification passed/);
});
