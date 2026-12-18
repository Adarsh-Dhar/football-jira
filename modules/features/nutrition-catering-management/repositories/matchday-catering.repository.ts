import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MatchdayCateringRow {
  id: string;
  club_id: string;
  fixture_id: string;
  meal_type: string;
  serving_time: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface MatchdayCateringListOptions {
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

export function toMatchdayCatering(row: MatchdayCateringRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    mealType: row.meal_type ?? undefined,
    servingTime: row.serving_time ?? undefined,
    fixtureName: row.fixture_opponent ? `${row.fixture_opponent} · ${String(row.fixture_kickoff_at ?? "").slice(0, 10)}` : undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchdayCatering = ReturnType<typeof toMatchdayCatering>;

export class MatchdayCateringRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    mealType: string;
    servingTime?: string;
  }): Promise<MatchdayCateringRow> {
    const result = await this.db.query<MatchdayCateringRow>(
      `INSERT INTO nutr_matchday_catering
         (club_id, fixture_id, meal_type, serving_time)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.mealType,
        input.servingTime,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchday-catering record");
    }
    return row;
  }

  async findById(
    clubId: string,
    matchday_cateringId: string,
  ): Promise<MatchdayCateringRow | null> {
    const result = await this.db.query<MatchdayCateringRow>(
      `SELECT r.*, f.opponent AS fixture_opponent, f.kickoff_at AS fixture_kickoff_at
       FROM nutr_matchday_catering r
       LEFT JOIN fixt_fixtures f
             ON f.club_id = r.club_id AND f.id = r.fixture_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, matchday_cateringId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchdayCateringListOptions,
  ): Promise<{ rows: MatchdayCateringRow[]; total: number }> {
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
      this.db.query<MatchdayCateringRow>(
        `SELECT r.*, f.opponent AS fixture_opponent, f.kickoff_at AS fixture_kickoff_at
         FROM nutr_matchday_catering r
       LEFT JOIN fixt_fixtures f
                      ON f.club_id = r.club_id AND f.id = r.fixture_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM nutr_matchday_catering r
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
    matchday_cateringId: string,
    fields: {
      fixtureId?: string;
      mealType?: string;
      servingTime?: string;
      status?: string;
    },
  ): Promise<MatchdayCateringRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, matchday_cateringId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.mealType !== undefined) {
      push("meal_type", fields.mealType);
    }
    if (fields.servingTime !== undefined) {
      push("serving_time", fields.servingTime);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, matchday_cateringId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MatchdayCateringRow>(
      `UPDATE nutr_matchday_catering
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
