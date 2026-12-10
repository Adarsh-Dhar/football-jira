import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RaciAssignmentsRow {
  id: string;
  club_id: string;
  subject: string;
  role_id: string;
  raci_type: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RaciAssignmentsListOptions {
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

export function toRaciAssignments(row: RaciAssignmentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    subject: row.subject ?? undefined,
    roleId: row.role_id ?? undefined,
    raciType: row.raci_type ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RaciAssignments = ReturnType<typeof toRaciAssignments>;

export class RaciAssignmentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    subject: string;
    roleId: string;
    raciType: string;
  }): Promise<RaciAssignmentsRow> {
    const result = await this.db.query<RaciAssignmentsRow>(
      `INSERT INTO gov_raci_assignments
         (club_id, subject, role_id, raci_type)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.subject,
        input.roleId,
        input.raciType,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create raci-assignments record");
    }
    return row;
  }

  async findById(
    clubId: string,
    raci_assignmentsId: string,
  ): Promise<RaciAssignmentsRow | null> {
    const result = await this.db.query<RaciAssignmentsRow>(
      `SELECT * FROM gov_raci_assignments
       WHERE club_id = $1 AND id = $2`,
      [clubId, raci_assignmentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RaciAssignmentsListOptions,
  ): Promise<{ rows: RaciAssignmentsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RaciAssignmentsRow>(
        `SELECT r.* FROM gov_raci_assignments r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_raci_assignments r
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
    raci_assignmentsId: string,
    fields: {
      subject?: string;
      roleId?: string;
      raciType?: string;
    },
  ): Promise<RaciAssignmentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, raci_assignmentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.subject !== undefined) {
      push("subject", fields.subject);
    }
    if (fields.roleId !== undefined) {
      push("role_id", fields.roleId);
    }
    if (fields.raciType !== undefined) {
      push("raci_type", fields.raciType);
    }

    if (sets.length === 0) {
      return this.findById(clubId, raci_assignmentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RaciAssignmentsRow>(
      `UPDATE gov_raci_assignments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
