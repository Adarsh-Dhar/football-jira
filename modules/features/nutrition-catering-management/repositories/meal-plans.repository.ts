import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MealPlansRow {
  id: string;
  club_id: string;
  title: string;
  plan_date: string;
  meal_type: string;
  audience: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MealPlansListOptions {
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

export function toMealPlans(row: MealPlansRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    planDate: row.plan_date ?? undefined,
    mealType: row.meal_type ?? undefined,
    audience: row.audience ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MealPlans = ReturnType<typeof toMealPlans>;

export class MealPlansRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    planDate: string;
    mealType: string;
    audience?: string;
  }): Promise<MealPlansRow> {
    const result = await this.db.query<MealPlansRow>(
      `INSERT INTO nutr_meal_plans
         (club_id, title, plan_date, meal_type, audience)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.planDate,
        input.mealType,
        input.audience,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create meal-plans record");
    }
    return row;
  }

  async findById(
    clubId: string,
    meal_plansId: string,
  ): Promise<MealPlansRow | null> {
    const result = await this.db.query<MealPlansRow>(
      `SELECT * FROM nutr_meal_plans
       WHERE club_id = $1 AND id = $2`,
      [clubId, meal_plansId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MealPlansListOptions,
  ): Promise<{ rows: MealPlansRow[]; total: number }> {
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
      this.db.query<MealPlansRow>(
        `SELECT r.* FROM nutr_meal_plans r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM nutr_meal_plans r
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
    meal_plansId: string,
    fields: {
      title?: string;
      planDate?: string;
      mealType?: string;
      audience?: string;
      status?: string;
    },
  ): Promise<MealPlansRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, meal_plansId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.planDate !== undefined) {
      push("plan_date", fields.planDate);
    }
    if (fields.mealType !== undefined) {
      push("meal_type", fields.mealType);
    }
    if (fields.audience !== undefined) {
      push("audience", fields.audience);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, meal_plansId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MealPlansRow>(
      `UPDATE nutr_meal_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
