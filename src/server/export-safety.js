const SPREADSHEET_FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Keep user-visible spreadsheet values as text when Excel could otherwise
 * interpret them as formulas. Leading zeroes remain intact because every
 * input is normalized to a string before exporting.
 */
function escapeSpreadsheetFormula(value) {
  const normalized = String(value ?? '');
  return SPREADSHEET_FORMULA_PREFIX.test(normalized) ? `'${normalized}` : normalized;
}

module.exports = { escapeSpreadsheetFormula };
