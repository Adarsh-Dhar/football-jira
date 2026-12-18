import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedFixtureName, joinedGamePlanName } from "../utils/joined-names.utils.ts";

export interface LineupRow {
  id: string;
  club_id: string;
  game_plan_id: string;
  lineup: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  game_plan_title?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface LineupListOptions {
  status?: string;
  gamePlanId?: string;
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

export function toLineup(row: LineupRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    gamePlanId: row.game_plan_id,
    gamePlanName: joinedGamePlanName(row),
    fixtureName: joinedFixtureName(row),
    lineup:
      typeof row.lineup === "string"
        ? (JSON.parse(row.lineup) as unknown)
        : row.lineup,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Lineup = ReturnType<typeof toLineup>;

export class LineupRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    gamePlanId: string;
    lineup?: unknown;
  }): Promise<LineupRow> {
    const result = await this.db.query<LineupRow>(
      `INSERT INTO tact_lineups
         (club_id, game_plan_id, lineup)
       VALUES ($1, $2, $3::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.gamePlanId,
        input.lineup === undefined
          ? null
          : JSON.stringify(input.lineup),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create lineup");
    }
    return row;
  }

  async findById(
    clubId: string,
    lineupId: string,
  ): Promise<LineupRow | null> {
    const result = await this.db.query<LineupRow>(
      `SELECT l.*, gp.title AS game_plan_title,
              fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
       FROM tact_lineups l
       LEFT JOIN tact_game_plans gp
             ON gp.club_id = l.club_id AND gp.id = l.game_plan_id
       LEFT JOIN fixt_fixtures fx
             ON fx.club_id = gp.club_id AND fx.id = gp.fixture_id
       WHERE l.club_id = $1 AND l.id = $2`,
      [clubId, lineupId],
    );
    return result.rows[0] ?? null;
  }

  async listByGamePlan(
    clubId: string,
    gamePlanId: string,
  ): Promise<LineupRow[]> {
    const result = await this.db.query<LineupRow>(
      `SELECT * FROM tact_lineups
       WHERE club_id = $1 AND game_plan_id = $2
       ORDER BY created_at DESC`,
      [clubId, gamePlanId],
    );
    return result.rows;
  }

  async list(
    clubId: string,
    options: LineupListOptions,
  ): Promise<{ rows: LineupRow[]; total: number }> {
    const conditions = ["l.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("l.status = ?", options.status);
    }
    if (options.gamePlanId) {
      add("l.game_plan_id = ?", options.gamePlanId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<LineupRow>(
        `SELECT l.*, gp.title AS game_plan_title,
                fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
         FROM tact_lineups l
         LEFT JOIN tact_game_plans gp
               ON gp.club_id = l.club_id AND gp.id = l.game_plan_id
         LEFT JOIN fixt_fixtures fx
               ON fx.club_id = gp.club_id AND fx.id = gp.fixture_id
         WHERE ${where}
         ORDER BY l.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_lineups l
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
    lineupId: string,
    fields: {
      gamePlanId?: string;
      lineup?: unknown;
      status?: string;
    },
  ): Promise<LineupRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, lineupId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.gamePlanId !== undefined) {
      push("game_plan_id", fields.gamePlanId);
    }
    if (fields.lineup !== undefined) {
      params.push(JSON.stringify(fields.lineup));
      sets.push(`lineup = $${params.length}::jsonb`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, lineupId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<LineupRow>(
      `UPDATE tact_lineups
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
