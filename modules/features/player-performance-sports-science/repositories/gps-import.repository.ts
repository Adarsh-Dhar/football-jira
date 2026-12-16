import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface GpsImportRow {
  id: string;
  club_id: string;
  source: string;
  session_ref: string | null;
  imported_at: string | Date | null;
  rows_total: number;
  rows_imported: number;
  rows_skipped: number;
  import_errors: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface GpsImportListOptions {
  status?: string;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toGpsImport(row: GpsImportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    source: row.source,
    sessionRef: row.session_ref ?? undefined,
    importedAt: iso(row.imported_at) ?? undefined,
    rowsTotal: row.rows_total ?? 0,
    rowsImported: row.rows_imported ?? 0,
    rowsSkipped: row.rows_skipped ?? 0,
    importErrors: row.import_errors ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type GpsImport = ReturnType<typeof toGpsImport>;

export class GpsImportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    source: string;
    sessionRef?: string;
    importedAt?: string;
  }): Promise<GpsImportRow> {
    const result = await this.db.query<GpsImportRow>(
      `INSERT INTO perf_gps_imports
         (club_id, source, session_ref, imported_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.source,
        input.sessionRef ?? null,
        input.importedAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create GPS import");
    }
    return row;
  }

  async findById(
    clubId: string,
    gpsImportId: string,
  ): Promise<GpsImportRow | null> {
    const result = await this.db.query<GpsImportRow>(
      `SELECT * FROM perf_gps_imports
       WHERE club_id = $1 AND id = $2`,
      [clubId, gpsImportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: GpsImportListOptions,
  ): Promise<{ rows: GpsImportRow[]; total: number }> {
    const conditions = ["g.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`g.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<GpsImportRow>(
        `SELECT g.* FROM perf_gps_imports g
         WHERE ${where}
         ORDER BY g.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_gps_imports g
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    gpsImportId: string,
    fields: {
      source?: string;
      sessionRef?: string | null;
      importedAt?: string | null;
      rowsTotal?: number;
      rowsImported?: number;
      rowsSkipped?: number;
      importErrors?: unknown;
      status?: string;
    },
  ): Promise<GpsImportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, gpsImportId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.source !== undefined) {
      push("source", fields.source);
    }
    if (fields.sessionRef !== undefined) {
      push("session_ref", fields.sessionRef);
    }
    if (fields.importedAt !== undefined) {
      push("imported_at", fields.importedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.rowsTotal !== undefined) {
      push("rows_total", fields.rowsTotal);
    }
    if (fields.rowsImported !== undefined) {
      push("rows_imported", fields.rowsImported);
    }
    if (fields.rowsSkipped !== undefined) {
      push("rows_skipped", fields.rowsSkipped);
    }
    if (fields.importErrors !== undefined) {
      params.push(JSON.stringify(fields.importErrors ?? []));
      sets.push(`import_errors = $${params.length}::jsonb`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, gpsImportId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<GpsImportRow>(
      `UPDATE perf_gps_imports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
