/**
 * GPS CSV import helpers. Kept free of UI imports so they can be
 * unit-tested directly.
 */

export const GPS_CSV_HEADER =
  "externalAthleteId,externalSessionId,sessionDate,metricKey,metricValue,metricUnit,source";

const REQUIRED_COLUMNS = [
  "externalAthleteId",
  "sessionDate",
  "metricKey",
  "metricValue",
];

/**
 * Parse the documented CSV import format into row objects matching
 * the backend metricRowSchema. The first line must be the header
 * row; blank lines are ignored. Returns { rows, errors } - errors
 * are human-readable line references, never silently dropped data.
 */
export function parseGpsCsv(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { rows: [], errors: ["The file is empty."] };
  }
  const header = lines[0].split(",").map((h) => h.trim());
  const missing = REQUIRED_COLUMNS.filter((c) => !header.includes(c));
  if (missing.length > 0) {
    return {
      rows: [],
      errors: [`Missing required column(s): ${missing.join(", ")}`],
    };
  }
  const rows = [];
  const errors = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = lines[i].split(",").map((c) => c.trim());
    const record = {};
    header.forEach((col, idx) => {
      record[col] = cells[idx] ?? "";
    });
    const metricValue = Number(record.metricValue);
    if (!record.externalAthleteId) {
      errors.push(`Line ${i + 1}: missing externalAthleteId`);
      continue;
    }
    if (!record.sessionDate || !/^\d{4}-\d{2}-\d{2}$/.test(record.sessionDate)) {
      errors.push(`Line ${i + 1}: sessionDate must be YYYY-MM-DD`);
      continue;
    }
    if (!record.metricKey) {
      errors.push(`Line ${i + 1}: missing metricKey`);
      continue;
    }
    if (!Number.isFinite(metricValue)) {
      errors.push(`Line ${i + 1}: metricValue must be a number`);
      continue;
    }
    rows.push({
      externalAthleteId: record.externalAthleteId,
      ...(record.externalSessionId
        ? { externalSessionId: record.externalSessionId }
        : {}),
      sessionDate: record.sessionDate,
      metricKey: record.metricKey,
      metricValue,
      ...(record.metricUnit ? { metricUnit: record.metricUnit } : {}),
      ...(record.source ? { source: record.source } : {}),
    });
  }
  return { rows, errors };
}
