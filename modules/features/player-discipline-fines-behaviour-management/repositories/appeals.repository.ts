import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AppealsRow {
  id: string;
  club_id: string;
  sanction_id: string;
  grounds: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AppealsListOptions {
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

export function toAppeals(row: AppealsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    sanctionId: row.sanction_id ?? undefined,
    grounds: row.grounds ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Appeals = ReturnType<typeof toAppeals>;

export class AppealsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    sanctionId: string;
    grounds: string;
  }): Promise<AppealsRow> {
    const result = await this.db.query<AppealsRow>(
      `INSERT INTO disc_appeals
         (club_id, sanction_id, grounds)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.sanctionId,
        input.grounds,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create appeals record");
    }
    return row;
  }

  async findById(
    clubId: string,
    appealsId: string,
  ): Promise<AppealsRow | null> {
    const result = await this.db.query<AppealsRow>(
      `SELECT * FROM disc_appeals
       WHERE club_id = $1 AND id = $2`,
      [clubId, appealsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AppealsListOptions,
  ): Promise<{ rows: AppealsRow[]; total: number }> {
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
      this.db.query<AppealsRow>(
        `SELECT r.* FROM disc_appeals r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM disc_appeals r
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
    appealsId: string,
    fields: {
      sanctionId?: string;
      grounds?: string;
      status?: string;
    },
  ): Promise<AppealsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, appealsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.sanctionId !== undefined) {
      push("sanction_id", fields.sanctionId);
    }
    if (fields.grounds !== undefined) {
      push("grounds", fields.grounds);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, appealsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AppealsRow>(
      `UPDATE disc_appeals
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
