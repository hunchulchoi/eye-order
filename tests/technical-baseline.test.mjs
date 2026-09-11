import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { escapeSpreadsheetFormula } from '../src/server/export-safety.js';

test('escapes spreadsheet formula prefixes without altering ordinary text or leading zeroes', () => {
  assert.equal(escapeSpreadsheetFormula('=1+1'), "'=1+1");
  assert.equal(escapeSpreadsheetFormula('+SUM(A1:A2)'), "'+SUM(A1:A2)");
  assert.equal(escapeSpreadsheetFormula('-3'), "'-3");
  assert.equal(escapeSpreadsheetFormula('@cmd'), "'@cmd");
  assert.equal(escapeSpreadsheetFormula('\tunsafe'), "'\tunsafe");
  assert.equal(escapeSpreadsheetFormula('00123'), '00123');
});

test('keeps the database boundary server-only and transaction-safe', async () => {
  const source = await readFile(new URL('../src/server/database.ts', import.meta.url), 'utf8');
  assert.match(source, /import 'server-only';/);
  assert.match(source, /process\.env\.DATABASE_URL/);
  assert.match(source, /await client\.query\('BEGIN'\)/);
  assert.match(source, /await client\.query\('COMMIT'\)/);
  assert.match(source, /await client\.query\('ROLLBACK'\)/);
  assert.match(source, /client\.release\(\)/);
});

test('pins the approved T03 implementation dependencies', async () => {
  const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(packageJson.engines.node, '>=20.11');
  assert.equal(packageJson.dependencies.pg, '8.23.0');
  assert.equal(packageJson.dependencies.exceljs, '4.4.0');
  assert.equal(packageJson.dependencies['server-only'], '0.0.1');
  assert.equal(packageJson.devDependencies['node-pg-migrate'], '9.0.0');
  assert.equal(packageJson.overrides.uuid, '11.1.1');
});
