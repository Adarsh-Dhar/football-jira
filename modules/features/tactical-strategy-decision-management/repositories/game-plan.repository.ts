import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedFixtureName } from "../utils/joined-names.utils.ts";

export interface GamePlanRow {
  id: string;
  club_id: string;
  fixture_id: string | null;
  title: string;
  formation: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface GamePlanListOptions {
  status?: string;
  fixtureId?: string;
  search?: string;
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

export function toGamePlan(row: GamePlanRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    fixtureName: joinedFixtureName(row),
    title: row.title,
    formation: row.formation ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type GamePlan = ReturnType<typeof toGamePlan>;

export class GamePlanRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId?: string;
    title: string;
    formation?: string;
  }): Promise<GamePlanRow> {
    const result = await this.db.query<GamePlanRow>(
      `INSERT INTO tact_game_plans
         (club_id, fixture_id, title, formation)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId ?? null,
        input.title,
        input.formation ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create game plan");
    }
    return row;
  }

  async findById(
    clubId: string,
    gamePlanId: string,
  ): Promise<GamePlanRow | null> {
    const result = await this.db.query<GamePlanRow>(
      `SELECT g.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
       FROM tact_game_plans g
       LEFT JOIN fixt_fixtures fx
             ON fx.club_id = g.club_id AND fx.id = g.fixture_id
       WHERE g.club_id = $1 AND g.id = $2`,
      [clubId, gamePlanId],
    );
    return result.rows[0] ?? null;
  }

  async findByFixtureId(
    clubId: string,
    fixtureId: string,
  ): Promise<GamePlanRow[]> {
    const result = await this.db.query<GamePlanRow>(
      `SELECT * FROM tact_game_plans
       WHERE club_id = $1 AND fixture_id = $2
       ORDER BY created_at DESC`,
      [clubId, fixtureId],
    );
    return result.rows;
  }

  async list(
    clubId: string,
    options: GamePlanListOptions,
  ): Promise<{ rows: GamePlanRow[]; total: number }> {
    const conditions = ["g.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("g.status = ?", options.status);
    }
    if (options.fixtureId) {
      add("g.fixture_id = ?", options.fixtureId);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`g.title ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<GamePlanRow>(
        `SELECT g.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
         FROM tact_game_plans g
         LEFT JOIN fixt_fixtures fx
               ON fx.club_id = g.club_id AND fx.id = g.fixture_id
         WHERE ${where}
         ORDER BY g.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_game_plans g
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
    gamePlanId: string,
    fields: {
      fixtureId?: string | null;
      title?: string;
      formation?: string | null;
      status?: string;
    },
  ): Promise<GamePlanRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, gamePlanId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.formation !== undefined) {
      push("formation", fields.formation);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, gamePlanId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<GamePlanRow>(
      `UPDATE tact_game_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
