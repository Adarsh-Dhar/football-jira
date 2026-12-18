import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedGamePlanName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface PlayerRoleRow {
  id: string;
  club_id: string;
  game_plan_id: string;
  player_id: string;
  role: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  game_plan_title?: string | null;
}

export interface PlayerRoleListOptions {
  gamePlanId?: string;
  playerId?: string;
  role?: string;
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

export function toPlayerRole(row: PlayerRoleRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    gamePlanId: row.game_plan_id,
    gamePlanName: joinedGamePlanName(row),
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    role: row.role,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type PlayerRole = ReturnType<typeof toPlayerRole>;

export class PlayerRoleRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    gamePlanId: string;
    playerId: string;
    role: string;
  }): Promise<PlayerRoleRow> {
    const result = await this.db.query<PlayerRoleRow>(
      `INSERT INTO tact_player_roles
         (club_id, game_plan_id, player_id, role)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [input.clubId, input.gamePlanId, input.playerId, input.role],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create player role");
    }
    return row;
  }

  async findById(
    clubId: string,
    roleId: string,
  ): Promise<PlayerRoleRow | null> {
    const result = await this.db.query<PlayerRoleRow>(
      `SELECT r.*, p.full_name AS player_name, gp.title AS game_plan_title
       FROM tact_player_roles r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       LEFT JOIN tact_game_plans gp
             ON gp.club_id = r.club_id AND gp.id = r.game_plan_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, roleId],
    );
    return result.rows[0] ?? null;
  }

  async findByGamePlanAndPlayer(
    clubId: string,
    gamePlanId: string,
    playerId: string,
  ): Promise<PlayerRoleRow | null> {
    const result = await this.db.query<PlayerRoleRow>(
      `SELECT * FROM tact_player_roles
       WHERE club_id = $1 AND game_plan_id = $2 AND player_id = $3`,
      [clubId, gamePlanId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async listByGamePlan(
    clubId: string,
    gamePlanId: string,
  ): Promise<PlayerRoleRow[]> {
    const result = await this.db.query<PlayerRoleRow>(
      `SELECT * FROM tact_player_roles
       WHERE club_id = $1 AND game_plan_id = $2
       ORDER BY created_at`,
      [clubId, gamePlanId],
    );
    return result.rows;
  }

  async list(
    clubId: string,
    options: PlayerRoleListOptions,
  ): Promise<{ rows: PlayerRoleRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.gamePlanId) {
      add("r.game_plan_id = ?", options.gamePlanId);
    }
    if (options.playerId) {
      add("r.player_id = ?", options.playerId);
    }
    if (options.role) {
      add("r.role = ?", options.role);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<PlayerRoleRow>(
        `SELECT r.*, p.full_name AS player_name, gp.title AS game_plan_title
         FROM tact_player_roles r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         LEFT JOIN tact_game_plans gp
               ON gp.club_id = r.club_id AND gp.id = r.game_plan_id
         WHERE ${where}
         ORDER BY r.created_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_player_roles r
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
    roleId: string,
    fields: {
      gamePlanId?: string;
      role?: string;
      playerId?: string;
    },
  ): Promise<PlayerRoleRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, roleId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.gamePlanId !== undefined) {
      push("game_plan_id", fields.gamePlanId);
    }
    if (fields.role !== undefined) {
      push("role", fields.role);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }

    if (sets.length === 0) {
      return this.findById(clubId, roleId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<PlayerRoleRow>(
      `UPDATE tact_player_roles
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
