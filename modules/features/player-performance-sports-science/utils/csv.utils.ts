/**
 * RFC 4180-compatible CSV parsing for GPS provider exports.
 *
 * Handles quoted cells, embedded commas, escaped double-quotes ("")
 * and both CRLF and LF line endings. Delimiter is comma; providers
 * that export semicolon/tab files should be re-exported as CSV.
 */

export interface CsvTable {
  headers: string[];
  /** Rows aligned to `headers`; missing trailing cells are "". */
  rows: string[][];
}

/** Parse CSV text into a header row plus data rows. */
export function parseCsv(text: string): CsvTable {
  const input = String(text ?? "").replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  let i = 0;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    // Skip fully-empty trailing rows but keep interior blank rows so
    // line numbers stay meaningful for error reporting.
    if (row.some((cell) => cell.trim() !== "")) {
      rows.push(row);
    }
    row = [];
  };

  while (i < input.length) {
    const ch = input[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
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
      pushField();
      i += 1;
      continue;
    }
    if (ch === "\r") {
      // CRLF or lone CR: treat as row end; swallow a following \n.
      pushRow();
      if (input[i + 1] === "\n") i += 1;
      i += 1;
      continue;
    }
    if (ch === "\n") {
      pushRow();
      i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }
  // Final row without a trailing newline.
  if (field !== "" || row.length > 0) {
    pushRow();
  }

  if (rows.length === 0) {
    return { headers: [], rows: [] };
  }
  const headers = rows[0]!.map(normalizeHeader);
  return { headers, rows: rows.slice(1) };
}

/** Lowercase, trim, collapse whitespace/punctuation to underscores. */
export function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[.\-()/\\]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Convert parsed rows into header-keyed records. */
export function csvToRecords(text: string): {
  headers: string[];
  records: Record<string, string>[];
} {
  const table = parseCsv(text);
  const records = table.rows.map((cells) => {
    const record: Record<string, string> = {};
    table.headers.forEach((header, idx) => {
      record[header] = (cells[idx] ?? "").trim();
    });
    return record;
  });
  return { headers: table.headers, records };
}
