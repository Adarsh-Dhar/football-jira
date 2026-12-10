import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TravelSafetyPlansRow {
  id: string;
  club_id: string;
  trip_id: string;
  plan_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TravelSafetyPlansListOptions {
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

export function toTravelSafetyPlans(row: TravelSafetyPlansRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    planRef: row.plan_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TravelSafetyPlans = ReturnType<typeof toTravelSafetyPlans>;

export class TravelSafetyPlansRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    planRef?: string;
  }): Promise<TravelSafetyPlansRow> {
    const result = await this.db.query<TravelSafetyPlansRow>(
      `INSERT INTO logi_travel_safety_plans
         (club_id, trip_id, plan_ref)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.planRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create travel-safety-plans record");
    }
    return row;
  }

  async findById(
    clubId: string,
    travel_safety_plansId: string,
  ): Promise<TravelSafetyPlansRow | null> {
    const result = await this.db.query<TravelSafetyPlansRow>(
      `SELECT * FROM logi_travel_safety_plans
       WHERE club_id = $1 AND id = $2`,
      [clubId, travel_safety_plansId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TravelSafetyPlansListOptions,
  ): Promise<{ rows: TravelSafetyPlansRow[]; total: number }> {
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
      this.db.query<TravelSafetyPlansRow>(
        `SELECT r.* FROM logi_travel_safety_plans r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_travel_safety_plans r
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
    travel_safety_plansId: string,
    fields: {
      tripId?: string;
      planRef?: string;
      status?: string;
    },
  ): Promise<TravelSafetyPlansRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, travel_safety_plansId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.planRef !== undefined) {
      push("plan_ref", fields.planRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, travel_safety_plansId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TravelSafetyPlansRow>(
      `UPDATE logi_travel_safety_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
