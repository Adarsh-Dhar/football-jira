import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CelebrationsRow {
  id: string;
  club_id: string;
  title: string;
  celebration_type: string;
  occurs_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CelebrationsListOptions {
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

export function toCelebrations(row: CelebrationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    celebrationType: row.celebration_type ?? undefined,
    occursOn: row.occurs_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Celebrations = ReturnType<typeof toCelebrations>;

export class CelebrationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    celebrationType: string;
    occursOn?: string;
  }): Promise<CelebrationsRow> {
    const result = await this.db.query<CelebrationsRow>(
      `INSERT INTO culture_celebrations
         (club_id, title, celebration_type, occurs_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.celebrationType,
        input.occursOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create celebrations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    celebrationsId: string,
  ): Promise<CelebrationsRow | null> {
    const result = await this.db.query<CelebrationsRow>(
      `SELECT * FROM culture_celebrations
       WHERE club_id = $1 AND id = $2`,
      [clubId, celebrationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CelebrationsListOptions,
  ): Promise<{ rows: CelebrationsRow[]; total: number }> {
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
      this.db.query<CelebrationsRow>(
        `SELECT r.* FROM culture_celebrations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_celebrations r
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
    celebrationsId: string,
    fields: {
      title?: string;
      celebrationType?: string;
      occursOn?: string;
      status?: string;
    },
  ): Promise<CelebrationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, celebrationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.celebrationType !== undefined) {
      push("celebration_type", fields.celebrationType);
    }
    if (fields.occursOn !== undefined) {
      push("occurs_on", fields.occursOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, celebrationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CelebrationsRow>(
      `UPDATE culture_celebrations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
