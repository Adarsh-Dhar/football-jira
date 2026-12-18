import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface WorkloadAlertRow {
  id: string;
  club_id: string;
  player_id: string;
  alert_type: string;
  raised_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name: string | null;
}

export interface WorkloadAlertListOptions {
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

export function toWorkloadAlert(row: WorkloadAlertRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    alertType: row.alert_type,
    raisedAt: iso(row.raised_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type WorkloadAlert = ReturnType<typeof toWorkloadAlert>;

export class WorkloadAlertRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    alertType: string;
    raisedAt?: string;
  }): Promise<WorkloadAlertRow> {
    const result = await this.db.query<WorkloadAlertRow>(
      `INSERT INTO perf_workload_alerts
         (club_id, player_id, alert_type, raised_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.alertType,
        input.raisedAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create workload alert");
    }
    return row;
  }

  async findById(
    clubId: string,
    alertId: string,
  ): Promise<WorkloadAlertRow | null> {
    const result = await this.db.query<WorkloadAlertRow>(
      `SELECT a.*, p.full_name AS player_name
       FROM perf_workload_alerts a
       LEFT JOIN squad_players p
             ON p.club_id = a.club_id AND p.id = a.player_id
       WHERE a.club_id = $1 AND a.id = $2`,
      [clubId, alertId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: WorkloadAlertListOptions,
  ): Promise<{ rows: WorkloadAlertRow[]; total: number }> {
    const conditions = ["a.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("a.status = ?", options.status);
    }
    if (options.playerId) {
      add("a.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<WorkloadAlertRow>(
        `SELECT a.*, p.full_name AS player_name
         FROM perf_workload_alerts a
         LEFT JOIN squad_players p
               ON p.club_id = a.club_id AND p.id = a.player_id
         WHERE ${where}
         ORDER BY a.raised_at DESC NULLS LAST, a.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_workload_alerts a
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
      playerId?: string;
      alertType?: string;
      raisedAt?: string | null;
      status?: string;
    },
  ): Promise<WorkloadAlertRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, alertId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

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

    const result = await this.db.query<WorkloadAlertRow>(
      `UPDATE perf_workload_alerts
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
