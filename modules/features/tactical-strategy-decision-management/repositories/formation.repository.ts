import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FormationRow {
  id: string;
  club_id: string;
  name: string;
  structure: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FormationListOptions {
  status?: string;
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

export function toFormation(row: FormationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    structure: row.structure ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Formation = ReturnType<typeof toFormation>;

export class FormationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    structure?: string;
  }): Promise<FormationRow> {
    const result = await this.db.query<FormationRow>(
      `INSERT INTO tact_formations
         (club_id, name, structure)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [input.clubId, input.name, input.structure ?? null],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create formation");
    }
    return row;
  }

  async findById(
    clubId: string,
    formationId: string,
  ): Promise<FormationRow | null> {
    const result = await this.db.query<FormationRow>(
      `SELECT * FROM tact_formations
       WHERE club_id = $1 AND id = $2`,
      [clubId, formationId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FormationListOptions,
  ): Promise<{ rows: FormationRow[]; total: number }> {
    const conditions = ["f.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("f.status = ?", options.status);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`f.name ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FormationRow>(
        `SELECT f.* FROM tact_formations f
         WHERE ${where}
         ORDER BY f.name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_formations f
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
    formationId: string,
    fields: {
      name?: string;
      structure?: string | null;
      status?: string;
    },
  ): Promise<FormationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, formationId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.structure !== undefined) {
      push("structure", fields.structure);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, formationId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<FormationRow>(
      `UPDATE tact_formations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
