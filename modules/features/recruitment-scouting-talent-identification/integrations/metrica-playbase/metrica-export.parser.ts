/**
 * Metrica PlayBase event-tagging export parser.
 *
 * Clubs can export permitted event tags from Metrica PlayBase video
 * analysis sessions. There is no public schema for those exports, so
 * this parser is deliberately tolerant: it accepts a JSON document
 * (array of rows, or an object wrapping the rows under a common key)
 * or a CSV file with a header row, and normalizes whatever columns
 * the export actually contains.
 *
 * This module only READS local files — it never fetches anything.
 * Imports must only use exports the club is authorised to possess.
 */

import { readFileSync, existsSync } from "node:fs";

export type MetricaRow = Record<string, unknown>;

/** Common wrapper keys that may hold the row array in a JSON export. */
const ROW_CONTAINER_KEYS = [
  "events",
  "data",
  "rows",
  "tags",
  "eventTags",
  "matches",
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Minimal RFC-4180-style CSV reader: quoted fields, escaped quotes,
 * embedded commas/newlines. Returns rows of string cells keyed by
 * the header row.
 */
export function parseCsv(text: string): MetricaRow[] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ",") {
      row.push(field);
      field = "";
      i += 1;
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
      i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  if (rows.length === 0) return [];
  const header = rows[0]?.map((h) => h.trim()) ?? [];
  const out: MetricaRow[] = [];
  for (const cells of rows.slice(1)) {
    if (cells.every((c) => c.trim() === "")) continue;
    const record: MetricaRow = {};
    header.forEach((key, index) => {
      if (!key) return;
      record[key] = cells[index] ?? "";
    });
    out.push(record);
  }
  return out;
}

/** Extract the row array from a parsed JSON export, if present. */
function rowsFromJson(parsed: unknown): MetricaRow[] | undefined {
  if (Array.isArray(parsed)) {
    return parsed.filter(isPlainObject);
  }
  if (isPlainObject(parsed)) {
    for (const key of ROW_CONTAINER_KEYS) {
      const value = parsed[key];
      if (Array.isArray(value)) {
        const rows = value.filter(isPlainObject);
        if (rows.length > 0) return rows;
      }
    }
    // Single-event exports are possible; treat the object itself as
    // a one-row export when it looks like an event record.
    if (Object.keys(parsed).length > 0) return [parsed];
  }
  return undefined;
}

/**
 * Parse one Metrica PlayBase export file (.json or .csv).
 * Returns [] when the file is missing, unreadable or empty.
 */
export function parseMetricaExport(path: string): MetricaRow[] {
  if (!existsSync(path)) return [];
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return [];
  }
  if (!text.trim()) return [];

  // .csv files are always CSV; anything else is tried as JSON first
  // and falls back to CSV for extension-less exports.
  if (/\.csv$/i.test(path)) {
    return parseCsv(text);
  }

  try {
    const parsed: unknown = JSON.parse(text);
    return rowsFromJson(parsed) ?? [];
  } catch {
    return parseCsv(text);
  }
}
