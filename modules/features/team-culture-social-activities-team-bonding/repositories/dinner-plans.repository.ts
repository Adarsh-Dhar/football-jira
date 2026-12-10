import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DinnerPlansRow {
  id: string;
  club_id: string;
  event_id: string;
  restaurant: string;
  reservation_ref: string | null;
  seating: unknown;
  menu: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DinnerPlansListOptions {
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

export function toDinnerPlans(row: DinnerPlansRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    restaurant: row.restaurant ?? undefined,
    reservationRef: row.reservation_ref ?? undefined,
    seating: row.seating ?? undefined,
    menu: row.menu ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DinnerPlans = ReturnType<typeof toDinnerPlans>;

export class DinnerPlansRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    restaurant: string;
    reservationRef?: string;
    seating?: string;
    menu?: string;
  }): Promise<DinnerPlansRow> {
    const result = await this.db.query<DinnerPlansRow>(
      `INSERT INTO culture_dinner_plans
         (club_id, event_id, restaurant, reservation_ref, seating, menu)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.restaurant,
        input.reservationRef,
        input.seating,
        input.menu,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create dinner-plans record");
    }
    return row;
  }

  async findById(
    clubId: string,
    dinner_plansId: string,
  ): Promise<DinnerPlansRow | null> {
    const result = await this.db.query<DinnerPlansRow>(
      `SELECT * FROM culture_dinner_plans
       WHERE club_id = $1 AND id = $2`,
      [clubId, dinner_plansId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DinnerPlansListOptions,
  ): Promise<{ rows: DinnerPlansRow[]; total: number }> {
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
      this.db.query<DinnerPlansRow>(
        `SELECT r.* FROM culture_dinner_plans r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_dinner_plans r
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
    dinner_plansId: string,
    fields: {
      eventId?: string;
      restaurant?: string;
      reservationRef?: string;
      seating?: string;
      menu?: string;
      status?: string;
    },
  ): Promise<DinnerPlansRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, dinner_plansId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.restaurant !== undefined) {
      push("restaurant", fields.restaurant);
    }
    if (fields.reservationRef !== undefined) {
      push("reservation_ref", fields.reservationRef);
    }
    if (fields.seating !== undefined) {
      push("seating", fields.seating);
    }
    if (fields.menu !== undefined) {
      push("menu", fields.menu);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, dinner_plansId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DinnerPlansRow>(
      `UPDATE culture_dinner_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
