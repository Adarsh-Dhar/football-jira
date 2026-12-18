import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface SuspensionRow {
  id: string;
  club_id: string;
  player_id: string;
  competition: string;
  competition_id?: string | null;
  reason: string;
  matches_banned: number;
  starts_on?: string | null;
  ends_on?: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface SuspensionListOptions {
  playerId?: string;
  competition?: string;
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

export function toSuspension(row: SuspensionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    competition: row.competition,
    competitionId: row.competition_id ?? undefined,
    reason: row.reason,
    matchesBanned: row.matches_banned,
    startsOn: iso(row.starts_on),
    endsOn: iso(row.ends_on),
    status: row.status,
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Suspension = ReturnType<typeof toSuspension>;

export class SuspensionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    competition: string;
    competitionId?: string | null;
    reason: string;
    matchesBanned: number;
    startsOn?: string | null;
    endsOn?: string | null;
    status?: string;
  }): Promise<SuspensionRow> {
    const result = await this.db.query<SuspensionRow>(
      `INSERT INTO elig_suspensions
         (club_id, player_id, competition, competition_id, reason,
          matches_banned, starts_on, ends_on, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9, 'pending'))
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.competition,
        input.competitionId ?? null,
        input.reason,
        input.matchesBanned,
        input.startsOn ?? null,
        input.endsOn ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create suspension");
    }
    return row;
  }

  async findById(
    clubId: string,
    suspensionId: string,
  ): Promise<SuspensionRow | null> {
    const result = await this.db.query<SuspensionRow>(
      `SELECT s.*, p.full_name AS player_name FROM elig_suspensions s
       LEFT JOIN squad_players p
             ON p.club_id = s.club_id AND p.id = s.player_id
       WHERE s.club_id = $1 AND s.id = $2`,
      [clubId, suspensionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SuspensionListOptions,
  ): Promise<{ rows: SuspensionRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("s.player_id = ?", options.playerId);
    }
    if (options.competition) {
      add("s.competition = ?", options.competition);
    }
    if (options.status) {
      add("s.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SuspensionRow>(
        `SELECT s.*, p.full_name AS player_name FROM elig_suspensions s
         LEFT JOIN squad_players p
             ON p.club_id = s.club_id AND p.id = s.player_id
         WHERE ${where}
         ORDER BY s.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_suspensions s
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
    suspensionId: string,
    fields: {
      playerId?: string;
      competition?: string;
      competitionId?: string | null;
      reason?: string;
      matchesBanned?: number;
      startsOn?: string | null;
      endsOn?: string | null;
      status?: string;
    },
  ): Promise<SuspensionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, suspensionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.competition !== undefined) {
      push("competition", fields.competition);
    }
    if (fields.competitionId !== undefined) {
      push("competition_id", fields.competitionId);
    }
    if (fields.reason !== undefined) {
      push("reason", fields.reason);
    }
    if (fields.matchesBanned !== undefined) {
      push("matches_banned", fields.matchesBanned);
    }
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.endsOn !== undefined) {
      push("ends_on", fields.endsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, suspensionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SuspensionRow>(
      `UPDATE elig_suspensions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Active suspensions for one player (used by eligibility checks). */
  async listActiveForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<SuspensionRow[]> {
    const result = await this.db.query<SuspensionRow>(
      `SELECT * FROM elig_suspensions
       WHERE club_id = $1 AND player_id = $2
         AND status = 'active'`,
      [clubId, playerId],
    );
    return result.rows;
  }

  /** Pending suspensions for one player (warning-level signal). */
  async listPendingForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<SuspensionRow[]> {
    const result = await this.db.query<SuspensionRow>(
      `SELECT * FROM elig_suspensions
       WHERE club_id = $1 AND player_id = $2
         AND status = 'pending'`,
      [clubId, playerId],
    );
    return result.rows;
  }
}
