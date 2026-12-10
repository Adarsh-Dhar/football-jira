import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InspectionsRow {
  id: string;
  club_id: string;
  facility_id: string;
  inspection_type: string;
  inspected_on: string | null;
  result: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface InspectionsListOptions {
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

export function toInspections(row: InspectionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    facilityId: row.facility_id ?? undefined,
    inspectionType: row.inspection_type ?? undefined,
    inspectedOn: row.inspected_on ?? undefined,
    result: row.result ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Inspections = ReturnType<typeof toInspections>;

export class InspectionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    facilityId: string;
    inspectionType: string;
    inspectedOn?: string;
    result?: string;
  }): Promise<InspectionsRow> {
    const result = await this.db.query<InspectionsRow>(
      `INSERT INTO fac_inspections
         (club_id, facility_id, inspection_type, inspected_on, result)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.facilityId,
        input.inspectionType,
        input.inspectedOn,
        input.result,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create inspections record");
    }
    return row;
  }

  async findById(
    clubId: string,
    inspectionsId: string,
  ): Promise<InspectionsRow | null> {
    const result = await this.db.query<InspectionsRow>(
      `SELECT * FROM fac_inspections
       WHERE club_id = $1 AND id = $2`,
      [clubId, inspectionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: InspectionsListOptions,
  ): Promise<{ rows: InspectionsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<InspectionsRow>(
        `SELECT r.* FROM fac_inspections r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_inspections r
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
    inspectionsId: string,
    fields: {
      facilityId?: string;
      inspectionType?: string;
      inspectedOn?: string;
      result?: string;
      status?: string;
    },
  ): Promise<InspectionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, inspectionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.facilityId !== undefined) {
      push("facility_id", fields.facilityId);
    }
    if (fields.inspectionType !== undefined) {
      push("inspection_type", fields.inspectionType);
    }
    if (fields.inspectedOn !== undefined) {
      push("inspected_on", fields.inspectedOn);
    }
    if (fields.result !== undefined) {
      push("result", fields.result);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, inspectionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<InspectionsRow>(
      `UPDATE fac_inspections
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
