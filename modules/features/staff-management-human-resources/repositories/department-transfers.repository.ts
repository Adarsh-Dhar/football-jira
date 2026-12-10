import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DepartmentTransfersRow {
  id: string;
  club_id: string;
  staff_id: string;
  from_department_id: string | null;
  to_department_id: string;
  effective_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DepartmentTransfersListOptions {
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

export function toDepartmentTransfers(row: DepartmentTransfersRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    fromDepartmentId: row.from_department_id ?? undefined,
    toDepartmentId: row.to_department_id ?? undefined,
    effectiveOn: row.effective_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DepartmentTransfers = ReturnType<typeof toDepartmentTransfers>;

export class DepartmentTransfersRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    fromDepartmentId?: string;
    toDepartmentId: string;
    effectiveOn?: string;
  }): Promise<DepartmentTransfersRow> {
    const result = await this.db.query<DepartmentTransfersRow>(
      `INSERT INTO hr_department_transfers
         (club_id, staff_id, from_department_id, to_department_id, effective_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.fromDepartmentId,
        input.toDepartmentId,
        input.effectiveOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create department-transfers record");
    }
    return row;
  }

  async findById(
    clubId: string,
    department_transfersId: string,
  ): Promise<DepartmentTransfersRow | null> {
    const result = await this.db.query<DepartmentTransfersRow>(
      `SELECT * FROM hr_department_transfers
       WHERE club_id = $1 AND id = $2`,
      [clubId, department_transfersId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DepartmentTransfersListOptions,
  ): Promise<{ rows: DepartmentTransfersRow[]; total: number }> {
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
      this.db.query<DepartmentTransfersRow>(
        `SELECT r.* FROM hr_department_transfers r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_department_transfers r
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
    department_transfersId: string,
    fields: {
      staffId?: string;
      fromDepartmentId?: string;
      toDepartmentId?: string;
      effectiveOn?: string;
      status?: string;
    },
  ): Promise<DepartmentTransfersRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, department_transfersId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.fromDepartmentId !== undefined) {
      push("from_department_id", fields.fromDepartmentId);
    }
    if (fields.toDepartmentId !== undefined) {
      push("to_department_id", fields.toDepartmentId);
    }
    if (fields.effectiveOn !== undefined) {
      push("effective_on", fields.effectiveOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, department_transfersId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DepartmentTransfersRow>(
      `UPDATE hr_department_transfers
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
