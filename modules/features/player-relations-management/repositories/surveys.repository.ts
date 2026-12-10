import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SurveysRow {
  id: string;
  club_id: string;
  title: string;
  opens_on: string | null;
  closes_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SurveysListOptions {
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

export function toSurveys(row: SurveysRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    opensOn: row.opens_on ?? undefined,
    closesOn: row.closes_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Surveys = ReturnType<typeof toSurveys>;

export class SurveysRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    opensOn?: string;
    closesOn?: string;
  }): Promise<SurveysRow> {
    const result = await this.db.query<SurveysRow>(
      `INSERT INTO rel_surveys
         (club_id, title, opens_on, closes_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.opensOn,
        input.closesOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create surveys record");
    }
    return row;
  }

  async findById(
    clubId: string,
    surveysId: string,
  ): Promise<SurveysRow | null> {
    const result = await this.db.query<SurveysRow>(
      `SELECT * FROM rel_surveys
       WHERE club_id = $1 AND id = $2`,
      [clubId, surveysId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SurveysListOptions,
  ): Promise<{ rows: SurveysRow[]; total: number }> {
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
      this.db.query<SurveysRow>(
        `SELECT r.* FROM rel_surveys r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_surveys r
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
    surveysId: string,
    fields: {
      title?: string;
      opensOn?: string;
      closesOn?: string;
      status?: string;
    },
  ): Promise<SurveysRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, surveysId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.opensOn !== undefined) {
      push("opens_on", fields.opensOn);
    }
    if (fields.closesOn !== undefined) {
      push("closes_on", fields.closesOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, surveysId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SurveysRow>(
      `UPDATE rel_surveys
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
