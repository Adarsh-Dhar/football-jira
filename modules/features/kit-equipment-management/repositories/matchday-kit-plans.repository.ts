import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MatchdayKitPlansRow {
  id: string;
  club_id: string;
  fixture_id: string;
  kit_type: string;
  notes: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface MatchdayKitPlansListOptions {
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

export function toMatchdayKitPlans(row: MatchdayKitPlansRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    kitType: row.kit_type ?? undefined,
    notes: row.notes ?? undefined,
    fixtureName: row.fixture_opponent ? `${row.fixture_opponent} · ${String(row.fixture_kickoff_at ?? "").slice(0, 10)}` : undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchdayKitPlans = ReturnType<typeof toMatchdayKitPlans>;

export class MatchdayKitPlansRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    kitType: string;
    notes?: string;
  }): Promise<MatchdayKitPlansRow> {
    const result = await this.db.query<MatchdayKitPlansRow>(
      `INSERT INTO kit_matchday_kit_plans
         (club_id, fixture_id, kit_type, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.kitType,
        input.notes,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchday-kit-plans record");
    }
    return row;
  }

  async findById(
    clubId: string,
    matchday_kit_plansId: string,
  ): Promise<MatchdayKitPlansRow | null> {
    const result = await this.db.query<MatchdayKitPlansRow>(
      `SELECT r.*, f.opponent AS fixture_opponent, f.kickoff_at AS fixture_kickoff_at
       FROM kit_matchday_kit_plans r
       LEFT JOIN fixt_fixtures f
             ON f.club_id = r.club_id AND f.id = r.fixture_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, matchday_kit_plansId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchdayKitPlansListOptions,
  ): Promise<{ rows: MatchdayKitPlansRow[]; total: number }> {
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
      this.db.query<MatchdayKitPlansRow>(
        `SELECT r.*, f.opponent AS fixture_opponent, f.kickoff_at AS fixture_kickoff_at
         FROM kit_matchday_kit_plans r
       LEFT JOIN fixt_fixtures f
                      ON f.club_id = r.club_id AND f.id = r.fixture_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_matchday_kit_plans r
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
    matchday_kit_plansId: string,
    fields: {
      fixtureId?: string;
      kitType?: string;
      notes?: string;
      status?: string;
    },
  ): Promise<MatchdayKitPlansRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, matchday_kit_plansId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.kitType !== undefined) {
      push("kit_type", fields.kitType);
    }
    if (fields.notes !== undefined) {
      push("notes", fields.notes);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, matchday_kit_plansId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MatchdayKitPlansRow>(
      `UPDATE kit_matchday_kit_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
