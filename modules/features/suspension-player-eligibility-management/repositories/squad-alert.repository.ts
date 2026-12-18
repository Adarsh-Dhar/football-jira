import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface SquadAlertRow {
  id: string;
  club_id: string;
  fixture_id: string;
  player_id: string;
  alert_type: string;
  raised_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface SquadAlertListOptions {
  fixtureId?: string;
  playerId?: string;
  status?: string;
  alertType?: string;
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

export function toSquadAlert(row: SquadAlertRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    playerId: row.player_id,
    alertType: row.alert_type,
    raisedAt: iso(row.raised_at) ?? undefined,
    status: row.status,
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SquadAlert = ReturnType<typeof toSquadAlert>;

export class SquadAlertRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    playerId: string;
    alertType: string;
    raisedAt?: string;
    status?: string;
  }): Promise<SquadAlertRow> {
    const result = await this.db.query<SquadAlertRow>(
      `INSERT INTO elig_squad_alerts
         (club_id, fixture_id, player_id, alert_type,
          raised_at, status)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'open'))
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.playerId,
        input.alertType,
        input.raisedAt ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create squad alert");
    }
    return row;
  }

  async findById(
    clubId: string,
    alertId: string,
  ): Promise<SquadAlertRow | null> {
    const result = await this.db.query<SquadAlertRow>(
      `SELECT a.*, p.full_name AS player_name FROM elig_squad_alerts a
       LEFT JOIN squad_players p
             ON p.club_id = a.club_id AND p.id = a.player_id
       WHERE a.club_id = $1 AND a.id = $2`,
      [clubId, alertId],
    );
    return result.rows[0] ?? null;
  }

  /** The open alert for a fixture+player pair, if one exists. */
  async findOpenByFixtureAndPlayer(
    clubId: string,
    fixtureId: string,
    playerId: string,
  ): Promise<SquadAlertRow | null> {
    const result = await this.db.query<SquadAlertRow>(
      `SELECT * FROM elig_squad_alerts
       WHERE club_id = $1 AND fixture_id = $2
         AND player_id = $3 AND status = 'open'
       LIMIT 1`,
      [clubId, fixtureId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SquadAlertListOptions,
  ): Promise<{ rows: SquadAlertRow[]; total: number }> {
    const conditions = ["a.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.fixtureId) {
      add("a.fixture_id = ?", options.fixtureId);
    }
    if (options.playerId) {
      add("a.player_id = ?", options.playerId);
    }
    if (options.status) {
      add("a.status = ?", options.status);
    }
    if (options.alertType) {
      add("a.alert_type = ?", options.alertType);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SquadAlertRow>(
        `SELECT a.*, p.full_name AS player_name FROM elig_squad_alerts a
         LEFT JOIN squad_players p
             ON p.club_id = a.club_id AND p.id = a.player_id
         WHERE ${where}
         ORDER BY a.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_squad_alerts a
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
    alertId: string,
    fields: {
      fixtureId?: string;
      playerId?: string;
      alertType?: string;
      raisedAt?: string | null;
      status?: string;
    },
  ): Promise<SquadAlertRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, alertId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.alertType !== undefined) {
      push("alert_type", fields.alertType);
    }
    if (fields.raisedAt !== undefined) {
      push("raised_at", fields.raisedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, alertId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SquadAlertRow>(
      `UPDATE elig_squad_alerts
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
