import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface RecoveryActivityRow {
  id: string;
  club_id: string;
  player_id: string;
  activity: string;
  scheduled_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name: string | null;
}

export interface RecoveryActivityListOptions {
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

export function toRecoveryActivity(row: RecoveryActivityRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    activity: row.activity,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RecoveryActivity = ReturnType<typeof toRecoveryActivity>;

export class RecoveryActivityRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    activity: string;
    scheduledAt?: string;
  }): Promise<RecoveryActivityRow> {
    const result = await this.db.query<RecoveryActivityRow>(
      `INSERT INTO perf_recovery_activities
         (club_id, player_id, activity, scheduled_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.activity,
        input.scheduledAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create recovery activity");
    }
    return row;
  }

  async findById(
    clubId: string,
    activityId: string,
  ): Promise<RecoveryActivityRow | null> {
    const result = await this.db.query<RecoveryActivityRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM perf_recovery_activities r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, activityId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RecoveryActivityListOptions,
  ): Promise<{ rows: RecoveryActivityRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("r.status = ?", options.status);
    }
    if (options.playerId) {
      add("r.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RecoveryActivityRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM perf_recovery_activities r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.scheduled_at ASC NULLS LAST, r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_recovery_activities r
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
    activityId: string,
    fields: {
      playerId?: string;
      activity?: string;
      scheduledAt?: string | null;
      status?: string;
    },
  ): Promise<RecoveryActivityRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, activityId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.activity !== undefined) {
      push("activity", fields.activity);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, activityId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<RecoveryActivityRow>(
      `UPDATE perf_recovery_activities
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
