import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CsvColumnProfileRow {
  id: string;
  club_id: string;
  name: string;
  source: string;
  format: string;
  column_mapping: Record<string, string>;
  is_active: boolean;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toCsvColumnProfile(row: CsvColumnProfileRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    source: row.source,
    format: row.format,
    columnMapping: row.column_mapping ?? {},
    isActive: row.is_active,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CsvColumnProfile = ReturnType<typeof toCsvColumnProfile>;

export class CsvColumnProfileRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    source: string;
    format: string;
    columnMapping: Record<string, string>;
    isActive?: boolean;
    createdBy?: string;
  }): Promise<CsvColumnProfileRow> {
    const result = await this.db.query<CsvColumnProfileRow>(
      `INSERT INTO perf_csv_column_profiles
         (club_id, name, source, format, column_mapping, is_active,
          created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.source,
        input.format,
        JSON.stringify(input.columnMapping),
        input.isActive ?? true,
        input.createdBy ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) throw databaseError("Failed to create CSV column profile");
    return row;
  }

  async findById(
    clubId: string,
    profileId: string,
  ): Promise<CsvColumnProfileRow | null> {
    const result = await this.db.query<CsvColumnProfileRow>(
      `SELECT * FROM perf_csv_column_profiles
       WHERE club_id = $1 AND id = $2`,
      [clubId, profileId],
    );
    return result.rows[0] ?? null;
  }

  async list(clubId: string, source?: string) {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (source) {
      params.push(source);
      conditions.push(`source = $${params.length}`);
    }
    const result = await this.db.query<CsvColumnProfileRow>(
      `SELECT * FROM perf_csv_column_profiles
       WHERE ${conditions.join(" AND ")}
       ORDER BY source, name`,
      params,
    );
    return result.rows;
  }

  async update(
    clubId: string,
    profileId: string,
    fields: {
      name?: string;
      format?: string;
      columnMapping?: Record<string, string>;
      isActive?: boolean;
    },
  ): Promise<CsvColumnProfileRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, profileId];
    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };
    if (fields.name !== undefined) push("name", fields.name);
    if (fields.format !== undefined) push("format", fields.format);
    if (fields.columnMapping !== undefined) {
      push("column_mapping", JSON.stringify(fields.columnMapping));
    }
    if (fields.isActive !== undefined) push("is_active", fields.isActive);
    if (sets.length === 0) return this.findById(clubId, profileId);
    push("updated_at", new Date().toISOString());
    const result = await this.db.query<CsvColumnProfileRow>(
      `UPDATE perf_csv_column_profiles
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
