import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const baseline = JSON.parse(
  await readFile(new URL('../config/mvp-baseline.json', import.meta.url), 'utf8'),
);

test('keeps MVP assumptions explicitly marked as internal demo policy', () => {
  assert.equal(baseline.meta.customerApproved, false);
  assert.equal(baseline.demo.isDemoOnly, true);
  assert.equal(baseline.demo.prohibitClinicalUse, true);
  assert.deepEqual(baseline.demo.clinics, ['A안과', 'B안과']);
});

test('keeps non-clinical order limits and status transitions stable', () => {
  assert.deepEqual(baseline.lens.allowedBc, [8, 8.5, 9]);
  assert.deepEqual(baseline.lens.allowedPower, [-1, 0, 1]);
  assert.equal(baseline.solution.box.min, 1);
  assert.equal(baseline.solution.box.max, 999);
  assert.equal(baseline.solution.orderUnit, 'BOX');
  assert.equal(baseline.solution.productVolumeUnit, 'mL');
  assert.equal(baseline.lens.fieldDefinitions.baseCurve.unit, 'mm');
  assert.equal(baseline.lens.fieldDefinitions.diameter.unit, 'mm');
  assert.equal(baseline.lens.fieldDefinitions.power.unit, 'D');
  assert.equal(baseline.lens.fieldDefinitions.color.scope, 'demo-only');
  assert.equal(baseline.lens.fieldDefinitions.engraving.officialProductTermConfirmed, false);
  assert.equal(baseline.order.maxProductsPerOrder, 1);
  assert.deepEqual(baseline.order.statuses, [
    'SUBMITTED',
    'CONFIRMED',
    'READY',
    'SHIPPED',
    'CANCELLED',
  ]);
});

test('restricts product images and Korean initial-consonant search', () => {
  assert.equal(baseline.productImages.storage, 'minio-s3-compatible');
  assert.equal(baseline.productImages.uploadRole, 'HQ');
  assert.equal(baseline.productImages.visibility, 'authenticated-signed-read');
  assert.deepEqual(baseline.search.chosung.targets, ['productName', 'clinicNameForHq']);
  assert.deepEqual(baseline.search.excludedFields, [
    'patientName',
    'prescription',
    'recipientContact',
    'address',
  ]);
  assert.equal(baseline.search.chosung.minimumCharacters, 2);
});
