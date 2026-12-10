import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DrillRow {
  id: string;
  club_id: string;
  name: string;
  category: string | null;
  description: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DrillListOptions {
  status?: string;
  category?: string;
  search?: string;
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

export function toDrill(row: DrillRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    category: row.category ?? undefined,
    description: row.description ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Drill = ReturnType<typeof toDrill>;

export class DrillRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    category?: string;
    description?: string;
  }): Promise<DrillRow> {
    const result = await this.db.query<DrillRow>(
      `INSERT INTO coach_drills
         (club_id, name, category, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.category ?? null,
        input.description ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create drill");
    }
    return row;
  }

  async findById(
    clubId: string,
    drillId: string,
  ): Promise<DrillRow | null> {
    const result = await this.db.query<DrillRow>(
      `SELECT * FROM coach_drills
       WHERE club_id = $1 AND id = $2`,
      [clubId, drillId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DrillListOptions,
  ): Promise<{ rows: DrillRow[]; total: number }> {
    const conditions = ["d.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("d.status = ?", options.status);
    }
    if (options.category) {
      add("d.category = ?", options.category);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`d.name ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DrillRow>(
        `SELECT d.* FROM coach_drills d
         WHERE ${where}
         ORDER BY d.name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_drills d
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
    drillId: string,
    fields: {
      name?: string;
      category?: string | null;
      description?: string | null;
      status?: string;
    },
  ): Promise<DrillRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, drillId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, drillId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DrillRow>(
      `UPDATE coach_drills
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
