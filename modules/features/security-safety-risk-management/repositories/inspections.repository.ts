import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InspectionsRow {
  id: string;
  club_id: string;
  title: string;
  facility_id: string | null;
  due_on: string | null;
  findings: string | null;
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
    title: row.title ?? undefined,
    facilityId: row.facility_id ?? undefined,
    dueOn: row.due_on ?? undefined,
    findings: row.findings ?? undefined,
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
    title: string;
    facilityId?: string;
    dueOn?: string;
    findings?: string;
  }): Promise<InspectionsRow> {
    const result = await this.db.query<InspectionsRow>(
      `INSERT INTO sec_inspections
         (club_id, title, facility_id, due_on, findings)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.facilityId,
        input.dueOn,
        input.findings,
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
      `SELECT * FROM sec_inspections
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
        `SELECT r.* FROM sec_inspections r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sec_inspections r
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
      title?: string;
      facilityId?: string;
      dueOn?: string;
      findings?: string;
      status?: string;
    },
  ): Promise<InspectionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, inspectionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.facilityId !== undefined) {
      push("facility_id", fields.facilityId);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.findings !== undefined) {
      push("findings", fields.findings);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, inspectionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<InspectionsRow>(
      `UPDATE sec_inspections
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
