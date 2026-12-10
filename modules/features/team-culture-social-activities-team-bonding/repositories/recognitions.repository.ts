import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RecognitionsRow {
  id: string;
  club_id: string;
  person_id: string | null;
  title: string;
  awarded_on: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RecognitionsListOptions {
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

export function toRecognitions(row: RecognitionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    personId: row.person_id ?? undefined,
    title: row.title ?? undefined,
    awardedOn: row.awarded_on ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Recognitions = ReturnType<typeof toRecognitions>;

export class RecognitionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    personId?: string;
    title: string;
    awardedOn?: string;
  }): Promise<RecognitionsRow> {
    const result = await this.db.query<RecognitionsRow>(
      `INSERT INTO culture_recognitions
         (club_id, person_id, title, awarded_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.personId,
        input.title,
        input.awardedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create recognitions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    recognitionsId: string,
  ): Promise<RecognitionsRow | null> {
    const result = await this.db.query<RecognitionsRow>(
      `SELECT * FROM culture_recognitions
       WHERE club_id = $1 AND id = $2`,
      [clubId, recognitionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RecognitionsListOptions,
  ): Promise<{ rows: RecognitionsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RecognitionsRow>(
        `SELECT r.* FROM culture_recognitions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_recognitions r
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
    recognitionsId: string,
    fields: {
      personId?: string;
      title?: string;
      awardedOn?: string;
    },
  ): Promise<RecognitionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, recognitionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.awardedOn !== undefined) {
      push("awarded_on", fields.awardedOn);
    }

    if (sets.length === 0) {
      return this.findById(clubId, recognitionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RecognitionsRow>(
      `UPDATE culture_recognitions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
