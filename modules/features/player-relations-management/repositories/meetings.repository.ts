import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MeetingsRow {
  id: string;
  club_id: string;
  player_id: string;
  meeting_type: string;
  scheduled_at: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface MeetingsListOptions {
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

export function toMeetings(row: MeetingsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: row.player_name ?? undefined,
    meetingType: row.meeting_type ?? undefined,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Meetings = ReturnType<typeof toMeetings>;

export class MeetingsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    meetingType: string;
    scheduledAt: string;
  }): Promise<MeetingsRow> {
    const result = await this.db.query<MeetingsRow>(
      `INSERT INTO rel_meetings
         (club_id, player_id, meeting_type, scheduled_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.meetingType,
        input.scheduledAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create meetings record");
    }
    return row;
  }

  async findById(
    clubId: string,
    meetingsId: string,
  ): Promise<MeetingsRow | null> {
    const result = await this.db.query<MeetingsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM rel_meetings r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, meetingsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MeetingsListOptions,
  ): Promise<{ rows: MeetingsRow[]; total: number }> {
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
      this.db.query<MeetingsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM rel_meetings r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_meetings r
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
    meetingsId: string,
    fields: {
      playerId?: string;
      meetingType?: string;
      scheduledAt?: string;
      status?: string;
    },
  ): Promise<MeetingsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, meetingsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.meetingType !== undefined) {
      push("meeting_type", fields.meetingType);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, meetingsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MeetingsRow>(
      `UPDATE rel_meetings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
