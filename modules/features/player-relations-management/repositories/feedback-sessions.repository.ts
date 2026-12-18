import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FeedbackSessionsRow {
  id: string;
  club_id: string;
  player_id: string;
  held_on: string | null;
  summary_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface FeedbackSessionsListOptions {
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

export function toFeedbackSessions(row: FeedbackSessionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: row.player_name ?? undefined,
    heldOn: row.held_on ?? undefined,
    summaryRef: row.summary_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FeedbackSessions = ReturnType<typeof toFeedbackSessions>;

export class FeedbackSessionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    heldOn?: string;
    summaryRef?: string;
  }): Promise<FeedbackSessionsRow> {
    const result = await this.db.query<FeedbackSessionsRow>(
      `INSERT INTO rel_feedback_sessions
         (club_id, player_id, held_on, summary_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.heldOn,
        input.summaryRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create feedback-sessions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    feedback_sessionsId: string,
  ): Promise<FeedbackSessionsRow | null> {
    const result = await this.db.query<FeedbackSessionsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM rel_feedback_sessions r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, feedback_sessionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FeedbackSessionsListOptions,
  ): Promise<{ rows: FeedbackSessionsRow[]; total: number }> {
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
      this.db.query<FeedbackSessionsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM rel_feedback_sessions r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_feedback_sessions r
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
    feedback_sessionsId: string,
    fields: {
      playerId?: string;
      heldOn?: string;
      summaryRef?: string;
      status?: string;
    },
  ): Promise<FeedbackSessionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, feedback_sessionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.heldOn !== undefined) {
      push("held_on", fields.heldOn);
    }
    if (fields.summaryRef !== undefined) {
      push("summary_ref", fields.summaryRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, feedback_sessionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FeedbackSessionsRow>(
      `UPDATE rel_feedback_sessions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
