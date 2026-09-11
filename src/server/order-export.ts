import 'server-only';

import ExcelJS from 'exceljs';
import { databasePool, withTransaction } from './database';
import { escapeSpreadsheetFormula } from './export-safety.js';

const MAX_ROWS = 10_000;
type Filters = { type?: string; status?: string; from?: string; to?: string };

function scope(filters: Filters) {
  const values: unknown[] = [];
  const conditions: string[] = [];
  if (filters.type) { values.push(filters.type); conditions.push(`o.type = $${values.length}`); }
  if (filters.status) { values.push(filters.status); conditions.push(`o.status = $${values.length}`); }
  if (filters.from) { values.push(filters.from); conditions.push(`o.submitted_at >= $${values.length}::date`); }
  if (filters.to) { values.push(filters.to); conditions.push(`o.submitted_at < $${values.length}::date + interval '1 day'`); }
  return { text: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', values };
}
const safe = (value: unknown) => escapeSpreadsheetFormula(value);

export async function exportOrders(actorId: string, filters: Filters) {
  const where = scope(filters);
  const rows = await databasePool().query<{
    id: string; type: 'LENS' | 'SOLUTION'; orderNo: string; clinicName: string; productName: string; status: string; submittedAt: string;
    deliveryType: string; recipient: string | null; contact: string | null; address: string | null; carrier: string | null; trackingNo: string | null;
    side: string | null; baseCurve: string | null; power: string | null; diameter: string | null; color: string | null; engraving: string | null; boxQuantity: number | null;
  }>(
    `SELECT o.id, o.type, o.order_no AS "orderNo", c.name AS "clinicName", o.product_name_snapshot AS "productName", o.status, o.submitted_at AS "submittedAt",
            d.delivery_type AS "deliveryType", d.recipient, d.contact, d.address, s.carrier, s.tracking_no AS "trackingNo",
            e.side, e.base_curve::text AS "baseCurve", e.power::text AS power, e.diameter::text AS diameter, e.color, e.engraving, sd.box_quantity AS "boxQuantity"
     FROM orders o JOIN clinics c ON c.id=o.clinic_id JOIN order_deliveries d ON d.order_id=o.id
     LEFT JOIN shipments s ON s.order_id=o.id LEFT JOIN lens_eyes e ON e.order_id=o.id LEFT JOIN solution_details sd ON sd.order_id=o.id
     ${where.text} ORDER BY o.submitted_at DESC, o.id, e.side LIMIT ${MAX_ROWS + 1}`,
    where.values,
  );
  const ids = new Set(rows.rows.map((row) => row.id));
  if (ids.size > MAX_ROWS) throw new Error('EXPORT_LIMIT_EXCEEDED');
  const workbook = new ExcelJS.Workbook();
  const lens = workbook.addWorksheet('렌즈');
  const solution = workbook.addWorksheet('용액');
  lens.addRow(['접수번호', '거래처', '제품', '상태', '우안/좌안', 'BC', 'PWR', 'DIA', '색상', '가상 각인', '배송방식', '수령인', '연락처', '주소', '택배사', '송장번호', '접수시각']);
  solution.addRow(['접수번호', '거래처', '제품', '상태', 'Box', '배송방식', '수령인', '연락처', '주소', '택배사', '송장번호', '접수시각']);
  for (const row of rows.rows) {
    const target = row.type === 'LENS' ? lens : solution;
    const common = [safe(row.orderNo), safe(row.clinicName), safe(row.productName), safe(row.status)];
    target.addRow(row.type === 'LENS'
      ? [...common, safe(row.side), safe(row.baseCurve), safe(row.power), safe(row.diameter), safe(row.color), safe(row.engraving), safe(row.deliveryType), safe(row.recipient), safe(row.contact), safe(row.address), safe(row.carrier), safe(row.trackingNo), safe(row.submittedAt)]
      : [...common, row.boxQuantity ?? '', safe(row.deliveryType), safe(row.recipient), safe(row.contact), safe(row.address), safe(row.carrier), safe(row.trackingNo), safe(row.submittedAt)]);
  }
  for (const sheet of [lens, solution]) { sheet.views = [{ state: 'frozen', ySplit: 1 }]; sheet.getRow(1).font = { bold: true }; }
  await withTransaction(async (client) => { await client.query('INSERT INTO export_audits (actor_id, filters, row_count) VALUES ($1, $2::jsonb, $3)', [actorId, JSON.stringify(filters), ids.size]); });
  return { bytes: Buffer.from(await workbook.xlsx.writeBuffer()), count: ids.size };
}
