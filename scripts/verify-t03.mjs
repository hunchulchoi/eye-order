import ExcelJS from 'exceljs';
import pg from 'pg';
import { escapeSpreadsheetFormula } from '../src/server/export-safety.js';

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('Set DATABASE_URL to a disposable PostgreSQL 18 database before running this experiment.');
}

const pool = new Pool({ connectionString: databaseUrl, max: 1 });

try {
  const client = await pool.connect();
  try {
    await client.query('CREATE TEMP TABLE t03_transaction_probe (value integer NOT NULL)');
    await client.query('BEGIN');
    await client.query('INSERT INTO t03_transaction_probe (value) VALUES (1)');
    await client.query('ROLLBACK');
    const rolledBack = await client.query('SELECT count(*)::integer AS count FROM t03_transaction_probe');

    await client.query('BEGIN');
    await client.query('INSERT INTO t03_transaction_probe (value) VALUES (1)');
    await client.query('COMMIT');
    const committed = await client.query('SELECT count(*)::integer AS count FROM t03_transaction_probe');

    if (rolledBack.rows[0].count !== 0 || committed.rows[0].count !== 1) {
      throw new Error('PostgreSQL transaction probe did not preserve rollback/commit semantics.');
    }
  } finally {
    client.release();
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('T03');
  sheet.getCell('A1').value = escapeSpreadsheetFormula('=1+1');
  sheet.getCell('A2').value = escapeSpreadsheetFormula('00123');
  const serialized = await workbook.xlsx.writeBuffer();
  const reopened = new ExcelJS.Workbook();
  await reopened.xlsx.load(serialized);

  if (reopened.getWorksheet('T03').getCell('A1').value !== "'=1+1") {
    throw new Error('Spreadsheet formula prefix was not preserved as text.');
  }
  if (reopened.getWorksheet('T03').getCell('A2').value !== '00123') {
    throw new Error('Spreadsheet text leading zeroes were not preserved.');
  }

  console.log(JSON.stringify({ postgres: 'transaction ok', excel: 'formula escape and leading zeroes ok' }));
} finally {
  await pool.end();
}
