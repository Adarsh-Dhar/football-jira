import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ExitInterviewsRow {
  id: string;
  club_id: string;
  player_id: string;
  conducted_on: string | null;
  summary_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ExitInterviewsListOptions {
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

export function toExitInterviews(row: ExitInterviewsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    conductedOn: row.conducted_on ?? undefined,
    summaryRef: row.summary_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ExitInterviews = ReturnType<typeof toExitInterviews>;

export class ExitInterviewsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    conductedOn?: string;
    summaryRef?: string;
  }): Promise<ExitInterviewsRow> {
    const result = await this.db.query<ExitInterviewsRow>(
      `INSERT INTO rel_exit_interviews
         (club_id, player_id, conducted_on, summary_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.conductedOn,
        input.summaryRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create exit-interviews record");
    }
    return row;
  }

  async findById(
    clubId: string,
    exit_interviewsId: string,
  ): Promise<ExitInterviewsRow | null> {
    const result = await this.db.query<ExitInterviewsRow>(
      `SELECT * FROM rel_exit_interviews
       WHERE club_id = $1 AND id = $2`,
      [clubId, exit_interviewsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ExitInterviewsListOptions,
  ): Promise<{ rows: ExitInterviewsRow[]; total: number }> {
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
      this.db.query<ExitInterviewsRow>(
        `SELECT r.* FROM rel_exit_interviews r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_exit_interviews r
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
    exit_interviewsId: string,
    fields: {
      playerId?: string;
      conductedOn?: string;
      summaryRef?: string;
      status?: string;
    },
  ): Promise<ExitInterviewsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, exit_interviewsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.conductedOn !== undefined) {
      push("conducted_on", fields.conductedOn);
    }
    if (fields.summaryRef !== undefined) {
      push("summary_ref", fields.summaryRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, exit_interviewsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ExitInterviewsRow>(
      `UPDATE rel_exit_interviews
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
