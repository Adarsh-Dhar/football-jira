import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RolesRow {
  id: string;
  club_id: string;
  title: string;
  unit_id: string | null;
  responsibilities: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RolesListOptions {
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

export function toRoles(row: RolesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    unitId: row.unit_id ?? undefined,
    responsibilities: row.responsibilities ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Roles = ReturnType<typeof toRoles>;

export class RolesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    unitId?: string;
    responsibilities?: string;
  }): Promise<RolesRow> {
    const result = await this.db.query<RolesRow>(
      `INSERT INTO gov_roles
         (club_id, title, unit_id, responsibilities)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.unitId,
        input.responsibilities,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create roles record");
    }
    return row;
  }

  async findById(
    clubId: string,
    rolesId: string,
  ): Promise<RolesRow | null> {
    const result = await this.db.query<RolesRow>(
      `SELECT * FROM gov_roles
       WHERE club_id = $1 AND id = $2`,
      [clubId, rolesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RolesListOptions,
  ): Promise<{ rows: RolesRow[]; total: number }> {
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
      this.db.query<RolesRow>(
        `SELECT r.* FROM gov_roles r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_roles r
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
    rolesId: string,
    fields: {
      title?: string;
      unitId?: string;
      responsibilities?: string;
      status?: string;
    },
  ): Promise<RolesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, rolesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.unitId !== undefined) {
      push("unit_id", fields.unitId);
    }
    if (fields.responsibilities !== undefined) {
      push("responsibilities", fields.responsibilities);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, rolesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RolesRow>(
      `UPDATE gov_roles
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
