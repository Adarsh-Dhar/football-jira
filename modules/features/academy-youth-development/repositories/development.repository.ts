import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface DevelopmentPlanRow {
  id: string;
  club_id: string;
  player_id: string;
  coach_id: string | null;
  title: string;
  period_start: string | Date;
  period_end: string | Date;
  status: string;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  player_first_name?: string | null;
  player_last_name?: string | null;
}

export interface DevelopmentGoalRow {
  id: string;
  club_id: string;
  plan_id: string;
  player_id: string;
  category: string;
  title: string;
  description: string | null;
  target_date: string | Date | null;
  status: string;
  progress: number;
  metric: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DevelopmentReviewRow {
  id: string;
  club_id: string;
  plan_id: string;
  reviewer_id: string;
  review_date: string | Date;
  summary: string;
  strengths: unknown;
  areas_for_development: unknown;
  next_steps: unknown;
  scheduled_for: string | Date | null;
  status: string;
  feedback_note: string | null;
  rating: number | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PlanListOptions {
  playerId?: string;
  status?: string;
  coachId?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function toPlan(row: DevelopmentPlanRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: row.player_first_name ? `${row.player_first_name} ${row.player_last_name ?? ""}`.trim() : undefined,
    coachId: row.coach_id ?? undefined,
    title: row.title,
    periodStart: isoDate(row.period_start),
    periodEnd: isoDate(row.period_end),
    status: row.status,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DevelopmentPlan = ReturnType<typeof toPlan>;

export function toGoal(row: DevelopmentGoalRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    planId: row.plan_id,
    playerId: row.player_id,
    category: row.category,
    title: row.title,
    description: row.description ?? undefined,
    targetDate: isoDate(row.target_date) ?? undefined,
    status: row.status,
    progress: row.progress,
    metric: row.metric ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function toReview(row: DevelopmentReviewRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    planId: row.plan_id,
    reviewerId: row.reviewer_id,
    reviewDate: isoDate(row.review_date),
    summary: row.summary,
    strengths: asArray(row.strengths),
    areasForDevelopment: asArray(row.areas_for_development),
    nextSteps: asArray(row.next_steps),
    scheduledFor: iso(row.scheduled_for) ?? undefined,
    status: row.status,
    feedbackNote: row.feedback_note ?? undefined,
    rating: row.rating ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export class DevelopmentRepository {
  constructor(private readonly db: SqlClient) {}

  async createPlan(input: {
    clubId: string;
    playerId: string;
    coachId?: string;
    title: string;
    periodStart: string;
    periodEnd: string;
    createdBy?: string;
  }): Promise<DevelopmentPlanRow> {
    const result = await this.db.query<DevelopmentPlanRow>(
      `INSERT INTO development_plans
         (club_id, player_id, coach_id, title,
          period_start, period_end, created_by)
       VALUES ($1, $2, $3, $4, $5::date, $6::date, $7)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.coachId ?? null,
        input.title,
        input.periodStart,
        input.periodEnd,
        input.createdBy ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create development plan");
    }
    return row;
  }

  async findPlan(
    clubId: string,
    planId: string,
  ): Promise<DevelopmentPlanRow | null> {
    const result = await this.db.query<DevelopmentPlanRow>(
      `SELECT * FROM development_plans
       WHERE club_id = $1 AND id = $2`,
      [clubId, planId],
    );
    return result.rows[0] ?? null;
  }

  async listPlans(
    clubId: string,
    options: PlanListOptions,
  ): Promise<{ rows: DevelopmentPlanRow[]; total: number }> {
    const conditions = ["dp.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("dp.player_id = ?", options.playerId);
    }
    if (options.status) {
      add("dp.status = ?", options.status);
    }
    if (options.coachId) {
      add("dp.coach_id = ?", options.coachId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DevelopmentPlanRow>(
        `SELECT dp.*, ap.first_name AS player_first_name, ap.last_name AS player_last_name
         FROM development_plans dp
         LEFT JOIN academy_players ap
               ON ap.club_id = dp.club_id AND ap.id = dp.player_id
         WHERE ${where}
         ORDER BY dp.period_start DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM development_plans dp
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async updatePlan(
    clubId: string,
    planId: string,
    fields: {
      title?: string;
      periodStart?: string;
      periodEnd?: string;
      status?: string;
      coachId?: string | null;
    },
  ): Promise<DevelopmentPlanRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, planId];

    const columns: Record<string, string> = {
      title: "title",
      periodStart: "period_start",
      periodEnd: "period_end",
      status: "status",
      coachId: "coach_id",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "period_start" || column === "period_end"
            ? `${column} = $${params.length}::date`
            : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findPlan(clubId, planId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DevelopmentPlanRow>(
      `UPDATE development_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addGoal(input: {
    clubId: string;
    planId: string;
    playerId: string;
    category: string;
    title: string;
    description?: string;
    targetDate?: string;
    metric?: string;
  }): Promise<DevelopmentGoalRow> {
    const result = await this.db.query<DevelopmentGoalRow>(
      `INSERT INTO development_goals
         (club_id, plan_id, player_id, category, title,
          description, target_date, metric)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8)
       RETURNING *`,
      [
        input.clubId,
        input.planId,
        input.playerId,
        input.category,
        input.title,
        input.description ?? null,
        input.targetDate ?? null,
        input.metric ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to add development goal");
    }
    return row;
  }

  async findGoal(
    clubId: string,
    planId: string,
    goalId: string,
  ): Promise<DevelopmentGoalRow | null> {
    const result = await this.db.query<DevelopmentGoalRow>(
      `SELECT * FROM development_goals
       WHERE club_id = $1 AND plan_id = $2 AND id = $3`,
      [clubId, planId, goalId],
    );
    return result.rows[0] ?? null;
  }

  async updateGoal(
    clubId: string,
    planId: string,
    goalId: string,
    fields: {
      title?: string;
      description?: string | null;
      targetDate?: string | null;
      status?: string;
      progress?: number;
      metric?: string | null;
    },
  ): Promise<DevelopmentGoalRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, planId, goalId];

    const columns: Record<string, string> = {
      title: "title",
      description: "description",
      targetDate: "target_date",
      status: "status",
      progress: "progress",
      metric: "metric",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "target_date"
            ? `${column} = $${params.length}::date`
            : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findGoal(clubId, planId, goalId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DevelopmentGoalRow>(
      `UPDATE development_goals
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND plan_id = $2 AND id = $3
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async listGoals(
    clubId: string,
    planId: string,
  ): Promise<DevelopmentGoalRow[]> {
    const result = await this.db.query<DevelopmentGoalRow>(
      `SELECT * FROM development_goals
       WHERE club_id = $1 AND plan_id = $2
       ORDER BY created_at`,
      [clubId, planId],
    );
    return result.rows;
  }

  async addReview(input: {
    clubId: string;
    planId: string;
    reviewerId: string;
    summary: string;
    reviewDate?: string;
    scheduledFor?: string;
    status?: string;
  }): Promise<DevelopmentReviewRow> {
    const result = await this.db.query<DevelopmentReviewRow>(
      `INSERT INTO development_reviews
         (club_id, plan_id, reviewer_id, review_date, summary,
          scheduled_for, status)
       VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE), $5,
               $6::timestamptz, COALESCE($7, 'completed'))
       RETURNING *`,
      [
        input.clubId,
        input.planId,
        input.reviewerId,
        input.reviewDate ?? null,
        input.summary,
        input.scheduledFor ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record development review");
    }
    return row;
  }

  async findReview(
    clubId: string,
    planId: string,
    reviewId: string,
  ): Promise<DevelopmentReviewRow | null> {
    const result = await this.db.query<DevelopmentReviewRow>(
      `SELECT * FROM development_reviews
       WHERE club_id = $1 AND plan_id = $2 AND id = $3`,
      [clubId, planId, reviewId],
    );
    return result.rows[0] ?? null;
  }

  async addFeedback(input: {
    clubId: string;
    planId: string;
    reviewerId: string;
    note: string;
    rating?: number;
  }): Promise<DevelopmentReviewRow> {
    const result = await this.db.query<DevelopmentReviewRow>(
      `INSERT INTO development_reviews
         (club_id, plan_id, reviewer_id, review_date, summary,
          feedback_note, rating, status)
       VALUES ($1, $2, $3, CURRENT_DATE, $4, $4, $5, 'completed')
       RETURNING *`,
      [
        input.clubId,
        input.planId,
        input.reviewerId,
        input.note,
        input.rating ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record feedback");
    }
    return row;
  }

  async listReviews(
    clubId: string,
    planId: string,
  ): Promise<DevelopmentReviewRow[]> {
    const result = await this.db.query<DevelopmentReviewRow>(
      `SELECT * FROM development_reviews
       WHERE club_id = $1 AND plan_id = $2
       ORDER BY review_date DESC, created_at DESC`,
      [clubId, planId],
    );
    return result.rows;
  }
}
