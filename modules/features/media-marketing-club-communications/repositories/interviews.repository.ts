import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InterviewsRow {
  id: string;
  club_id: string;
  title: string;
  player_id: string | null;
  outlet: string | null;
  starts_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  interviewee_name?: string | null;
}

export interface InterviewsListOptions {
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

export function toInterviews(row: InterviewsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    playerId: row.player_id ?? undefined,
    outlet: row.outlet ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    intervieweeName: row.interviewee_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Interviews = ReturnType<typeof toInterviews>;

export class InterviewsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    playerId?: string;
    outlet?: string;
    startsAt?: string;
  }): Promise<InterviewsRow> {
    const result = await this.db.query<InterviewsRow>(
      `INSERT INTO mktg_interviews
         (club_id, title, player_id, outlet, starts_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId,
        input.outlet,
        input.startsAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create interviews record");
    }
    return row;
  }

  async findById(
    clubId: string,
    interviewsId: string,
  ): Promise<InterviewsRow | null> {
    const result = await this.db.query<InterviewsRow>(
      `SELECT r.*, p.full_name AS interviewee_name
       FROM mktg_interviews r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, interviewsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: InterviewsListOptions,
  ): Promise<{ rows: InterviewsRow[]; total: number }> {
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
      this.db.query<InterviewsRow>(
        `SELECT r.*, p.full_name AS interviewee_name
         FROM mktg_interviews r
       LEFT JOIN squad_players p
                      ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mktg_interviews r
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
    interviewsId: string,
    fields: {
      title?: string;
      playerId?: string;
      outlet?: string;
      startsAt?: string;
      status?: string;
    },
  ): Promise<InterviewsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, interviewsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.outlet !== undefined) {
      push("outlet", fields.outlet);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, interviewsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<InterviewsRow>(
      `UPDATE mktg_interviews
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
