import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface ReviewMeetingRow {
  id: string;
  club_id: string;
  player_id: string | null;
  meeting_on: string | Date;
  summary: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name: string | null;
}

export interface ReviewMeetingListOptions {
  status?: string;
  playerId?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toReviewMeeting(row: ReviewMeetingRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: joinedPlayerName(row),
    meetingOn: isoDate(row.meeting_on),
    summary: row.summary ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ReviewMeeting = ReturnType<typeof toReviewMeeting>;

export class ReviewMeetingRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId?: string;
    meetingOn: string;
    summary?: string;
  }): Promise<ReviewMeetingRow> {
    const result = await this.db.query<ReviewMeetingRow>(
      `INSERT INTO perf_review_meetings
         (club_id, player_id, meeting_on, summary)
       VALUES ($1, $2, $3::date, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId ?? null,
        input.meetingOn,
        input.summary ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create review meeting");
    }
    return row;
  }

  async findById(
    clubId: string,
    meetingId: string,
  ): Promise<ReviewMeetingRow | null> {
    const result = await this.db.query<ReviewMeetingRow>(
      `SELECT m.*, p.full_name AS player_name
       FROM perf_review_meetings m
       LEFT JOIN squad_players p
             ON p.club_id = m.club_id AND p.id = m.player_id
       WHERE m.club_id = $1 AND m.id = $2`,
      [clubId, meetingId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReviewMeetingListOptions,
  ): Promise<{ rows: ReviewMeetingRow[]; total: number }> {
    const conditions = ["m.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("m.status = ?", options.status);
    }
    if (options.playerId) {
      add("m.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ReviewMeetingRow>(
        `SELECT m.*, p.full_name AS player_name
         FROM perf_review_meetings m
         LEFT JOIN squad_players p
               ON p.club_id = m.club_id AND p.id = m.player_id
         WHERE ${where}
         ORDER BY m.meeting_on DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_review_meetings m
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
    meetingId: string,
    fields: {
      playerId?: string | null;
      meetingOn?: string;
      summary?: string | null;
      status?: string;
    },
  ): Promise<ReviewMeetingRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, meetingId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.meetingOn !== undefined) {
      params.push(fields.meetingOn);
      sets.push(`meeting_on = $${params.length}::date`);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, meetingId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ReviewMeetingRow>(
      `UPDATE perf_review_meetings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
