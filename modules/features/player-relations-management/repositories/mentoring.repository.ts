import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MentoringRow {
  id: string;
  club_id: string;
  mentor_id: string;
  mentee_id: string;
  starts_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MentoringListOptions {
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

export function toMentoring(row: MentoringRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    mentorId: row.mentor_id ?? undefined,
    menteeId: row.mentee_id ?? undefined,
    startsOn: row.starts_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Mentoring = ReturnType<typeof toMentoring>;

export class MentoringRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    mentorId: string;
    menteeId: string;
    startsOn?: string;
  }): Promise<MentoringRow> {
    const result = await this.db.query<MentoringRow>(
      `INSERT INTO rel_mentoring
         (club_id, mentor_id, mentee_id, starts_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.mentorId,
        input.menteeId,
        input.startsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create mentoring record");
    }
    return row;
  }

  async findById(
    clubId: string,
    mentoringId: string,
  ): Promise<MentoringRow | null> {
    const result = await this.db.query<MentoringRow>(
      `SELECT * FROM rel_mentoring
       WHERE club_id = $1 AND id = $2`,
      [clubId, mentoringId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MentoringListOptions,
  ): Promise<{ rows: MentoringRow[]; total: number }> {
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
      this.db.query<MentoringRow>(
        `SELECT r.* FROM rel_mentoring r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_mentoring r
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
    mentoringId: string,
    fields: {
      mentorId?: string;
      menteeId?: string;
      startsOn?: string;
      status?: string;
    },
  ): Promise<MentoringRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, mentoringId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.mentorId !== undefined) {
      push("mentor_id", fields.mentorId);
    }
    if (fields.menteeId !== undefined) {
      push("mentee_id", fields.menteeId);
    }
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, mentoringId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MentoringRow>(
      `UPDATE rel_mentoring
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
